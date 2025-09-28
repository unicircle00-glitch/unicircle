-- Extend event_participants table to track payment information
ALTER TABLE public.event_participants ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending';
ALTER TABLE public.event_participants ADD COLUMN IF NOT EXISTS stripe_session_id TEXT;
ALTER TABLE public.event_participants ADD COLUMN IF NOT EXISTS stripe_payment_intent_id TEXT;
ALTER TABLE public.event_participants ADD COLUMN IF NOT EXISTS amount_paid NUMERIC;
ALTER TABLE public.event_participants ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'eur';

-- Update status values to include payment statuses
-- confirmed: free event or paid and confirmed
-- confirmed_paid: paid event with successful payment
-- waitlist: waiting for a spot
-- pending_payment: paid event, waiting for payment confirmation

-- Add index for efficient queries
CREATE INDEX IF NOT EXISTS idx_event_participants_payment_status ON public.event_participants(payment_status);
CREATE INDEX IF NOT EXISTS idx_event_participants_stripe_session ON public.event_participants(stripe_session_id);

-- Update the toggle_event_participation function to handle paid events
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

  -- Check if event is paid
  SELECT is_paid INTO event_is_paid
  FROM public.events 
  WHERE id = event_id_param;

  -- Check if user is already participating and get their status
  SELECT EXISTS(
    SELECT 1 FROM public.event_participants 
    WHERE event_id = event_id_param AND user_id = user_id_var
  ), COALESCE(
    (SELECT status FROM public.event_participants 
     WHERE event_id = event_id_param AND user_id = user_id_var LIMIT 1), 
    ''
  ) INTO is_participating, user_status;

  -- Get event max participants
  SELECT max_participants INTO max_participants_var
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
    IF event_is_paid THEN
      -- For paid events, we need to handle payment flow
      RETURN jsonb_build_object(
        'success', false, 
        'message', 'Questo è un evento a pagamento, usa il bottone di acquisto',
        'requires_payment', true
      );
    ELSE
      -- Free event logic (existing)
      SELECT COUNT(*) INTO current_participants
      FROM public.event_participants 
      WHERE event_id = event_id_param AND status = 'confirmed';
      
      IF max_participants_var IS NOT NULL AND current_participants >= max_participants_var THEN
        -- Event is full, add to waitlist
        INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
        VALUES (event_id_param, user_id_var, 'waitlist', 'not_required');
        
        RETURN jsonb_build_object(
          'success', true, 
          'message', 'Evento al completo! Sei stato aggiunto alla lista d''attesa',
          'is_participating', true,
          'is_waitlist', true
        );
      ELSE
        -- Space available, confirm participation
        INSERT INTO public.event_participants (event_id, user_id, status, payment_status)
        VALUES (event_id_param, user_id_var, 'confirmed', 'not_required');
        
        RETURN jsonb_build_object(
          'success', true, 
          'message', 'Ti sei iscritto all''evento',
          'is_participating', true,
          'is_waitlist', false
        );
      END IF;
    END IF;
  END IF;
END;
$function$;