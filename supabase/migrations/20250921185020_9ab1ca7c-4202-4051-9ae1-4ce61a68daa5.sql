-- Fix the "event_details" record assignment issue in database functions
-- Replace RECORD usage with individual variables for cleaner and working code

-- Fix toggle_event_participation function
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
  event_title text;
  event_location_name text;
  event_start_date timestamp with time zone;
  event_ticket_price numeric;
  participant_display_name text;
  participant_nickname text;
  notification_id uuid;
BEGIN
  -- Get current user
  user_id_var := auth.uid();
  
  IF user_id_var IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
  END IF;

  -- Get event details including organizer
  SELECT max_participants, is_paid, user_id, title, location_name, start_date, ticket_price
  INTO max_participants_var, event_is_paid, event_organizer, event_title, event_location_name, event_start_date, event_ticket_price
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
        INTO participant_display_name, participant_nickname;
        
        -- Create notification for event organizer about new paid registration request
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          event_organizer,
          'paid_event_registration_request',
          'Nuova richiesta di iscrizione',
          format('💰 %s ha richiesto di iscriversi al tuo evento a pagamento "%s"', 
                 COALESCE(participant_display_name, participant_nickname, 'Un utente'), 
                 event_title),
          jsonb_build_object(
            'event_id', event_id_param,
            'participant_id', user_id_var,
            'event_title', event_title,
            'participant_name', COALESCE(participant_display_name, participant_nickname, 'Utente')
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
              'event_title', event_title,
              'event_date', event_start_date,
              'event_location', event_location_name,
              'participant_name', COALESCE(participant_display_name, participant_nickname, 'Utente'),
              'payment_amount', event_ticket_price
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

-- Fix manage_participant_status function
CREATE OR REPLACE FUNCTION public.manage_participant_status(event_id_param uuid, participant_id_param uuid, new_status_param text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  organizer_id uuid;
  current_status text;
  event_is_paid boolean;
  max_participants_var integer;
  event_title text;
  event_location_name text;
  event_start_date timestamp with time zone;
  event_ticket_price numeric;
  event_payment_instructions text;
  participant_display_name text;
  participant_nickname text;
  notification_id uuid;
BEGIN
  -- Get current user (organizer)
  organizer_id := auth.uid();
  
  IF organizer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
  END IF;

  -- Verify organizer owns the event and get event details
  SELECT is_paid, max_participants, title, location_name, start_date, ticket_price, payment_instructions
  INTO event_is_paid, max_participants_var, event_title, event_location_name, event_start_date, event_ticket_price, event_payment_instructions
  FROM public.events 
  WHERE id = event_id_param AND user_id = organizer_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autorizzato a gestire questo evento');
  END IF;

  -- Get participant current status
  SELECT status INTO current_status
  FROM public.event_participants 
  WHERE event_id = event_id_param AND user_id = participant_id_param;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Partecipante non trovato');
  END IF;

  -- Get participant details for notification
  SELECT display_name, nickname FROM public.profiles 
  WHERE user_id = participant_id_param 
  INTO participant_display_name, participant_nickname;

  CASE new_status_param
    WHEN 'confirmed' THEN
      -- Approve participant
      UPDATE public.event_participants 
      SET status = 'confirmed'
      WHERE event_id = event_id_param AND user_id = participant_id_param;
      
      -- Create notification for approved participant
      INSERT INTO public.notifications (user_id, type, title, message, data)
      VALUES (
        participant_id_param,
        'event_approval',
        'Richiesta approvata!',
        format('🎉 La tua richiesta per "%s" è stata approvata dall''organizzatore!', 
               event_title),
        jsonb_build_object(
          'event_id', event_id_param,
          'event_title', event_title
        )
      ) RETURNING id INTO notification_id;
      
      -- Send confirmation email for both paid and free events
      PERFORM net.http_post(
        url := format('%s/functions/v1/send-event-email', current_setting('app.supabase_url')),
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
        ),
        body := jsonb_build_object(
          'to', (SELECT email FROM auth.users WHERE id = participant_id_param),
          'event_type', 'request_approved',
          'event_data', jsonb_build_object(
            'event_title', event_title,
            'event_date', event_start_date,
            'event_location', event_location_name,
            'payment_amount', event_ticket_price,
            'payment_instructions', event_payment_instructions
          ),
          'user_id', participant_id_param
        )::text
      );
      
    WHEN 'rejected' THEN
      -- Reject participant
      DELETE FROM public.event_participants 
      WHERE event_id = event_id_param AND user_id = participant_id_param;
      
      -- Create notification for rejected participant
      INSERT INTO public.notifications (user_id, type, title, message, data)
      VALUES (
        participant_id_param,
        'event_rejection',
        'Richiesta non approvata',
        format('❌ La tua richiesta per "%s" non è stata approvata dall''organizzatore.', event_title),
        jsonb_build_object(
          'event_id', event_id_param,
          'event_title', event_title
        )
      ) RETURNING id INTO notification_id;
      
      -- Send rejection email
      PERFORM net.http_post(
        url := format('%s/functions/v1/send-event-email', current_setting('app.supabase_url')),
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
        ),
        body := jsonb_build_object(
          'to', (SELECT email FROM auth.users WHERE id = participant_id_param),
          'event_type', 'request_rejected',
          'event_data', jsonb_build_object(
            'event_title', event_title,
            'event_date', event_start_date,
            'event_location', event_location_name
          ),
          'user_id', participant_id_param
        )::text
      );
      
      -- Try to promote someone from waitlist if space available
      PERFORM public.promote_from_waitlist(event_id_param);
      
    ELSE
      RETURN jsonb_build_object('success', false, 'message', 'Stato non valido');
  END CASE;
  
  RETURN jsonb_build_object(
    'success', true, 
    'message', 'Stato partecipante aggiornato con successo'
  );
