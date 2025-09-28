-- Create server-side pagination function for events
CREATE OR REPLACE FUNCTION public.get_paginated_public_events(
  page_offset integer DEFAULT 0,
  page_limit integer DEFAULT 20,
  event_type_filter text DEFAULT NULL,
  location_city_filter text DEFAULT NULL,
  is_paid_filter boolean DEFAULT NULL,
  date_from_filter timestamp with time zone DEFAULT NULL,
  date_to_filter timestamp with time zone DEFAULT NULL,
  min_participants_filter integer DEFAULT NULL,
  max_participants_filter integer DEFAULT NULL
)
RETURNS TABLE(
  -- Event fields
  id uuid,
  user_id uuid,
  title text,
  description text,
  location_name text,
  location_address text,
  location_city text,
  location_coordinates jsonb,
  event_type event_type,
  start_date timestamp with time zone,
  end_date timestamp with time zone,
  max_participants integer,
  min_participants integer,
  is_paid boolean,
  ticket_price numeric,
  payment_method text,
  payment_instructions text,
  cover_image_url text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  event_status text,
  approval_status text,
  cancellation_reason text,
  cancelled_at timestamp with time zone,
  enable_group_chat boolean,
  group_chat_enabled_at timestamp with time zone,
  -- State machine fields
  venue_mode venue_mode,
  publish_status publish_status,
  price_type text,
  price_amount numeric,
  start_at timestamp with time zone,
  end_at timestamp with time zone,
  activity_name text,
  meeting_link text,
  -- Organizer fields
  organizer_display_name text,
  organizer_avatar_url text,
  -- Aggregate fields
  participant_count bigint,
  -- Pagination metadata
  total_count bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH filtered_events AS (
    SELECT 
      e.*,
      COALESCE(p.display_name, p.nickname, 'Organizer') as organizer_display_name,
      p.avatar_url as organizer_avatar_url,
      COUNT(CASE WHEN ep.status IN ('confirmed', 'confirmed_paid') THEN ep.user_id END) as participant_count,
      COUNT(*) OVER() as total_count
    FROM public.events e
    LEFT JOIN public.profiles p ON e.user_id = p.user_id
    LEFT JOIN public.event_participants ep ON e.id = ep.event_id
    WHERE 
      -- Only public events
      e.publish_status = 'PUBLIC'
      -- Not cancelled
      AND e.event_status != 'cancelled'
      -- Future events only
      AND e.start_date > now()
      -- Apply filters
      AND (event_type_filter IS NULL OR e.event_type::text = event_type_filter)
      AND (location_city_filter IS NULL OR e.location_city ILIKE '%' || location_city_filter || '%')
      AND (is_paid_filter IS NULL OR e.is_paid = is_paid_filter)
      AND (date_from_filter IS NULL OR e.start_date >= date_from_filter)
      AND (date_to_filter IS NULL OR e.start_date <= date_to_filter)
      AND (min_participants_filter IS NULL OR e.max_participants IS NULL OR e.max_participants >= min_participants_filter)
      AND (max_participants_filter IS NULL OR e.max_participants IS NULL OR e.max_participants <= max_participants_filter)
    GROUP BY e.id, p.display_name, p.nickname, p.avatar_url
    ORDER BY e.start_date ASC
    LIMIT page_limit
    OFFSET page_offset
  )
  SELECT 
    fe.id,
    fe.user_id,
    fe.title,
    fe.description,
    fe.location_name,
    fe.location_address,
    fe.location_city,
    fe.location_coordinates,
    fe.event_type,
    fe.start_date,
    fe.end_date,
    fe.max_participants,
    fe.min_participants,
    fe.is_paid,
    fe.ticket_price,
    fe.payment_method,
    fe.payment_instructions,
    fe.cover_image_url,
    fe.created_at,
    fe.updated_at,
    fe.event_status,
    fe.approval_status,
    fe.cancellation_reason,
    fe.cancelled_at,
    fe.enable_group_chat,
    fe.group_chat_enabled_at,
    fe.venue_mode,
    fe.publish_status,
    fe.price_type,
    fe.price_amount,
    fe.start_at,
    fe.end_at,
    fe.activity_name,
    fe.meeting_link,
    fe.organizer_display_name,
    fe.organizer_avatar_url,
    fe.participant_count,
    fe.total_count
  FROM filtered_events fe;
$function$;

-- Create count function for total events (for pagination metadata)
CREATE OR REPLACE FUNCTION public.count_public_events(
  event_type_filter text DEFAULT NULL,
  location_city_filter text DEFAULT NULL,
  is_paid_filter boolean DEFAULT NULL,
  date_from_filter timestamp with time zone DEFAULT NULL,
  date_to_filter timestamp with time zone DEFAULT NULL,
  min_participants_filter integer DEFAULT NULL,
  max_participants_filter integer DEFAULT NULL
)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COUNT(*)::integer
  FROM public.events e
  WHERE 
    -- Only public events
    e.publish_status = 'PUBLIC'
    -- Not cancelled
    AND e.event_status != 'cancelled'
    -- Future events only
    AND e.start_date > now()
    -- Apply filters
    AND (event_type_filter IS NULL OR e.event_type::text = event_type_filter)
    AND (location_city_filter IS NULL OR e.location_city ILIKE '%' || location_city_filter || '%')
    AND (is_paid_filter IS NULL OR e.is_paid = is_paid_filter)
    AND (date_from_filter IS NULL OR e.start_date >= date_from_filter)
    AND (date_to_filter IS NULL OR e.start_date <= date_to_filter)
    AND (min_participants_filter IS NULL OR e.max_participants IS NULL OR e.max_participants >= min_participants_filter)
    AND (max_participants_filter IS NULL OR e.max_participants IS NULL OR e.max_participants <= max_participants_filter);
$function$;