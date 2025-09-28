-- Modify manage_event_participation to send notifications and emails for organizer approval/rejection
CREATE OR REPLACE FUNCTION public.manage_event_participation(event_id_param uuid, participant_user_id_param uuid, action_param text)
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
  event_details RECORD;
  participant_details RECORD;
  organizer_details RECORD;
  notification_id uuid;
BEGIN
  -- Get current user (organizer)
  organizer_id := auth.uid();
  
  IF organizer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
  END IF;

  -- Verify organizer owns the event and get event details
  SELECT is_paid, max_participants, title, location_name, start_date, ticket_price, payment_instructions
  INTO event_is_paid, max_participants_var, event_details.title, event_details.location_name, event_details.start_date, event_details.ticket_price, event_details.payment_instructions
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

  -- Count current confirmed participants
  SELECT COUNT(*) INTO current_confirmed
  FROM public.event_participants 
  WHERE event_id = event_id_param AND status = 'confirmed';

  -- Get participant and organizer details for notifications
  SELECT display_name, nickname FROM public.profiles 
  WHERE user_id = participant_user_id_param 
  INTO participant_details.display_name, participant_details.nickname;
  
  SELECT display_name, nickname FROM public.profiles 
  WHERE user_id = organizer_id 
  INTO organizer_details.display_name, organizer_details.nickname;

  CASE action_param
    WHEN 'approve' THEN
      IF current_status = 'pending_confirm' THEN
        -- Check capacity for approval
        IF max_participants_var IS NOT NULL AND current_confirmed >= max_participants_var THEN
          RETURN jsonb_build_object('success', false, 'message', 'Evento al completo, impossibile approvare');
        END IF;
        
        -- Approve request
        UPDATE public.event_participants 
        SET status = 'confirmed', payment_status = CASE WHEN event_is_paid THEN 'confirmed' ELSE 'not_required' END
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        result_message := 'Richiesta approvata con successo';
        
        -- Create notification for participant about approval
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          participant_user_id_param,
          'paid_event_registration_approved',
          'Iscrizione approvata!',
          format('✅ La tua richiesta per "%s" è stata approvata! %s', 
                 event_details.title,
                 CASE WHEN event_is_paid THEN 'Ora puoi procedere con il pagamento.' ELSE 'Sei ufficialmente iscritto!' END),
          jsonb_build_object(
            'event_id', event_id_param,
            'organizer_id', organizer_id,
            'event_title', event_details.title
          )
        ) RETURNING id INTO notification_id;
        
        -- Send approval email to participant
        PERFORM net.http_post(
          url := format('%s/functions/v1/send-event-email', current_setting('app.supabase_url')),
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
          ),
          body := jsonb_build_object(
            'to', (SELECT email FROM auth.users WHERE id = participant_user_id_param),
            'event_type', 'registration_approved',
            'event_data', jsonb_build_object(
              'event_title', event_details.title,
              'event_date', event_details.start_date,
              'event_location', event_details.location_name,
              'organizer_name', COALESCE(organizer_details.display_name, organizer_details.nickname, 'Organizzatore'),
              'payment_amount', event_details.ticket_price,
              'payment_instructions', event_details.payment_instructions
            ),
            'user_id', participant_user_id_param
          )::text
        );
        
      ELSIF current_status = 'waitlist' THEN
        -- Promote from waitlist
        IF max_participants_var IS NOT NULL AND current_confirmed >= max_participants_var THEN
          RETURN jsonb_build_object('success', false, 'message', 'Evento al completo, impossibile promuovere');
        END IF;
        
        UPDATE public.event_participants 
        SET status = CASE WHEN event_is_paid THEN 'pending_confirm' ELSE 'confirmed' END,
            payment_status = CASE WHEN event_is_paid THEN 'pending' ELSE 'not_required' END
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        result_message := CASE WHEN event_is_paid THEN 'Promosso a richiesta in attesa' ELSE 'Promosso e confermato' END;
        
        -- Create notification for promoted participant
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          participant_user_id_param,
          'promoted_from_waitlist',
          'Promosso dalla lista d''attesa!',
          format('🎉 Sei stato promosso dalla lista d''attesa per "%s"! %s', 
                 event_details.title,
                 CASE WHEN event_is_paid THEN 'Completa il pagamento per confermare la partecipazione.' ELSE 'Sei ufficialmente iscritto!' END),
          jsonb_build_object(
            'event_id', event_id_param,
            'organizer_id', organizer_id,
            'event_title', event_details.title
          )
        ) RETURNING id INTO notification_id;
        
        -- Send promotion email
        PERFORM net.http_post(
          url := format('%s/functions/v1/send-event-email', current_setting('app.supabase_url')),
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
          ),
          body := jsonb_build_object(
            'to', (SELECT email FROM auth.users WHERE id = participant_user_id_param),
            'event_type', 'promoted_from_waitlist',
            'event_data', jsonb_build_object(
              'event_title', event_details.title,
              'event_date', event_details.start_date,
              'event_location', event_details.location_name,
              'payment_amount', event_details.ticket_price,
              'payment_instructions', event_details.payment_instructions
            ),
            'user_id', participant_user_id_param
          )::text
        );
        
      ELSE
        RETURN jsonb_build_object('success', false, 'message', 'Stato non valido per approvazione');
      END IF;

    WHEN 'reject' THEN
      IF current_status IN ('pending_confirm', 'waitlist') THEN
        -- Remove participant
        DELETE FROM public.event_participants 
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        result_message := 'Richiesta rifiutata';
        
        -- Create notification for participant about rejection
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          participant_user_id_param,
          'paid_event_registration_rejected',
          'Richiesta non approvata',
          format('❌ La tua richiesta per "%s" non è stata approvata dall''organizzatore.', event_details.title),
          jsonb_build_object(
            'event_id', event_id_param,
            'organizer_id', organizer_id,
            'event_title', event_details.title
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
            'to', (SELECT email FROM auth.users WHERE id = participant_user_id_param),
            'event_type', 'registration_rejected',
            'event_data', jsonb_build_object(
              'event_title', event_details.title,
              'event_date', event_details.start_date,
              'event_location', event_details.location_name,
              'organizer_name', COALESCE(organizer_details.display_name, organizer_details.nickname, 'Organizzatore')
            ),
            'user_id', participant_user_id_param
          )::text
        );
        
      ELSE
        RETURN jsonb_build_object('success', false, 'message', 'Stato non valido per rifiuto');
      END IF;

    WHEN 'remove' THEN
      IF current_status = 'confirmed' THEN
        -- Remove confirmed participant
        DELETE FROM public.event_participants 
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        -- Try to promote someone from waitlist
        PERFORM public.promote_from_waitlist(event_id_param);
        
        result_message := 'Partecipante rimosso dall''evento';
      ELSE
        RETURN jsonb_build_object('success', false, 'message', 'Solo i partecipanti confermati possono essere rimossi');
      END IF;

    ELSE
      RETURN jsonb_build_object('success', false, 'message', 'Azione non valida');
  END CASE;

  RETURN jsonb_build_object('success', true, 'message', result_message);
END;
$$;