END;
$$;

-- Fix handle_stripe_payment_status function  
CREATE OR REPLACE FUNCTION public.handle_stripe_payment_status(session_id_param text, payment_status_param text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  participant_record RECORD;
  event_title text;
  event_location_name text;
  event_start_date timestamp with time zone;
  event_ticket_price numeric;
  event_is_paid boolean;
  notification_id uuid;
BEGIN
  -- Get participant and event details
  SELECT ep.event_id, ep.user_id, e.title, e.location_name, e.start_date, e.ticket_price, e.is_paid
  INTO participant_record.event_id, participant_record.user_id, event_title, event_location_name, event_start_date, event_ticket_price, event_is_paid
  FROM public.event_participants ep
  JOIN public.events e ON ep.event_id = e.id
  WHERE ep.stripe_session_id = session_id_param;
  
  IF NOT FOUND THEN
    RETURN; -- No matching participant found
  END IF;
  
  -- Only handle paid events
  IF NOT event_is_paid THEN
    RETURN;
  END IF;
  
  IF payment_status_param = 'completed' THEN
    -- Mark as confirmed and paid
    UPDATE public.event_participants 
    SET status = 'confirmed', payment_status = 'completed'
    WHERE stripe_session_id = session_id_param;
    
    -- Create success notification
    INSERT INTO public.notifications (user_id, type, title, message, data)
    VALUES (
      participant_record.user_id,
      'payment_confirmed',
      'Pagamento confermato!',
      format('💰 Il pagamento per "%s" è stato confermato. Sei ufficialmente iscritto!', event_title),
      jsonb_build_object(
        'event_id', participant_record.event_id,
        'event_title', event_title,
        'payment_amount', event_ticket_price
      )
    ) RETURNING id INTO notification_id;
    
    -- Send confirmation email
    PERFORM net.http_post(
      url := format('%s/functions/v1/send-event-email', current_setting('app.supabase_url')),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
      ),
      body := jsonb_build_object(
        'to', (SELECT email FROM auth.users WHERE id = participant_record.user_id),
        'event_type', 'payment_confirmed',
        'event_data', jsonb_build_object(
          'event_title', event_title,
          'event_date', event_start_date,
          'event_location', event_location_name,
          'payment_amount', event_ticket_price
        ),
        'user_id', participant_record.user_id
      )::text
    );
    
  ELSIF payment_status_param = 'failed' THEN
    -- Create failure notification
    INSERT INTO public.notifications (user_id, type, title, message, data)
    VALUES (
      participant_record.user_id,
      'payment_failed',
      'Pagamento non riuscito',
      format('💳 Il pagamento per "%s" non è andato a buon fine. Riprova o contatta l''organizzatore.', event_title),
      jsonb_build_object(
        'event_id', participant_record.event_id,
        'event_title', event_title,
        'payment_amount', event_ticket_price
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
        'to', (SELECT email FROM auth.users WHERE id = participant_record.user_id),
        'event_type', 'payment_failed',
        'event_data', jsonb_build_object(
          'event_title', event_title,
          'event_date', event_start_date,
          'event_location', event_location_name,
          'payment_amount', event_ticket_price
        ),
        'user_id', participant_record.user_id
      )::text
    );
    
    -- Remove failed payment record
    DELETE FROM public.event_participants 
    WHERE stripe_session_id = session_id_param;
    
    -- Try to promote someone from waitlist
    PERFORM public.promote_from_waitlist(participant_record.event_id);
  END IF;
END;
$$;