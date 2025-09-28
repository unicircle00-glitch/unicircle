-- Modify toggle_event_participation to send notifications and emails for paid events
CREATE OR REPLACE FUNCTION public.toggle_event_participation(event_id_param uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_id_var uuid;
  is_participating boolean;
  current_confirmed integer;
  max_participants_var integer;
  user_status text;
  event_is_paid boolean;
  event_organizer uuid;
  event_details RECORD;
  participant_details RECORD;
  notification_id uuid;
BEGIN
  -- Get current user
  user_id_var := auth.uid();
  
  IF user_id_var IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
  END IF;

  -- Get event details including organizer
  SELECT max_participants, is_paid, user_id, title, location_name, start_date, ticket_price
  INTO max_participants_var, event_is_paid, event_organizer, event_details.title, event_details.location_name, event_details.start_date, event_details.ticket_price
  FROM public.events 
  WHERE id = event_id_param;

  -- Prevent organizer from participating in their own event
  IF user_id_var = event_organizer THEN
    RETURN jsonb_build_object('success', false, 'message', 'L''organizzatore non può iscriversi al proprio evento');
  END IF;

  -- Check if user is already participating and get their status
  SELECT EXISTS(
    SELECT 1 FROM public.event_participants 
    WHERE event_id = event_id_param AND user_id = user_id_var
  ), COALESCE(
    (SELECT status FROM public.event_participants 
     WHERE event_id = event_id_param AND user_id = user_id_var LIMIT 1), 
    ''
  ) INTO is_participating, user_status;

  IF is_participating THEN
    -- User is participating, handle cancellation based on status
    CASE user_status
      WHEN 'confirmed' THEN
        -- Remove confirmed participant
        DELETE FROM public.event_participants 
        WHERE event_id = event_id_param AND user_id = user_id_var;
        
        -- Try to promote someone from waitlist
        PERFORM public.promote_from_waitlist(event_id_param);
        
        RETURN jsonb_build_object(
          'success', true, 
          'message', 'Ti sei ritirato dall''evento',
          'is_participating', false
        );
        
      WHEN 'pending_confirm' THEN
        -- Cancel pending request
        DELETE FROM public.event_participants 
        WHERE event_id = event_id_param AND user_id = user_id_var;
        
        RETURN jsonb_build_object(
          'success', true, 
          'message', 'Richiesta annullata',
          'is_participating', false
        );
        
      WHEN 'waitlist' THEN
        -- Remove from waitlist
        DELETE FROM public.event_participants 
        WHERE event_id = event_id_param AND user_id = user_id_var;
        
        RETURN jsonb_build_object(
          'success', true, 
          'message', 'Rimosso dalla lista d''attesa',
          'is_participating', false
        );
        
      ELSE
        -- Remove any other status
        DELETE FROM public.event_participants 
        WHERE event_id = event_id_param AND user_id = user_id_var;
        
        RETURN jsonb_build_object(
          'success', true, 
          'message', 'Iscrizione annullata',
          'is_participating', false
        );
    END CASE;
  ELSE
    -- User is not participating, add them
    SELECT COUNT(*) INTO current_confirmed
    FROM public.event_participants 
    WHERE event_id = event_id_param AND status = 'confirmed';
    
    IF event_is_paid THEN
      -- For paid events, check capacity for confirmed participants only
      IF max_participants_var IS NOT NULL AND current_confirmed >= max_participants_var THEN
        -- Event is full, add to waitlist
        INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
        VALUES (event_id_param, user_id_var, 'waitlist', 'pending');
        
        RETURN jsonb_build_object(
          'success', true, 
          'message', 'Evento al completo! Sei stato aggiunto alla lista d''attesa',
          'is_participating', true,
          'status', 'waitlist'
        );
      ELSE
        -- Space available, create pending request
        INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
        VALUES (event_id_param, user_id_var, 'pending_confirm', 'pending');
        
        -- Get participant details for notification
        SELECT display_name, nickname FROM public.profiles 
        WHERE user_id = user_id_var 
        INTO participant_details.display_name, participant_details.nickname;
        
        -- Create notification for event organizer about new paid registration request
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          event_organizer,
          'paid_event_registration_request',
          'Nuova richiesta di iscrizione',
          format('💰 %s ha richiesto di iscriversi al tuo evento a pagamento "%s"', 
                 COALESCE(participant_details.display_name, participant_details.nickname, 'Un utente'), 
                 event_details.title),
          jsonb_build_object(
            'event_id', event_id_param,
            'participant_id', user_id_var,
            'event_title', event_details.title,
            'participant_name', COALESCE(participant_details.display_name, participant_details.nickname, 'Utente')
          )
        ) RETURNING id INTO notification_id;
        
        -- Send email to organizer using edge function (asynchronous)
        PERFORM net.http_post(
          url := format('%s/functions/v1/send-event-email', current_setting('app.supabase_url')),
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
          ),
          body := jsonb_build_object(
            'to', (SELECT email FROM auth.users WHERE id = event_organizer),
            'event_type', 'registration_request',
            'event_data', jsonb_build_object(
              'event_title', event_details.title,
              'event_date', event_details.start_date,
              'event_location', event_details.location_name,
              'participant_name', COALESCE(participant_details.display_name, participant_details.nickname, 'Utente'),
              'payment_amount', event_details.ticket_price
            ),
            'user_id', event_organizer
          )::text
        );
        
        RETURN jsonb_build_object(
          'success', true, 
          'message', 'Richiesta inviata all''organizzatore. Ti contatteremo con le istruzioni per il pagamento una volta approvata.',
          'is_participating', true,
          'status', 'pending_confirm'
        );
      END IF;
    ELSE
      -- Free events - existing logic
      IF max_participants_var IS NOT NULL AND current_confirmed >= max_participants_var THEN
        INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
        VALUES (event_id_param, user_id_var, 'waitlist', 'not_required');
        
        RETURN jsonb_build_object(
          'success', true, 
          'message', 'Evento al completo! Sei stato aggiunto alla lista d''attesa',
          'is_participating', true,
          'status', 'waitlist'
        );
      ELSE
        INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
        VALUES (event_id_param, user_id_var, 'confirmed', 'not_required');
        
        RETURN jsonb_build_object(
          'success', true, 
          'message', 'Ti sei iscritto all''evento',
          'is_participating', true,
          'status', 'confirmed'
        );
      END IF;
    END IF;
  END IF;
END;
$$;