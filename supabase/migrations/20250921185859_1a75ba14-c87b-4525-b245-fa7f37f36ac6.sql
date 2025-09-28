-- Semplificare gli stati per eventi a pagamento
-- Gli stati saranno: requested, approved, rejected, waitlist (per eventi con limite partecipanti)

-- Prima aggiorno tutti gli stati esistenti per renderli compatibili
UPDATE public.event_participants 
SET status = CASE 
  WHEN status = 'pending_confirm' THEN 'requested'
  WHEN status = 'confirmed' THEN 'approved'
  WHEN status = 'confirmed_paid' THEN 'approved'
  WHEN status = 'going' THEN 'approved'
  ELSE status -- mantieni waitlist e altri stati come sono
END;

-- Aggiorno la funzione manage_event_participation per gestire i nuovi stati
CREATE OR REPLACE FUNCTION public.manage_event_participation(
  event_id_param uuid,
  participant_user_id_param uuid,
  action_param text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  organizer_id uuid;
  current_status text;
  event_is_paid boolean;
  current_confirmed integer;
  max_participants_var integer;
  result_message text;
  event_title text;
  event_location_name text;
  event_start_date timestamp with time zone;
  event_ticket_price numeric;
  event_payment_instructions text;
  participant_display_name text;
  participant_nickname text;
  organizer_display_name text;
  organizer_nickname text;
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
  WHERE event_id = event_id_param AND user_id = participant_user_id_param;

  IF current_status IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Partecipante non trovato');
  END IF;

  -- Count current approved participants
  SELECT COUNT(*) INTO current_confirmed
  FROM public.event_participants 
  WHERE event_id = event_id_param AND status = 'approved';

  -- Get participant and organizer details for notifications
  SELECT display_name, nickname FROM public.profiles 
  WHERE user_id = participant_user_id_param 
  INTO participant_display_name, participant_nickname;
  
  SELECT display_name, nickname FROM public.profiles 
  WHERE user_id = organizer_id 
  INTO organizer_display_name, organizer_nickname;

  CASE action_param
    WHEN 'approve' THEN
      IF current_status = 'requested' THEN
        -- Check capacity for approval
        IF max_participants_var IS NOT NULL AND current_confirmed >= max_participants_var THEN
          RETURN jsonb_build_object('success', false, 'message', 'Evento al completo, impossibile approvare');
        END IF;
        
        -- Approve request
        UPDATE public.event_participants 
        SET status = 'approved', payment_status = CASE WHEN event_is_paid THEN 'pending' ELSE 'not_required' END
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        result_message := 'Richiesta approvata con successo';
        
        -- Create notification for participant about approval
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          participant_user_id_param,
          'event_registration_approved',
          'Richiesta approvata!',
          format('✅ La tua richiesta per "%s" è stata approvata!', event_title),
          jsonb_build_object(
            'event_id', event_id_param,
            'organizer_id', organizer_id,
            'event_title', event_title
          )
        ) RETURNING id INTO notification_id;
        
        -- Send approval email to participant
        PERFORM net.http_post(
          url := format('%s/functions/v1/send-event-notification', current_setting('app.supabase_url')),
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
          ),
          body := jsonb_build_object(
            'type', 'approved',
            'participant_email', (SELECT email FROM auth.users WHERE id = participant_user_id_param),
            'participant_name', COALESCE(participant_display_name, participant_nickname, 'Partecipante'),
            'event_title', event_title,
            'event_date', event_start_date,
            'event_location', event_location_name,
            'organizer_name', COALESCE(organizer_display_name, organizer_nickname, 'Organizzatore'),
            'is_paid', event_is_paid,
            'ticket_price', event_ticket_price
          )::text
        );
        
      ELSIF current_status = 'waitlist' THEN
        -- Promote from waitlist
        IF max_participants_var IS NOT NULL AND current_confirmed >= max_participants_var THEN
          RETURN jsonb_build_object('success', false, 'message', 'Evento al completo, impossibile promuovere');
        END IF;
        
        UPDATE public.event_participants 
        SET status = 'approved', payment_status = CASE WHEN event_is_paid THEN 'pending' ELSE 'not_required' END
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        result_message := 'Promosso dalla lista d\'attesa e approvato';
        
        -- Create notification for promoted participant
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          participant_user_id_param,
          'promoted_from_waitlist',
          'Promosso dalla lista d\'attesa!',
          format('🎉 Sei stato promosso dalla lista d\'attesa per "%s" e la tua partecipazione è approvata!', event_title),
          jsonb_build_object(
            'event_id', event_id_param,
            'organizer_id', organizer_id,
            'event_title', event_title
          )
        ) RETURNING id INTO notification_id;
        
        -- Send promotion email
        PERFORM net.http_post(
          url := format('%s/functions/v1/send-event-notification', current_setting('app.supabase_url')),
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
          ),
          body := jsonb_build_object(
            'type', 'promoted_and_approved',
            'participant_email', (SELECT email FROM auth.users WHERE id = participant_user_id_param),
            'participant_name', COALESCE(participant_display_name, participant_nickname, 'Partecipante'),
            'event_title', event_title,
            'event_date', event_start_date,
            'event_location', event_location_name,
            'organizer_name', COALESCE(organizer_display_name, organizer_nickname, 'Organizzatore'),
            'is_paid', event_is_paid,
            'ticket_price', event_ticket_price
          )::text
        );
        
      ELSE
        RETURN jsonb_build_object('success', false, 'message', 'Stato non valido per approvazione');
      END IF;

    WHEN 'reject' THEN
      IF current_status IN ('requested', 'waitlist') THEN
        -- Update status to rejected instead of deleting
        UPDATE public.event_participants 
        SET status = 'rejected'
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        result_message := 'Richiesta rifiutata';
        
        -- Create notification for participant about rejection
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          participant_user_id_param,
          'event_registration_rejected',
          'Richiesta non approvata',
          format('❌ La tua richiesta per "%s" non è stata approvata dall\'organizzatore.', event_title),
          jsonb_build_object(
            'event_id', event_id_param,
            'organizer_id', organizer_id,
            'event_title', event_title
          )
        ) RETURNING id INTO notification_id;
        
        -- Send rejection email
        PERFORM net.http_post(
          url := format('%s/functions/v1/send-event-notification', current_setting('app.supabase_url')),
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
          ),
          body := jsonb_build_object(
            'type', 'rejected',
            'participant_email', (SELECT email FROM auth.users WHERE id = participant_user_id_param),
            'participant_name', COALESCE(participant_display_name, participant_nickname, 'Partecipante'),
            'event_title', event_title,
            'event_date', event_start_date,
            'event_location', event_location_name,
            'organizer_name', COALESCE(organizer_display_name, organizer_nickname, 'Organizzatore')
          )::text
        );
        
      ELSE
        RETURN jsonb_build_object('success', false, 'message', 'Stato non valido per rifiuto');
      END IF;

    WHEN 'remove' THEN
      IF current_status = 'approved' THEN
        -- Remove approved participant
        DELETE FROM public.event_participants 
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        -- Try to promote someone from waitlist
        PERFORM public.promote_from_waitlist(event_id_param);
        
        result_message := 'Partecipante rimosso dall\'evento';
      ELSE
        RETURN jsonb_build_object('success', false, 'message', 'Solo i partecipanti approvati possono essere rimossi');
      END IF;

    ELSE
      RETURN jsonb_build_object('success', false, 'message', 'Azione non valida');
  END CASE;

  RETURN jsonb_build_object('success', true, 'message', result_message);
