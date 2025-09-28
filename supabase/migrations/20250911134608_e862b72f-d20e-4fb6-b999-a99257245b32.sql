-- Ensure the trigger exists for adding participants to group chat
DROP TRIGGER IF EXISTS add_participant_to_group_chat_trigger ON public.event_participants;

CREATE TRIGGER add_participant_to_group_chat_trigger
    AFTER INSERT OR UPDATE ON public.event_participants
    FOR EACH ROW
    EXECUTE FUNCTION public.add_participant_to_event_chat();

-- Update the create_event_group_chat function to ensure all existing confirmed participants are added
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
  
  -- Add organizer to group chat participants
  INSERT INTO public.group_chat_participants (conversation_id, user_id)
  VALUES (conversation_id, auth.uid())
  ON CONFLICT DO NOTHING;
  
  -- Add ALL existing confirmed event participants to group chat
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