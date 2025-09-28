-- Deduplicate group chat participants to avoid duplicates in UI and counts
WITH ranked AS (
  SELECT id, conversation_id, user_id,
         ROW_NUMBER() OVER (PARTITION BY conversation_id, user_id ORDER BY created_at) AS rn
  FROM public.group_chat_participants
)
DELETE FROM public.group_chat_participants g
USING ranked r
WHERE g.id = r.id AND r.rn > 1;

-- Add unique membership constraint to prevent future duplicates
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'group_chat_participants_unique_member'
  ) THEN
    ALTER TABLE public.group_chat_participants
    ADD CONSTRAINT group_chat_participants_unique_member UNIQUE (conversation_id, user_id);
  END IF;
END$$;

-- Ensure at most one group conversation per event (idempotency safeguard)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE indexname = 'conversations_unique_group_per_event'
  ) THEN
    IF NOT EXISTS (
      SELECT event_id FROM public.conversations
      WHERE conversation_type = 'group' AND event_id IS NOT NULL
      GROUP BY event_id
      HAVING COUNT(*) > 1
    ) THEN
      CREATE UNIQUE INDEX conversations_unique_group_per_event
      ON public.conversations (event_id)
      WHERE conversation_type = 'group' AND event_id IS NOT NULL;
    END IF;
  END IF;
END$$;

-- Update leaving handler to remove membership (not only hide)
CREATE OR REPLACE FUNCTION public.handle_participant_chat_leaving()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  group_conversation_id UUID;
  target_user_id UUID;
  target_event_id UUID;
BEGIN
  target_user_id := COALESCE(NEW.user_id, OLD.user_id);
  target_event_id := COALESCE(NEW.event_id, OLD.event_id);

  IF (TG_OP = 'DELETE') OR 
     (TG_OP = 'UPDATE' AND OLD.status IN ('confirmed', 'confirmed_paid') AND NEW.status NOT IN ('confirmed', 'confirmed_paid')) THEN
    
    SELECT c.id INTO group_conversation_id
    FROM public.conversations c
    JOIN public.events e ON c.event_id = e.id
    WHERE e.id = target_event_id
      AND c.conversation_type = 'group';

    IF group_conversation_id IS NOT NULL THEN
      -- Remove membership to keep participant list accurate
      DELETE FROM public.group_chat_participants
      WHERE conversation_id = group_conversation_id AND user_id = target_user_id;

      -- Also hide chat for the user for UX consistency
      INSERT INTO public.user_chat_visibility (user_id, conversation_id, is_hidden, hidden_at)
      VALUES (target_user_id, group_conversation_id, true, now())
      ON CONFLICT (user_id, conversation_id) 
      DO UPDATE SET is_hidden = true, hidden_at = now();
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$function$;