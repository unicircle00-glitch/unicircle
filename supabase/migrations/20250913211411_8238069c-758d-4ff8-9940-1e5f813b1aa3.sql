-- Fix the update_hosting_request_status function to also update the event status
CREATE OR REPLACE FUNCTION public.update_hosting_request_status(
  request_event_id UUID,
  request_activity_id UUID,
  new_status TEXT,
  response_msg TEXT DEFAULT NULL,
  responded_by_user_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  request_exists BOOLEAN;
BEGIN
  -- Verify the request exists and is pending
  SELECT EXISTS(
    SELECT 1 FROM public.event_activity_requests 
    WHERE event_id = request_event_id 
    AND activity_id = request_activity_id 
    AND status = 'pending'
  ) INTO request_exists;

  IF NOT request_exists THEN
    RAISE EXCEPTION 'Request not found or not in pending status';
  END IF;

  -- Update the hosting request
  UPDATE public.event_activity_requests
  SET 
    status = new_status,
    response_message = response_msg,
    responded_by = responded_by_user_id,
    responded_at = NOW()
  WHERE event_id = request_event_id 
    AND activity_id = request_activity_id 
    AND status = 'pending';

  -- If approved, update the event status to PUBLIC
  IF new_status = 'approved' THEN
    UPDATE public.events
    SET 
      publish_status = 'PUBLIC',
      approved_by = responded_by_user_id,
      approved_at = NOW()
    WHERE id = request_event_id;
    
    RAISE NOTICE 'Event % updated to PUBLIC status', request_event_id;
  ELSIF new_status = 'rejected' THEN
    -- If rejected, update the event status to REJECTED
    UPDATE public.events
    SET 
      publish_status = 'REJECTED',
      rejected_at = NOW(),
      rejected_reason = response_msg
    WHERE id = request_event_id;
    
    RAISE NOTICE 'Event % updated to REJECTED status', request_event_id;
  END IF;

  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error updating request status: %', SQLERRM;
END;
$$;