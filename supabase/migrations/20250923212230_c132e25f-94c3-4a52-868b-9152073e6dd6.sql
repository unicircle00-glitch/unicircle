-- Drop existing functions first
DROP FUNCTION IF EXISTS public.get_paginated_hosting_requests(uuid,integer,integer);
DROP FUNCTION IF EXISTS public.count_hosting_requests(uuid);

-- Create function to get paginated hosting requests for activities
CREATE OR REPLACE FUNCTION public.get_paginated_hosting_requests(
  activity_id_param uuid,
  page_offset integer DEFAULT 0,
  page_limit integer DEFAULT 10
)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  title text,
  description text,
  start_date timestamp with time zone,
  end_date timestamp with time zone,
  location_name text,
  location_address text,
  location_city text,
  event_type text,
  max_participants integer,
  is_paid boolean,
  ticket_price numeric,
  cover_image_url text,
  event_status text,
  approval_status text,
  activity_id uuid,
  activity_name text,
  created_at timestamp with time zone,
  request_created_at timestamp with time zone,
  hosting_request_status text,
  request_message text,
  response_message text,
  requested_by uuid,
  requester_name text
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    e.id,
    e.user_id,
    e.title,
    e.description,
    e.start_date,
    e.end_date,
    e.location_name,
    e.location_address,
    e.location_city,
    e.event_type::text,
    e.max_participants,
    e.is_paid,
    e.ticket_price,
    e.cover_image_url,
    e.event_status,
    e.approval_status,
    e.activity_id,
    e.activity_name,
    e.created_at,
    ear.created_at as request_created_at,
    ear.status as hosting_request_status,
    ear.request_message,
    ear.response_message,
    ear.requested_by,
    COALESCE(p.display_name, p.nickname, 'Organizzatore') as requester_name
  FROM public.events e
  LEFT JOIN public.event_activity_requests ear ON e.id = ear.event_id
  LEFT JOIN public.profiles p ON ear.requested_by = p.user_id
  WHERE e.activity_id = activity_id_param
  ORDER BY ear.created_at DESC, e.created_at DESC
  LIMIT page_limit
  OFFSET page_offset;
END;
$$;

-- Create function to count hosting requests for activities
CREATE OR REPLACE FUNCTION public.count_hosting_requests(
  activity_id_param uuid
)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT COUNT(*)::integer
  FROM public.events e
  LEFT JOIN public.event_activity_requests ear ON e.id = ear.event_id
  WHERE e.activity_id = activity_id_param;
$$;