-- Add group chat support to events
ALTER TABLE public.events 
ADD COLUMN enable_group_chat boolean DEFAULT false,
ADD COLUMN group_chat_enabled_at timestamp with time zone;

-- Modify conversations table to support group chats
ALTER TABLE public.conversations
ADD COLUMN conversation_type text DEFAULT 'direct' CHECK (conversation_type IN ('direct', 'group')),
ADD COLUMN event_id uuid REFERENCES public.events(id) ON DELETE CASCADE,
ADD COLUMN title text,
ADD COLUMN description text,
ADD COLUMN is_active boolean DEFAULT true,
ADD COLUMN created_by uuid;

-- Create table for group chat participants
CREATE TABLE public.group_chat_participants (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  joined_at timestamp with time zone NOT NULL DEFAULT now(),
  is_muted boolean DEFAULT false,
  muted_until timestamp with time zone,
  muted_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on group_chat_participants
ALTER TABLE public.group_chat_participants ENABLE ROW LEVEL SECURITY;

-- Create policies for group_chat_participants
CREATE POLICY "Users can view participants in their group chats" 
ON public.group_chat_participants
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chat_participants gcp2 
    WHERE gcp2.conversation_id = group_chat_participants.conversation_id 
    AND gcp2.user_id = auth.uid()
  )
);

CREATE POLICY "Event organizers can manage participants" 
ON public.group_chat_participants
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.conversations c
    JOIN public.events e ON c.event_id = e.id
    WHERE c.id = group_chat_participants.conversation_id 
    AND e.user_id = auth.uid()
  )
);

-- Create table for chat moderators
CREATE TABLE public.chat_moderators (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  granted_by uuid NOT NULL,
  granted_at timestamp with time zone NOT NULL DEFAULT now(),
  can_delete_messages boolean DEFAULT true,
  can_mute_users boolean DEFAULT true,
  can_remove_users boolean DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(conversation_id, user_id)
);

-- Enable RLS on chat_moderators
ALTER TABLE public.chat_moderators ENABLE ROW LEVEL SECURITY;

-- Create policies for chat_moderators
CREATE POLICY "Users can view moderators in their group chats" 
ON public.chat_moderators
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chat_participants gcp 
    WHERE gcp.conversation_id = chat_moderators.conversation_id 
    AND gcp.user_id = auth.uid()
  )
);

CREATE POLICY "Event organizers can manage moderators" 
ON public.chat_moderators
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.conversations c
    JOIN public.events e ON c.event_id = e.id
    WHERE c.id = chat_moderators.conversation_id 
    AND e.user_id = auth.uid()
  )
);

-- Add group chat support to messages
ALTER TABLE public.messages
ADD COLUMN is_deleted boolean DEFAULT false,
ADD COLUMN deleted_at timestamp with time zone,
ADD COLUMN deleted_by uuid;

-- Update messages RLS policies for group chats
DROP POLICY "Users can view messages in their conversations" ON public.messages;
DROP POLICY "Users can send messages in their conversations" ON public.messages;

-- New policies for messages supporting group chats
CREATE POLICY "Users can view messages in direct conversations" 
ON public.messages
FOR SELECT 
USING (
  -- Direct conversation access
  EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = messages.conversation_id 
    AND c.conversation_type = 'direct'
    AND (c.user1_id = auth.uid() OR c.user2_id = auth.uid())
  )
  OR
  -- Group conversation access
  EXISTS (
    SELECT 1 FROM public.conversations c
    JOIN public.group_chat_participants gcp ON c.id = gcp.conversation_id
    WHERE c.id = messages.conversation_id 
    AND c.conversation_type = 'group'
    AND gcp.user_id = auth.uid()
  )
);

