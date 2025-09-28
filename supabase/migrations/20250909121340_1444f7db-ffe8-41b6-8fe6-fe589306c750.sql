-- Add min/max participants and event status to events table
ALTER TABLE public.events ADD COLUMN min_participants INTEGER;
ALTER TABLE public.events ADD COLUMN event_status TEXT DEFAULT 'pending' CHECK (event_status IN ('pending', 'confirmed', 'cancelled'));
ALTER TABLE public.events ADD COLUMN cancellation_reason TEXT;
ALTER TABLE public.events ADD COLUMN cancelled_at TIMESTAMPTZ;

-- Add index for event status queries
CREATE INDEX idx_events_status ON public.events(event_status);
CREATE INDEX idx_events_start_date_status ON public.events(start_date, event_status);

-- Function to check and update event status based on min participants
CREATE OR REPLACE FUNCTION public.check_event_min_participants()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  event_record RECORD;
  confirmed_count INTEGER;
BEGIN
  -- Check events that are 24 hours from starting and still pending
  FOR event_record IN 
    SELECT * FROM public.events 
    WHERE event_status = 'pending'
    AND min_participants IS NOT NULL
    AND start_date <= NOW() + INTERVAL '24 hours'
    AND start_date > NOW()
  LOOP
    -- Count confirmed participants
    SELECT COUNT(*) INTO confirmed_count
    FROM public.event_participants 
    WHERE event_id = event_record.id 
    AND status IN ('confirmed', 'confirmed_paid');
    
    -- Check if minimum is reached
    IF confirmed_count >= event_record.min_participants THEN
      -- Confirm the event
      UPDATE public.events 
      SET event_status = 'confirmed'
      WHERE id = event_record.id;
    ELSIF event_record.start_date <= NOW() + INTERVAL '12 hours' THEN
      -- Cancel the event if within 12 hours and min not reached
      UPDATE public.events 
      SET 
        event_status = 'cancelled',
        cancellation_reason = 'Numero minimo di partecipanti non raggiunto',
        cancelled_at = NOW()
      WHERE id = event_record.id;
    END IF;
  END LOOP;
END;
$$;

-- Function to promote waitlist users when someone leaves
CREATE OR REPLACE FUNCTION public.promote_from_waitlist(event_id_param uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  event_max INTEGER;
  current_count INTEGER;
  waitlist_user uuid;
BEGIN
  -- Get event max participants
  SELECT max_participants INTO event_max
  FROM public.events 
  WHERE id = event_id_param;
  
  -- Count current confirmed participants
  SELECT COUNT(*) INTO current_count
  FROM public.event_participants 
  WHERE event_id = event_id_param 
  AND status IN ('confirmed', 'confirmed_paid');
  
  -- Check if we can promote someone from waitlist
  IF event_max IS NULL OR current_count < event_max THEN
    -- Get first waitlist user
    SELECT user_id INTO waitlist_user
    FROM public.event_participants 
    WHERE event_id = event_id_param 
    AND status = 'waitlist'
    ORDER BY joined_at ASC
    LIMIT 1;
    
    -- Promote if found
    IF waitlist_user IS NOT NULL THEN
      UPDATE public.event_participants 
      SET status = 'confirmed'
      WHERE event_id = event_id_param 
      AND user_id = waitlist_user;
    END IF;
  END IF;
END;
$$;

-- Trigger to promote from waitlist when someone leaves
CREATE OR REPLACE FUNCTION public.handle_participant_removal()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Only act if a confirmed participant was removed
  IF OLD.status IN ('confirmed', 'confirmed_paid') THEN
    PERFORM public.promote_from_waitlist(OLD.event_id);
  END IF;
  RETURN OLD;
END;
$$;

CREATE TRIGGER promote_waitlist_on_removal
  AFTER DELETE ON public.event_participants
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_participant_removal();

-- Also handle status changes (confirmed -> cancelled)
CREATE OR REPLACE FUNCTION public.handle_participant_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- If someone went from confirmed to not confirmed
  IF OLD.status IN ('confirmed', 'confirmed_paid') 
     AND NEW.status NOT IN ('confirmed', 'confirmed_paid') THEN
    PERFORM public.promote_from_waitlist(OLD.event_id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER promote_waitlist_on_status_change
  AFTER UPDATE ON public.event_participants
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_participant_status_change();