END;
$$;

-- Aggiorno anche la funzione toggle_event_participation per utilizzare il nuovo stato "requested"
CREATE OR REPLACE FUNCTION public.toggle_event_participation(event_id_param uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid;
  existing_participation RECORD;
  event_record RECORD;
  current_participant_count integer;
  result_message text;
  is_participating boolean := false;
  is_waitlist boolean := false;
  requires_organizer_contact boolean := false;
BEGIN
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Utente non autenticato');
  END IF;

  -- Get event details
  SELECT * INTO event_record FROM public.events WHERE id = event_id_param;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Evento non trovato');
  END IF;

  -- Check if user is the organizer
  IF event_record.user_id = current_user_id THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non puoi partecipare al tuo stesso evento');
  END IF;

  -- Check if user is already participating
  SELECT * INTO existing_participation 
  FROM public.event_participants 
  WHERE event_id = event_id_param AND user_id = current_user_id;

  -- Get current approved participant count
  SELECT COUNT(*) INTO current_participant_count
  FROM public.event_participants 
  WHERE event_id = event_id_param AND status = 'approved';

  IF existing_participation.id IS NOT NULL THEN
    -- User is already participating, remove them
    DELETE FROM public.event_participants 
    WHERE event_id = event_id_param AND user_id = current_user_id;
    
    -- If they were approved, try to promote someone from waitlist
    IF existing_participation.status = 'approved' THEN
      PERFORM public.promote_from_waitlist(event_id_param);
    END IF;
    
    result_message := 'Iscrizione cancellata con successo';
    is_participating := false;
  ELSE
    -- User wants to join
    IF event_record.is_paid THEN
      -- For paid events, always start with "requested" status
      INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
      VALUES (event_id_param, current_user_id, 'requested', 'pending');
      
      result_message := 'Richiesta di partecipazione inviata! L''organizzatore la esaminerà presto.';
      is_participating := true;
      requires_organizer_contact := true;
      
      -- Create notification for organizer
      INSERT INTO public.notifications (user_id, type, title, message, data)
      VALUES (
        event_record.user_id,
        'new_participation_request',
        'Nuova richiesta di iscrizione',
        format('👤 Hai una nuova richiesta di iscrizione per "%s"', event_record.title),
        jsonb_build_object(
          'event_id', event_id_param,
          'participant_id', current_user_id,
          'event_title', event_record.title
        )
      );
      
      -- Send email notification to organizer
      PERFORM net.http_post(
        url := format('%s/functions/v1/send-event-notification', current_setting('app.supabase_url')),
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
        ),
        body := jsonb_build_object(
          'type', 'new_request',
          'organizer_email', (SELECT email FROM auth.users WHERE id = event_record.user_id),
          'organizer_name', (SELECT COALESCE(display_name, nickname, 'Organizzatore') FROM public.profiles WHERE user_id = event_record.user_id),
          'participant_name', (SELECT COALESCE(display_name, nickname, 'Partecipante') FROM public.profiles WHERE user_id = current_user_id),
          'event_title', event_record.title,
          'event_date', event_record.start_date,
          'event_location', event_record.location_name
        )::text
      );
      
    ELSE
      -- For free events, check capacity and join directly
      IF event_record.max_participants IS NOT NULL AND current_participant_count >= event_record.max_participants THEN
        -- Event is full, add to waitlist
        INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
        VALUES (event_id_param, current_user_id, 'waitlist', 'not_required');
        
        result_message := 'Evento al completo! Sei stato aggiunto alla lista d''attesa.';
        is_participating := true;
        is_waitlist := true;
      ELSE
        -- Event has space, join directly
        INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
        VALUES (event_id_param, current_user_id, 'approved', 'not_required');
        
        result_message := 'Iscrizione confermata!';
        is_participating := true;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'success', true, 
    'message', result_message,
    'is_participating', is_participating,
    'is_waitlist', is_waitlist,
    'requires_organizer_contact', requires_organizer_contact
  );
END;
$$;