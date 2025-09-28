-- Update the approval function with better validation messages
CREATE OR REPLACE FUNCTION approve_event_hosting_request(
  p_request_id UUID,
  p_event_id UUID,
  p_approver_id UUID,
  p_response_message TEXT DEFAULT 'Richiesta approvata'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  activity_profile RECORD;
  event_record RECORD;
  request_record RECORD;
  missing_fields TEXT[];
  notification_data jsonb;
BEGIN
  -- Validate request exists and is pending
  SELECT * INTO request_record
  FROM event_activity_requests
  WHERE id = p_request_id AND activity_id = p_approver_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Request not found or already processed');
  END IF;

  -- Get activity profile with all address fields
  SELECT 
    activity_name,
    full_address,
    address_street,
    address_number, 
    address_city,
    address_coordinates
  INTO activity_profile
  FROM profiles 
  WHERE user_id = p_approver_id AND user_type = 'activity';

  -- Check what address fields are missing
  missing_fields := ARRAY[]::TEXT[];
  
  IF activity_profile.address_street IS NULL OR activity_profile.address_street = '' THEN
    missing_fields := array_append(missing_fields, 'indirizzo (via)');
  END IF;
  
  IF activity_profile.address_city IS NULL OR activity_profile.address_city = '' THEN
    missing_fields := array_append(missing_fields, 'città');
  END IF;
  
  IF activity_profile.address_coordinates IS NULL THEN
    missing_fields := array_append(missing_fields, 'coordinate GPS');
  END IF;

  -- Return helpful error if fields are missing
  IF array_length(missing_fields, 1) > 0 THEN
    RETURN jsonb_build_object(
      'success', false, 
      'error', 'Per approvare eventi devi completare il tuo profilo. Campi mancanti: ' || array_to_string(missing_fields, ', '),
      'missing_fields', missing_fields,
      'action_needed', 'complete_profile'
    );
  END IF;

  -- Get event details
  SELECT * INTO event_record FROM events WHERE id = p_event_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Event not found');
  END IF;

  -- Perform atomic transaction
  BEGIN
    -- Update request status
    UPDATE event_activity_requests 
    SET 
      status = 'approved',
      responded_by = p_approver_id,
      responded_at = now(),
      response_message = p_response_message
    WHERE id = p_request_id;

    -- Update event with venue details and publish
    UPDATE events 
    SET 
      publish_status = 'PUBLIC',
      event_status = 'confirmed',
      approved_by = p_approver_id,
      approved_at = now(),
      -- Sync venue information from activity profile
      activity_address = activity_profile.full_address,
      activity_lat = (activity_profile.address_coordinates->>'lat')::numeric,
      activity_lng = (activity_profile.address_coordinates->>'lng')::numeric,
      -- Keep original location but update with venue details
      location_name = COALESCE(activity_profile.activity_name, event_record.location_name),
      location_address = COALESCE(activity_profile.full_address, event_record.location_address),
      location_city = COALESCE(activity_profile.address_city, event_record.location_city),
      -- Update coordinates for map display
      lat = (activity_profile.address_coordinates->>'lat')::numeric,
      lng = (activity_profile.address_coordinates->>'lng')::numeric,
      updated_at = now()
    WHERE id = p_event_id;

    -- Create notification for event organizer
    notification_data := jsonb_build_object(
      'event_id', p_event_id,
      'request_id', p_request_id,
      'activity_name', activity_profile.activity_name,
      'event_title', event_record.title
    );
    
    INSERT INTO notifications (user_id, type, title, message, data)
    VALUES (
      event_record.user_id,
      'event_hosting_approved',
      'Richiesta approvata!',
      format('🎉 La tua richiesta per ospitare "%s" presso %s è stata approvata!', 
             event_record.title, 
             activity_profile.activity_name),
      notification_data
    );

  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', 'Transaction failed: ' || SQLERRM);
  END;

  RETURN jsonb_build_object(
    'success', true, 
    'message', 'Evento approvato e pubblicato con successo',
    'event_title', event_record.title
  );
END;
$$;