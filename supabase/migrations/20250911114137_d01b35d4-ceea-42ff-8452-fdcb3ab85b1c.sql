-- Update the toggle_event_participation function to handle paid events without requiring payment
CREATE OR REPLACE FUNCTION public.toggle_event_participation(event_id_param uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  user_id_var uuid;
  is_participating boolean;
  current_participants integer;
  max_participants_var integer;
  user_status text;
  event_is_paid boolean;
BEGIN
  -- Get current user
  user_id_var := auth.uid();
  
  IF user_id_var IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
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

  -- Get event max participants and payment info
  SELECT max_participants, is_paid INTO max_participants_var, event_is_paid
  FROM public.events 
  WHERE id = event_id_param;

  IF is_participating THEN
    -- User is participating, remove them
    DELETE FROM public.event_participants 
    WHERE event_id = event_id_param AND user_id = user_id_var;
    
    RETURN jsonb_build_object(
      'success', true, 
      'message', CASE 
        WHEN user_status = 'waitlist' THEN 'Ti sei rimosso dalla lista d''attesa'
        ELSE 'Ti sei ritirato dall''evento'
      END,
      'is_participating', false
    );
  ELSE
    -- User is not participating, add them
    SELECT COUNT(*) INTO current_participants
    FROM public.event_participants 
    WHERE event_id = event_id_param AND status = 'confirmed';
    
    IF max_participants_var IS NOT NULL AND current_participants >= max_participants_var THEN
      -- Event is full, add to waitlist
      INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
      VALUES (event_id_param, user_id_var, 'waitlist', CASE WHEN event_is_paid THEN 'pending' ELSE 'not_required' END);
      
      RETURN jsonb_build_object(
        'success', true, 
        'message', 'Evento al completo! Sei stato aggiunto alla lista d''attesa',
        'is_participating', true,
        'is_waitlist', true
      );
    ELSE
      -- Space available, confirm participation
      INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
      VALUES (event_id_param, user_id_var, 'confirmed', CASE WHEN event_is_paid THEN 'pending' ELSE 'not_required' END);
      
      RETURN jsonb_build_object(
        'success', true, 
        'message', CASE 
          WHEN event_is_paid THEN 'Ti sei iscritto all''evento. Il pagamento sarà concordato direttamente con l''organizzatore'
          ELSE 'Ti sei iscritto all''evento'
        END,
        'is_participating', true,
        'is_waitlist', false,
        'requires_organizer_contact', event_is_paid
      );
    END IF;
  END IF;
END;
$function$