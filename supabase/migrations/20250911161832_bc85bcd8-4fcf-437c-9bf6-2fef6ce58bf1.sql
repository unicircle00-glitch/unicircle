-- Enable realtime for events table
ALTER TABLE public.events REPLICA IDENTITY FULL;

-- Add events table to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;

-- Function to handle event deletion notifications
CREATE OR REPLACE FUNCTION public.notify_event_participants_on_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Insert notifications for all confirmed participants
  INSERT INTO public.notifications (user_id, type, title, message, data)
  SELECT 
    ep.user_id,
    'event_deleted',
    'Evento eliminato',
    '⚠️ L''evento "' || OLD.title || '" è stato eliminato dall''organizzatore.',
    jsonb_build_object('event_id', OLD.id, 'event_title', OLD.title)
  FROM public.event_participants ep
  WHERE ep.event_id = OLD.id 
  AND ep.status IN ('confirmed', 'confirmed_paid', 'pending_confirm')
  AND ep.user_id != OLD.user_id; -- Don't notify the organizer

  -- Disable associated group chat
  UPDATE public.conversations 
  SET is_active = false
  WHERE event_id = OLD.id AND conversation_type = 'group';

  RETURN OLD;
END;
$$;

-- Function to handle event cancellation notifications
CREATE OR REPLACE FUNCTION public.notify_event_participants_on_cancellation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Check if event was cancelled
  IF OLD.event_status != 'cancelled' AND NEW.event_status = 'cancelled' THEN
    -- Insert notifications for all confirmed participants
    INSERT INTO public.notifications (user_id, type, title, message, data)
    SELECT 
      ep.user_id,
      'event_cancelled',
      'Evento annullato',
      '⚠️ L''evento "' || NEW.title || '" è stato annullato dall''organizzatore.',
      jsonb_build_object('event_id', NEW.id, 'event_title', NEW.title, 'cancellation_reason', NEW.cancellation_reason)
    FROM public.event_participants ep
    WHERE ep.event_id = NEW.id 
    AND ep.status IN ('confirmed', 'confirmed_paid', 'pending_confirm')
    AND ep.user_id != NEW.user_id; -- Don't notify the organizer

    -- Disable associated group chat
    UPDATE public.conversations 
    SET is_active = false
    WHERE event_id = NEW.id AND conversation_type = 'group';
  END IF;

  RETURN NEW;
END;
$$;

-- Create triggers
CREATE TRIGGER event_deletion_notification
AFTER DELETE ON public.events
FOR EACH ROW
EXECUTE FUNCTION public.notify_event_participants_on_deletion();

CREATE TRIGGER event_cancellation_notification
AFTER UPDATE ON public.events
FOR EACH ROW
EXECUTE FUNCTION public.notify_event_participants_on_cancellation();