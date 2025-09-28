-- Create function to get paginated created events for a user
CREATE OR REPLACE FUNCTION public.get_paginated_created_events(
  user_id_param uuid,
  page_offset integer DEFAULT 0,
  page_limit integer DEFAULT 20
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
  event_type event_type,
  event_status text,
  publish_status publish_status,
  cover_image_url text,
  is_paid boolean,
  ticket_price numeric,
  max_participants integer,
  min_participants integer,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  cancelled_at timestamp with time zone,
  cancellation_reason text,
  approved_at timestamp with time zone,
  rejected_at timestamp with time zone,
  rejection_reason text,
  confirmed_count bigint,
  pending_count bigint,
  waitlist_count bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH event_stats AS (
    SELECT 
      e.id,
      COUNT(CASE WHEN ep.status IN ('confirmed', 'confirmed_paid', 'approved') THEN 1 END) as confirmed_count,
      COUNT(CASE WHEN ep.status = 'pending_confirm' THEN 1 END) as pending_count,
      COUNT(CASE WHEN ep.status = 'waitlist' THEN 1 END) as waitlist_count
    FROM public.events e
    LEFT JOIN public.event_participants ep ON e.id = ep.event_id
    WHERE e.user_id = user_id_param
    GROUP BY e.id
  )
  SELECT 
    e.id,
    e.user_id,
    e.title,
    e.description,
    e.start_date,
    e.end_date,
    e.location_name,
    e.location_address,
    e.event_type,
    e.event_status,
    e.publish_status,
    e.cover_image_url,
    e.is_paid,
    e.ticket_price,
    e.max_participants,
    e.min_participants,
    e.created_at,
    e.updated_at,
    e.cancelled_at,
    e.cancellation_reason,
    e.approved_at,
    e.rejected_at,
    e.rejection_reason,
    COALESCE(es.confirmed_count, 0) as confirmed_count,
    COALESCE(es.pending_count, 0) as pending_count,
    COALESCE(es.waitlist_count, 0) as waitlist_count
  FROM public.events e
  LEFT JOIN event_stats es ON e.id = es.id
  WHERE e.user_id = user_id_param
  ORDER BY e.created_at DESC
  LIMIT page_limit OFFSET page_offset;
$$;

-- Create function to count created events for a user
CREATE OR REPLACE FUNCTION public.count_created_events(
  user_id_param uuid
)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT COUNT(*)::integer
  FROM public.events e
  WHERE e.user_id = user_id_param;
$$;

-- Create function to get paginated participating events for a user
CREATE OR REPLACE FUNCTION public.get_paginated_participating_events(
  user_id_param uuid,
  page_offset integer DEFAULT 0,
  page_limit integer DEFAULT 20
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
  event_type event_type,
  event_status text,
  publish_status publish_status,
  cover_image_url text,
  is_paid boolean,
  ticket_price numeric,
  max_participants integer,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  cancelled_at timestamp with time zone,
  cancellation_reason text,
  participation_status text,
  payment_status text,
  joined_at timestamp with time zone,
  organizer_display_name text,
  organizer_avatar_url text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT 
    e.id,
    e.user_id,
    e.title,
    e.description,
    e.start_date,
    e.end_date,
    e.location_name,
    e.location_address,
    e.event_type,
    e.event_status,
    e.publish_status,
    e.cover_image_url,
    e.is_paid,
    e.ticket_price,
    e.max_participants,
    e.created_at,
    e.updated_at,
    e.cancelled_at,
    e.cancellation_reason,
    ep.status as participation_status,
    ep.payment_status,
    ep.joined_at,
    COALESCE(p.display_name, p.nickname, 'Organizzatore') as organizer_display_name,
    p.avatar_url as organizer_avatar_url
  FROM public.event_participants ep
  JOIN public.events e ON ep.event_id = e.id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  WHERE ep.user_id = user_id_param
  ORDER BY ep.joined_at DESC
  LIMIT page_limit OFFSET page_offset;
$$;

-- Create function to count participating events for a user
CREATE OR REPLACE FUNCTION public.count_participating_events(
  user_id_param uuid
)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT COUNT(*)::integer
  FROM public.event_participants ep
  WHERE ep.user_id = user_id_param;
$$;

-- Create function to get paginated hosting requests for an activity
CREATE OR REPLACE FUNCTION public.get_paginated_hosting_requests(
  activity_id_param uuid,
  page_offset integer DEFAULT 0,
  page_limit integer DEFAULT 20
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
  event_type event_type,
  event_status text,
  publish_status publish_status,
  cover_image_url text,
  is_paid boolean,
  ticket_price numeric,
  max_participants integer,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  cancelled_at timestamp with time zone,
  cancellation_reason text,
  hosting_request_status text,
  request_message text,
  response_message text,
  request_created_at timestamp with time zone,
  organizer_display_name text,
  organizer_avatar_url text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT 
    e.id,
    e.user_id,
    e.title,
    e.description,
    e.start_date,
    e.end_date,
    e.location_name,
    e.location_address,
    e.event_type,
    e.event_status,
    e.publish_status,
    e.cover_image_url,
    e.is_paid,
    e.ticket_price,
    e.max_participants,
    e.created_at,
    e.updated_at,
    e.cancelled_at,
    e.cancellation_reason,
    ear.status as hosting_request_status,
    ear.request_message,
    ear.response_message,
    ear.created_at as request_created_at,
    COALESCE(p.display_name, p.nickname, 'Organizzatore') as organizer_display_name,
    p.avatar_url as organizer_avatar_url
  FROM public.event_activity_requests ear
  JOIN public.events e ON ear.event_id = e.id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  WHERE ear.activity_id = activity_id_param
  ORDER BY ear.created_at DESC
  LIMIT page_limit OFFSET page_offset;
$$;

-- Create function to count hosting requests for an activity
CREATE OR REPLACE FUNCTION public.count_hosting_requests(
  activity_id_param uuid
)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT COUNT(*)::integer
  FROM public.event_activity_requests ear
  WHERE ear.activity_id = activity_id_param;
$$;