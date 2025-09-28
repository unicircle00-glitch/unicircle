-- Add organizer protection to event participation function
CREATE OR REPLACE FUNCTION public.toggle_event_participation(event_id_param uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  user_id_var uuid;
  is_participating boolean;
  current_confirmed integer;
  max_participants_var integer;
  user_status text;
  event_is_paid boolean;
  event_organizer uuid;
BEGIN
  -- Get current user
  user_id_var := auth.uid();
  
  IF user_id_var IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
  END IF;

  -- Get event details including organizer
  SELECT max_participants, is_paid, user_id INTO max_participants_var, event_is_paid, event_organizer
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
        
        RETURN jsonb_build_object(
          'success', true, 
          'message', 'Richiesta inviata. Ti contatteremo con le istruzioni per il pagamento. La tua richiesta è in attesa di conferma.',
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
$function$;