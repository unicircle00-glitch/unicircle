-- Create atomic function for event approval
CREATE OR REPLACE FUNCTION public.approve_event_hosting_request(
  p_request_id uuid,
  p_event_id uuid,
  p_approver_id uuid,
  p_response_message text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_request RECORD;
  v_event RECORD;
  v_activity RECORD;
  v_organizer RECORD;
  v_result jsonb := '{"success": false}';
BEGIN
  -- Start transaction (implicit in function)
  
  -- 1. Get and validate request
  SELECT * INTO v_request
  FROM event_activity_requests
  WHERE id = p_request_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Request not found or already processed');
  END IF;
  
  -- 2. Get event details
  SELECT * INTO v_event
  FROM events
  WHERE id = p_event_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Event not found');
  END IF;
  
  -- 3. Get activity details for venue sync
  SELECT 
    p.user_id,
    p.activity_name,
    p.full_address,
    p.address_coordinates
  INTO v_activity
  FROM profiles p
  WHERE p.user_id = v_request.activity_id AND p.user_type = 'activity';
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Activity not found');
  END IF;
  
  -- 4. Validate venue has required data
  IF v_activity.full_address IS NULL OR v_activity.address_coordinates IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Attività deve completare indirizzo e coordinate prima di approvare');
  END IF;
  
  -- 5. Validate event timing
  IF v_event.start_date <= now() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Cannot approve events that have already started');
  END IF;
  
  IF v_event.end_date IS NOT NULL AND v_event.end_date <= v_event.start_date THEN
    RETURN jsonb_build_object('success', false, 'error', 'Event end time must be after start time');
  END IF;
  
  -- 6. Get organizer details for notification
  SELECT display_name, avatar_url INTO v_organizer
  FROM profiles
  WHERE user_id = v_event.user_id;
  
  -- 7. ATOMIC TRANSACTION: Update request status
  UPDATE event_activity_requests
  SET 
    status = 'approved',
    response_message = p_response_message,
    responded_by = p_approver_id,
    responded_at = now()
  WHERE id = p_request_id;
  
  -- 8. ATOMIC TRANSACTION: Update event with complete venue sync
  UPDATE events
  SET 
    -- Publication status
    publish_status = 'PUBLIC',
    approval_status = 'approved',
    event_status = 'confirmed',
    approved_by = p_approver_id,
    approved_at = now(),
    
    -- Venue sync from activity
    location_name = v_activity.activity_name,
    location_address = v_activity.full_address,
    location_coordinates = v_activity.address_coordinates,
    activity_lat = (v_activity.address_coordinates->>'lat')::numeric,
    activity_lng = (v_activity.address_coordinates->>'lng')::numeric,
    
    -- Extract city from address for filtering
    location_city = CASE 
      WHEN v_activity.full_address LIKE '%,%'
      THEN TRIM(SPLIT_PART(v_activity.full_address, ',', -1))
      ELSE 'Città non specificata'
    END,
    
    updated_at = now()
  WHERE id = p_event_id;
  
  -- 9. ATOMIC TRANSACTION: Create notification for organizer
  INSERT INTO notifications (
    user_id,
    type,
    title,
    message,
    data
  ) VALUES (
    v_event.user_id,
    'hosting_approved',
    'Richiesta di hosting approvata! 🎉',
    format('La tua richiesta per "%s" è stata approvata da %s. L''evento è ora pubblicato e visibile a tutti!', 
           v_event.title, 
           COALESCE(v_activity.activity_name, 'attività')),
    jsonb_build_object(
      'event_id', p_event_id,
      'request_id', p_request_id,
      'activity_id', v_request.activity_id,
      'activity_name', v_activity.activity_name,
      'response_message', p_response_message
    )
  );
  
  -- 10. ATOMIC TRANSACTION: Create notification for activity (confirmation)
  INSERT INTO notifications (
    user_id,
    type,
    title,
    message,
    data
  ) VALUES (
    v_request.activity_id,
    'hosting_approved_confirmation',
    'Richiesta approvata con successo ✅',
    format('Hai approvato la richiesta per "%s". L''evento è ora pubblicato presso la tua attività.', v_event.title),
    jsonb_build_object(
      'event_id', p_event_id,
      'request_id', p_request_id,
      'organizer_id', v_event.user_id,
      'organizer_name', COALESCE(v_organizer.display_name, 'Organizzatore')
    )
  );
  
  -- 11. Success result with details
  v_result := jsonb_build_object(
    'success', true,
    'event_id', p_event_id,
    'request_id', p_request_id,
    'event_title', v_event.title,
    'activity_name', v_activity.activity_name,
    'message', 'Event approved and published successfully'
  );
  
  RETURN v_result;
  
EXCEPTION
  WHEN OTHERS THEN
    -- Rollback is automatic on exception
    RETURN jsonb_build_object(
      'success', false, 
      'error', SQLERRM,
      'error_code', SQLSTATE
    );
END;
$$;

-- Create atomic function for event rejection
CREATE OR REPLACE FUNCTION public.reject_event_hosting_request(
  p_request_id uuid,
  p_event_id uuid,
  p_approver_id uuid,
  p_response_message text DEFAULT 'Richiesta rifiutata'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_request RECORD;
  v_event RECORD;
  v_activity RECORD;
  v_result jsonb := '{"success": false}';
BEGIN
  -- Get and validate request
  SELECT * INTO v_request
  FROM event_activity_requests
  WHERE id = p_request_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Request not found or already processed');
  END IF;
  
  -- Get event details
  SELECT * INTO v_event
  FROM events
  WHERE id = p_event_id;
  
  -- Get activity details
  SELECT activity_name INTO v_activity
  FROM profiles
  WHERE user_id = v_request.activity_id AND user_type = 'activity';
  
  -- ATOMIC TRANSACTION: Update request status
  UPDATE event_activity_requests
  SET 
    status = 'rejected',
    response_message = p_response_message,
    responded_by = p_approver_id,
    responded_at = now()
  WHERE id = p_request_id;
  
  -- ATOMIC TRANSACTION: Update event status
  UPDATE events
  SET 
    approval_status = 'rejected',
    publish_status = 'REJECTED',
    rejected_at = now(),
    rejection_reason = p_response_message,
    updated_at = now()
  WHERE id = p_event_id;
  
  -- ATOMIC TRANSACTION: Create notification for organizer
  INSERT INTO notifications (
    user_id,
    type,
    title,
    message,
    data
  ) VALUES (
    v_event.user_id,
    'hosting_rejected',
    'Richiesta di hosting rifiutata',
    format('La tua richiesta per "%s" è stata rifiutata da %s. Motivo: %s', 
           v_event.title, 
           COALESCE(v_activity.activity_name, 'attività'),
           p_response_message),
    jsonb_build_object(
      'event_id', p_event_id,
      'request_id', p_request_id,
      'activity_id', v_request.activity_id,
      'response_message', p_response_message
    )
  );
  
  v_result := jsonb_build_object(
    'success', true,
    'event_id', p_event_id,
    'request_id', p_request_id,
    'message', 'Event rejected successfully'
  );
  
  RETURN v_result;
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false, 
      'error', SQLERRM
    );
END;
$$;