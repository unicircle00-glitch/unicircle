-- Create function and trigger to handle payment status changes for event participants
CREATE OR REPLACE FUNCTION public.handle_payment_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  event_details RECORD;
  participant_details RECORD;
  notification_id uuid;
BEGIN
  -- Only process if payment_status actually changed and involves paid events
  IF OLD.payment_status = NEW.payment_status THEN
    RETURN NEW;
  END IF;

  -- Get event details to check if it's a paid event
  SELECT e.title, e.location_name, e.start_date, e.ticket_price, e.is_paid, e.payment_instructions
  INTO event_details
  FROM public.events e
  WHERE e.id = NEW.event_id;

  -- Only process for paid events
  IF NOT event_details.is_paid THEN
    RETURN NEW;
  END IF;

  -- Get participant details
  SELECT display_name, nickname
  INTO participant_details
  FROM public.profiles
  WHERE user_id = NEW.user_id;

  -- Handle payment success
  IF NEW.payment_status = 'confirmed' AND OLD.payment_status IN ('pending', 'failed') THEN
    -- Create success notification
    INSERT INTO public.notifications (user_id, type, title, message, data)
    VALUES (
      NEW.user_id,
      'payment_successful',
      'Pagamento confermato!',
      format('💰 Il pagamento per "%s" è stato confermato. Sei ufficialmente iscritto!', event_details.title),
      jsonb_build_object(
        'event_id', NEW.event_id,
        'event_title', event_details.title,
        'payment_amount', event_details.ticket_price
      )
    ) RETURNING id INTO notification_id;
    
    -- Send success email
    PERFORM net.http_post(
      url := format('%s/functions/v1/send-event-email', current_setting('app.supabase_url')),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
      ),
      body := jsonb_build_object(
        'to', (SELECT email FROM auth.users WHERE id = NEW.user_id),
        'event_type', 'payment_successful',
        'event_data', jsonb_build_object(
          'event_title', event_details.title,
          'event_date', event_details.start_date,
          'event_location', event_details.location_name,
          'payment_amount', event_details.ticket_price
        ),
        'user_id', NEW.user_id
      )::text
    );
    
  -- Handle payment failure
  ELSIF NEW.payment_status = 'failed' AND OLD.payment_status = 'pending' THEN
    -- Create failure notification
    INSERT INTO public.notifications (user_id, type, title, message, data)
    VALUES (
      NEW.user_id,
      'payment_failed',
      'Problema con il pagamento',
      format('💳 Il pagamento per "%s" non è andato a buon fine. Riprova o contatta l''organizzatore.', event_details.title),
      jsonb_build_object(
        'event_id', NEW.event_id,
        'event_title', event_details.title,
        'payment_amount', event_details.ticket_price
      )
    ) RETURNING id INTO notification_id;
    
    -- Send failure email
    PERFORM net.http_post(
      url := format('%s/functions/v1/send-event-email', current_setting('app.supabase_url')),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
      ),
      body := jsonb_build_object(
        'to', (SELECT email FROM auth.users WHERE id = NEW.user_id),
        'event_type', 'payment_failed',
        'event_data', jsonb_build_object(
          'event_title', event_details.title,
          'event_date', event_details.start_date,
          'event_location', event_details.location_name,
          'payment_amount', event_details.ticket_price
        ),
        'user_id', NEW.user_id
      )::text
    );
    
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for payment status changes
DROP TRIGGER IF EXISTS handle_payment_status_change_trigger ON public.event_participants;
CREATE TRIGGER handle_payment_status_change_trigger
  AFTER UPDATE ON public.event_participants
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_payment_status_change();