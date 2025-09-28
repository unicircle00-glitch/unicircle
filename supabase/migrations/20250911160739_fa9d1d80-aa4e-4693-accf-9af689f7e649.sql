-- Function to automatically re-add users to group chats when they become confirmed participants again
CREATE OR REPLACE FUNCTION public.handle_participant_chat_rejoining()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  group_conversation_id UUID;
BEGIN
  -- Only for confirmed participants
  IF NEW.status NOT IN ('confirmed', 'confirmed_paid') THEN
    RETURN NEW;
  END IF;
  
  -- Check if event has group chat enabled
  SELECT c.id INTO group_conversation_id
  FROM public.conversations c
  JOIN public.events e ON c.event_id = e.id
  WHERE e.id = NEW.event_id 
  AND c.conversation_type = 'group'
  AND e.enable_group_chat = true;
  
  -- Add participant to group chat if exists
  IF group_conversation_id IS NOT NULL THEN
    -- Add to group chat participants
    INSERT INTO public.group_chat_participants (conversation_id, user_id)
    VALUES (group_conversation_id, NEW.user_id)
    ON CONFLICT DO NOTHING;
    
    -- Make chat visible again for this user (unhide if previously hidden)
    INSERT INTO public.user_chat_visibility (user_id, conversation_id, is_hidden)
    VALUES (NEW.user_id, group_conversation_id, false)
    ON CONFLICT (user_id, conversation_id) 
    DO UPDATE SET is_hidden = false, hidden_at = NULL;
    
    -- Send notification about rejoining
    INSERT INTO public.notifications (user_id, type, title, message, data)
    VALUES (
      NEW.user_id,
      'chat_rejoined',
      'Sei rientrato nella chat di gruppo',
      'Sei stato aggiunto nuovamente alla chat di gruppo dell''evento.',
      jsonb_build_object('conversation_id', group_conversation_id, 'event_id', NEW.event_id)
    );
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger for automatic chat rejoining
DROP TRIGGER IF EXISTS handle_participant_chat_rejoining ON public.event_participants;
CREATE TRIGGER handle_participant_chat_rejoining
AFTER INSERT OR UPDATE ON public.event_participants
FOR EACH ROW
EXECUTE FUNCTION public.handle_participant_chat_rejoining();

-- Function to remove users from group chats when they leave/cancel
CREATE OR REPLACE FUNCTION public.handle_participant_chat_leaving()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  group_conversation_id UUID;
BEGIN
  -- Only act if user was confirmed and now isn't, or if participant is being deleted
  IF (TG_OP = 'DELETE') OR 
     (TG_OP = 'UPDATE' AND OLD.status IN ('confirmed', 'confirmed_paid') AND NEW.status NOT IN ('confirmed', 'confirmed_paid')) THEN
    
    -- Get group conversation for this event
    SELECT c.id INTO group_conversation_id
    FROM public.conversations c
    JOIN public.events e ON c.event_id = e.id
    WHERE e.id = COALESCE(NEW.event_id, OLD.event_id)
    AND c.conversation_type = 'group';
    
    IF group_conversation_id IS NOT NULL THEN
      -- Hide chat for this user
      INSERT INTO public.user_chat_visibility (user_id, conversation_id, is_hidden, hidden_at)
      VALUES (COALESCE(NEW.user_id, OLD.user_id), group_conversation_id, true, now())
      ON CONFLICT (user_id, conversation_id) 
      DO UPDATE SET is_hidden = true, hidden_at = now();
    END IF;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$function$;

-- Create trigger for automatic chat leaving
DROP TRIGGER IF EXISTS handle_participant_chat_leaving ON public.event_participants;
CREATE TRIGGER handle_participant_chat_leaving
AFTER UPDATE OR DELETE ON public.event_participants
FOR EACH ROW
EXECUTE FUNCTION public.handle_participant_chat_leaving();