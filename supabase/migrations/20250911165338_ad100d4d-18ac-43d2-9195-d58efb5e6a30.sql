-- Improve create_event_group_chat to backfill participants when conversation already exists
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
  organizer_id uuid;
BEGIN
  -- Get event details
  SELECT * INTO event_record FROM public.events WHERE id = event_id_param;
  
  IF event_record IS NULL THEN
    RAISE EXCEPTION 'Event not found';
  END IF;
  
  organizer_id := auth.uid();
  IF organizer_id IS NULL THEN
    RAISE EXCEPTION 'Only authenticated users can create group chat';
  END IF;
  
  IF event_record.user_id != organizer_id THEN
    RAISE EXCEPTION 'Only event organizer can create group chat';
  END IF;
  
  -- Check if group chat already exists
  SELECT id INTO conversation_id
  FROM public.conversations
  WHERE event_id = event_id_param AND conversation_type = 'group';
  
  IF conversation_id IS NOT NULL THEN
    -- Ensure title and activation status are correct
    UPDATE public.conversations
    SET 
      title = 'Chat evento: ' || COALESCE(event_record.title, title),
      is_active = true,
      updated_at = now()
    WHERE id = conversation_id;
    
    -- Ensure organizer is moderator
    INSERT INTO public.chat_moderators (
      conversation_id, user_id, granted_by, can_delete_messages, can_mute_users, can_remove_users
    )
    VALUES (conversation_id, organizer_id, organizer_id, true, true, true)
    ON CONFLICT DO NOTHING;
    
    -- Ensure organizer is participant
    INSERT INTO public.group_chat_participants (conversation_id, user_id)
    VALUES (conversation_id, organizer_id)
    ON CONFLICT DO NOTHING;
    
    -- Add all existing confirmed participants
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
    
    -- Mark event as having group chat enabled
    UPDATE public.events 
    SET enable_group_chat = true, group_chat_enabled_at = COALESCE(group_chat_enabled_at, now())
    WHERE id = event_id_param;
    
    RETURN conversation_id;
  END IF;
  
  -- Create group conversation with new title format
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
    'Chat evento: ' || event_record.title,
    'Chat di gruppo per i partecipanti all''evento',
    organizer_id,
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
    organizer_id,
    organizer_id,
    true,
    true,
    true
  )
  ON CONFLICT DO NOTHING;
  
  -- Add organizer to group chat participants
  INSERT INTO public.group_chat_participants (conversation_id, user_id)
  VALUES (conversation_id, organizer_id)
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