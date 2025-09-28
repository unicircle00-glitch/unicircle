-- First, update the trigger function to automatically create group chat when enable_group_chat is true
CREATE OR REPLACE FUNCTION public.create_event_group_chat_on_enable()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  conversation_id UUID;
BEGIN
  -- Only create group chat if enable_group_chat is true and no chat exists yet
  IF NEW.enable_group_chat = true AND (OLD.enable_group_chat IS NULL OR OLD.enable_group_chat = false) THEN
    
    -- Check if group chat already exists for this event
    SELECT id INTO conversation_id
    FROM public.conversations
    WHERE event_id = NEW.id AND conversation_type = 'group';
    
    -- If no group chat exists, create one
    IF conversation_id IS NULL THEN
      -- Create group conversation for the event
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
        NEW.id,
        'Chat evento: ' || NEW.title,
        'Chat di gruppo per i partecipanti all''evento',
        NEW.user_id,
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
        NEW.user_id,
        NEW.user_id,
        true,
        true,
        true
      );
      
      -- Add organizer to group chat participants
      INSERT INTO public.group_chat_participants (conversation_id, user_id)
      VALUES (conversation_id, NEW.user_id);
      
      -- Add all existing confirmed participants to the group chat
      INSERT INTO public.group_chat_participants (conversation_id, user_id)
      SELECT conversation_id, ep.user_id
      FROM public.event_participants ep
      WHERE ep.event_id = NEW.id 
      AND ep.status IN ('confirmed', 'confirmed_paid')
      AND ep.user_id != NEW.user_id; -- Don't duplicate organizer
      
      -- Update group chat timestamps
      UPDATE public.events 
      SET group_chat_enabled_at = now()
      WHERE id = NEW.id AND group_chat_enabled_at IS NULL;
      
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger for when enable_group_chat is updated
DROP TRIGGER IF EXISTS create_group_chat_on_enable ON public.events;
CREATE TRIGGER create_group_chat_on_enable
  AFTER UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.create_event_group_chat_on_enable();

-- Create trigger for when event is created with enable_group_chat = true
DROP TRIGGER IF EXISTS create_group_chat_on_insert ON public.events;
CREATE TRIGGER create_group_chat_on_insert
  AFTER INSERT ON public.events
  FOR EACH ROW
  WHEN (NEW.enable_group_chat = true)
  EXECUTE FUNCTION public.create_event_group_chat_on_enable();

-- Now create group chats for existing UniCircle events that have enable_group_chat = true but no chat
DO $$
DECLARE
  event_record RECORD;
  conversation_id UUID;
BEGIN
  -- Find UniCircle events with enable_group_chat = true but no group chat
  FOR event_record IN 
    SELECT e.* 
    FROM public.events e
    LEFT JOIN public.conversations c ON (c.event_id = e.id AND c.conversation_type = 'group')
    WHERE e.enable_group_chat = true 
    AND c.id IS NULL
  LOOP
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
      event_record.id,
      'Chat evento: ' || event_record.title,
      'Chat di gruppo per i partecipanti all''evento',
      event_record.user_id,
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
      event_record.user_id,
      event_record.user_id,
      true,
      true,
      true
    );
    
    -- Add organizer to group chat participants
    INSERT INTO public.group_chat_participants (conversation_id, user_id)
    VALUES (conversation_id, event_record.user_id);
    
    -- Add all existing confirmed participants
    INSERT INTO public.group_chat_participants (conversation_id, user_id)
    SELECT conversation_id, ep.user_id
    FROM public.event_participants ep
    WHERE ep.event_id = event_record.id 
    AND ep.status IN ('confirmed', 'confirmed_paid')
    AND ep.user_id != event_record.user_id;
    
    -- Update group chat timestamps
    UPDATE public.events 
    SET group_chat_enabled_at = COALESCE(group_chat_enabled_at, now())
    WHERE id = event_record.id;
    
  END LOOP;
END $$;