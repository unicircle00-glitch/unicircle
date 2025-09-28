-- Create trigger to automatically create group chat when event is created
CREATE OR REPLACE FUNCTION public.create_event_group_chat_on_create()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  conversation_id UUID;
BEGIN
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
    NEW.title || ' - Chat di Gruppo',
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
  
  -- Update event to mark group chat as enabled
  UPDATE public.events 
  SET enable_group_chat = true, group_chat_enabled_at = now()
  WHERE id = NEW.id;
  
  RETURN NEW;
END;
$function$;

-- Create trigger for automatic group chat creation
CREATE TRIGGER trigger_create_event_group_chat
  AFTER INSERT ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.create_event_group_chat_on_create();