CREATE POLICY "Users can send messages in their conversations" 
ON public.messages
FOR INSERT 
WITH CHECK (
  auth.uid() = sender_id AND (
    -- Direct conversation access
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id 
      AND c.conversation_type = 'direct'
      AND (c.user1_id = auth.uid() OR c.user2_id = auth.uid())
    )
    OR
    -- Group conversation access (not muted and chat is active)
    EXISTS (
      SELECT 1 FROM public.conversations c
      JOIN public.group_chat_participants gcp ON c.id = gcp.conversation_id
      WHERE c.id = messages.conversation_id 
      AND c.conversation_type = 'group'
      AND c.is_active = true
      AND gcp.user_id = auth.uid()
      AND gcp.is_muted = false
      AND (gcp.muted_until IS NULL OR gcp.muted_until < now())
    )
  )
);

-- Function to create group chat for event
CREATE OR REPLACE FUNCTION public.create_event_group_chat(event_id_param uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  conversation_id UUID;
  event_record RECORD;
  participant_record RECORD;
BEGIN
  -- Get event details
  SELECT * INTO event_record FROM public.events WHERE id = event_id_param;
  
  IF event_record IS NULL THEN
    RAISE EXCEPTION 'Event not found';
  END IF;
  
  IF event_record.user_id != auth.uid() THEN
    RAISE EXCEPTION 'Only event organizer can create group chat';
  END IF;
  
  -- Check if group chat already exists
  SELECT id INTO conversation_id
  FROM public.conversations
  WHERE event_id = event_id_param AND conversation_type = 'group';
  
  IF conversation_id IS NOT NULL THEN
    RETURN conversation_id;
  END IF;
  
  -- Create group conversation
  INSERT INTO public.conversations (
    conversation_type, 
    event_id, 
    title, 
    description,
    created_by,
    is_active
  )
  VALUES (
    'group',
    event_id_param,
    event_record.title || ' - Chat di Gruppo',
    'Chat di gruppo per i partecipanti all''evento',
    auth.uid(),
    true
  )
  RETURNING id INTO conversation_id;
  
  -- Add event organizer as moderator
  INSERT INTO public.chat_moderators (
    conversation_id,
    user_id,
    granted_by,
    can_delete_messages,
    can_mute_users,
    can_remove_users
  )
  VALUES (
    conversation_id,
    auth.uid(),
    auth.uid(),
    true,
    true,
    true
  );
  
  -- Add all confirmed event participants to group chat
  FOR participant_record IN 
    SELECT ep.user_id 
    FROM public.event_participants ep
    WHERE ep.event_id = event_id_param 
    AND ep.status IN ('confirmed', 'confirmed_paid')
  LOOP
    INSERT INTO public.group_chat_participants (conversation_id, user_id)
    VALUES (conversation_id, participant_record.user_id)
    ON CONFLICT DO NOTHING;
  END LOOP;
  
  -- Update event to mark group chat as enabled
  UPDATE public.events 
  SET enable_group_chat = true, group_chat_enabled_at = now()
  WHERE id = event_id_param;
  
  RETURN conversation_id;
END;
$function$;

-- Function to add new event participant to group chat
CREATE OR REPLACE FUNCTION public.add_participant_to_event_chat()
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
    INSERT INTO public.group_chat_participants (conversation_id, user_id)
    VALUES (group_conversation_id, NEW.user_id)
    ON CONFLICT DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Trigger to automatically add confirmed participants to group chat
CREATE TRIGGER add_to_event_group_chat
  AFTER INSERT OR UPDATE ON public.event_participants
  FOR EACH ROW
  EXECUTE FUNCTION public.add_participant_to_event_chat();

-- Function to disable group chat after event ends
CREATE OR REPLACE FUNCTION public.disable_expired_event_chats()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Disable group chats for events that have ended
  UPDATE public.conversations 
  SET is_active = false
  WHERE conversation_type = 'group'
  AND is_active = true
  AND EXISTS (
    SELECT 1 FROM public.events e
    WHERE e.id = conversations.event_id
    AND e.end_date < now()
  );
END;
$function$;