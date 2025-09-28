-- First drop the existing function
DROP FUNCTION IF EXISTS get_paginated_hosting_requests(uuid, integer, integer);

-- Recreate with request_id included
CREATE OR REPLACE FUNCTION get_paginated_hosting_requests(
  activity_id_param UUID,
  page_offset INTEGER,
  page_limit INTEGER
)
RETURNS TABLE (
  -- Event fields
  id UUID,
  title TEXT,
  description TEXT,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  location_name TEXT,
  location_address TEXT,
  location_city TEXT,
  max_participants INTEGER,
  is_paid BOOLEAN,
  ticket_price NUMERIC,
  cover_image_url TEXT,
  event_type event_type,
  event_status TEXT,
  approval_status TEXT,
  user_id UUID,
  created_at TIMESTAMPTZ,
  
  -- Activity info
  activity_id UUID,
  activity_name TEXT,
  
  -- Request fields
  request_id UUID,  -- Add this field!
  hosting_request_status TEXT,
  request_message TEXT,
  response_message TEXT,
  request_created_at TIMESTAMPTZ,
  requested_by UUID,
  requester_name TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    -- Event fields
    e.id,
    e.title,
    e.description,
    e.start_date,
    e.end_date,
    e.location_name,
    e.location_address,
    e.location_city,
    e.max_participants,
    e.is_paid,
    e.ticket_price,
    e.cover_image_url,
    e.event_type,
    e.event_status,
    e.approval_status,
    e.user_id,
    e.created_at,
    
    -- Activity info  
    e.activity_id,
    ap.activity_name,
    
    -- Request fields
    ear.id as request_id,  -- Include the actual request ID
    ear.status as hosting_request_status,
    ear.request_message,
    ear.response_message,
    ear.created_at as request_created_at,
    ear.requested_by,
    rp.full_name as requester_name
  FROM events e
  INNER JOIN event_activity_requests ear ON e.id = ear.event_id
  LEFT JOIN profiles ap ON e.activity_id = ap.user_id
  LEFT JOIN profiles rp ON ear.requested_by = rp.user_id
  WHERE e.activity_id = activity_id_param
  ORDER BY ear.created_at DESC
  LIMIT page_limit
  OFFSET page_offset;
END;
$$;