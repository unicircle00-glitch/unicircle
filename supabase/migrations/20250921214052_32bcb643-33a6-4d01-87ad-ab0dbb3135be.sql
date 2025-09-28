-- Fix toggle_event_participation function to handle free events correctly
CREATE OR REPLACE FUNCTION public.toggle_event_participation(event_id_param uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  current_user_id uuid;
  event_record RECORD;
  participation_record RECORD;
  confirmed_count INTEGER;
  waitlist_count INTEGER;
  can_join BOOLEAN := false;
  result_message TEXT;
  is_waitlist BOOLEAN := false;
BEGIN
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'User not authenticated');
  END IF;

  -- Get event details
  SELECT * INTO event_record FROM public.events WHERE id = event_id_param;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Event not found');
  END IF;

  -- Check if user is already participating
  SELECT * INTO participation_record 
  FROM public.event_participants 
  WHERE event_id = event_id_param AND user_id = current_user_id;

  -- If already participating, remove participation
  IF FOUND THEN
    DELETE FROM public.event_participants 
    WHERE event_id = event_id_param AND user_id = current_user_id;
    
    RETURN jsonb_build_object(
      'success', true, 
      'message', 'Partecipazione rimossa con successo',
      'is_participating', false
    );
  END IF;

  -- Count current confirmed participants
  SELECT COUNT(*) INTO confirmed_count
  FROM public.event_participants 
  WHERE event_id = event_id_param AND status IN ('confirmed', 'confirmed_paid');

  -- Check if event has space
  IF event_record.max_participants IS NULL OR confirmed_count < event_record.max_participants THEN
    can_join := true;
  END IF;

  -- Determine participation status and payment status
  IF can_join THEN
    IF event_record.is_paid THEN
      -- For paid events, insert with pending_payment status
      INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
      VALUES (event_id_param, current_user_id, 'pending_payment', 'pending');
      
      result_message := 'Procedi al pagamento per confermare la partecipazione';
    ELSE
      -- For free events, insert with confirmed status and NULL payment_status
      INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
      VALUES (event_id_param, current_user_id, 'confirmed', NULL);
      
      result_message := 'Iscrizione confermata! Ti aspettiamo all''evento';
    END IF;
  ELSE
    -- Add to waitlist
    is_waitlist := true;
    INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
    VALUES (event_id_param, current_user_id, 'waitlist', NULL);
    
    result_message := 'Aggiunto alla lista d''attesa. Ti contatteremo se si libera un posto';
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'message', result_message,
    'is_participating', true,
    'is_waitlist', is_waitlist
  );
END;
$function$;