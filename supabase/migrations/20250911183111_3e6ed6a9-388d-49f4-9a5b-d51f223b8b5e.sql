-- Migliorare il trigger per notificare quando si viene aggiunti alla chat di gruppo
CREATE OR REPLACE FUNCTION public.notify_group_chat_member_added()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  conversation_record RECORD;
  event_record RECORD;
  user_profile RECORD;
BEGIN
  -- Get conversation details
  SELECT * INTO conversation_record
  FROM public.conversations 
  WHERE id = NEW.conversation_id;
  
  -- Only for group chats with events
  IF conversation_record.conversation_type = 'group' AND conversation_record.event_id IS NOT NULL THEN
    -- Get event details
    SELECT title INTO event_record
    FROM public.events 
    WHERE id = conversation_record.event_id;
    
    -- Get user profile
    SELECT display_name, nickname INTO user_profile
    FROM public.profiles 
    WHERE user_id = NEW.user_id;
    
    -- Create notification for the added user
    INSERT INTO public.notifications (
      user_id, 
      type, 
      title, 
      message, 
      data
    )
    VALUES (
      NEW.user_id,
      'group_chat_added',
      'Aggiunto alla chat di gruppo',
      format('💬 Sei stato aggiunto alla chat dell''evento "%s"', COALESCE(event_record.title, 'Evento')),
      jsonb_build_object(
        'conversation_id', NEW.conversation_id,
        'event_id', conversation_record.event_id,
        'event_title', event_record.title
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for group chat member additions
DROP TRIGGER IF EXISTS on_group_chat_member_added ON public.group_chat_participants;
CREATE TRIGGER on_group_chat_member_added
  AFTER INSERT ON public.group_chat_participants
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_group_chat_member_added();

-- Migliorare il trigger per la gestione automatica dei partecipanti alla chat
CREATE OR REPLACE FUNCTION public.handle_participant_chat_management()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  group_conversation_id UUID;
  event_record RECORD;
BEGIN
  -- Get event details
  SELECT * INTO event_record
  FROM public.events 
  WHERE id = COALESCE(NEW.event_id, OLD.event_id);
  
  -- Only process if event has group chat enabled
  IF event_record.enable_group_chat THEN
    -- Get group conversation for this event
    SELECT c.id INTO group_conversation_id
    FROM public.conversations c
    WHERE c.event_id = event_record.id
    AND c.conversation_type = 'group';
    
    IF group_conversation_id IS NOT NULL THEN
      -- Handle different operations
      IF TG_OP = 'INSERT' THEN
        -- User joined event with confirmed status - add to chat
        IF NEW.status IN ('confirmed', 'confirmed_paid') THEN
          INSERT INTO public.group_chat_participants (conversation_id, user_id)
          VALUES (group_conversation_id, NEW.user_id)
          ON CONFLICT DO NOTHING;
          
          -- Unhide chat for this user if it was hidden
          INSERT INTO public.user_chat_visibility (user_id, conversation_id, is_hidden)
          VALUES (NEW.user_id, group_conversation_id, false)
          ON CONFLICT (user_id, conversation_id) 
          DO UPDATE SET is_hidden = false, hidden_at = NULL;
        END IF;
        
      ELSIF TG_OP = 'UPDATE' THEN
        -- Status changed
        IF OLD.status NOT IN ('confirmed', 'confirmed_paid') AND NEW.status IN ('confirmed', 'confirmed_paid') THEN
          -- User became confirmed - add to chat
          INSERT INTO public.group_chat_participants (conversation_id, user_id)
          VALUES (group_conversation_id, NEW.user_id)
          ON CONFLICT DO NOTHING;
          
          -- Unhide chat for this user
          INSERT INTO public.user_chat_visibility (user_id, conversation_id, is_hidden)
          VALUES (NEW.user_id, group_conversation_id, false)
          ON CONFLICT (user_id, conversation_id) 
          DO UPDATE SET is_hidden = false, hidden_at = NULL;
          
        ELSIF OLD.status IN ('confirmed', 'confirmed_paid') AND NEW.status NOT IN ('confirmed', 'confirmed_paid') THEN
          -- User lost confirmed status - hide chat (don't remove from participants for re-entry)
          INSERT INTO public.user_chat_visibility (user_id, conversation_id, is_hidden, hidden_at)
          VALUES (NEW.user_id, group_conversation_id, true, now())
          ON CONFLICT (user_id, conversation_id) 
          DO UPDATE SET is_hidden = true, hidden_at = now();
        END IF;
        
      ELSIF TG_OP = 'DELETE' THEN
        -- User left event completely - hide chat
        INSERT INTO public.user_chat_visibility (user_id, conversation_id, is_hidden, hidden_at)
        VALUES (OLD.user_id, group_conversation_id, true, now())
        ON CONFLICT (user_id, conversation_id) 
        DO UPDATE SET is_hidden = true, hidden_at = now();
      END IF;
    END IF;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Replace existing triggers with the improved one
DROP TRIGGER IF EXISTS on_participant_added_to_event ON public.event_participants;
DROP TRIGGER IF EXISTS on_participant_removed_from_event ON public.event_participants;
DROP TRIGGER IF EXISTS handle_participant_chat_rejoining ON public.event_participants;
DROP TRIGGER IF EXISTS handle_participant_chat_leaving ON public.event_participants;

CREATE TRIGGER on_participant_chat_management
  AFTER INSERT OR UPDATE OR DELETE ON public.event_participants
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_participant_chat_management();

-- Migliorare il trigger per i messaggi di gruppo per creare notifiche
CREATE OR REPLACE FUNCTION public.handle_group_message_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  sender_profile RECORD;
  conversation_record RECORD;
  event_record RECORD;
  participant RECORD;
BEGIN
  -- Get conversation details
  SELECT * INTO conversation_record
  FROM public.conversations 
  WHERE id = NEW.conversation_id;
  
  -- Only for group messages with events
  IF conversation_record.conversation_type = 'group' AND conversation_record.event_id IS NOT NULL THEN
    -- Get event details
    SELECT title INTO event_record
    FROM public.events 
    WHERE id = conversation_record.event_id;
    
    -- Get sender profile
    SELECT display_name, nickname INTO sender_profile
    FROM public.profiles 
    WHERE user_id = NEW.sender_id;
    
    -- Create notifications for all group chat participants except sender
    FOR participant IN 
      SELECT gcp.user_id
      FROM public.group_chat_participants gcp
      LEFT JOIN public.user_chat_visibility ucv ON gcp.conversation_id = ucv.conversation_id AND gcp.user_id = ucv.user_id
      WHERE gcp.conversation_id = NEW.conversation_id 
      AND gcp.user_id != NEW.sender_id
      AND (ucv.is_hidden IS NULL OR ucv.is_hidden = false)
    LOOP
      INSERT INTO public.notifications (
        user_id, 
        type, 
        title, 
        message, 
        data
      )
      VALUES (
        participant.user_id,
        'group_message',
        'Nuovo messaggio nella chat di gruppo',
        format('💬 Nuovo messaggio in Chat evento: %s', COALESCE(event_record.title, 'Evento')),
        jsonb_build_object(
          'conversation_id', NEW.conversation_id,
          'message_id', NEW.id,
          'sender_id', NEW.sender_id,
          'sender_name', COALESCE(sender_profile.display_name, sender_profile.nickname, 'Un utente'),
          'event_id', conversation_record.event_id,
          'event_title', event_record.title
        )
      );
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for group message notifications
DROP TRIGGER IF EXISTS on_group_message_inserted ON public.messages;
CREATE TRIGGER on_group_message_inserted
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_group_message_notification();