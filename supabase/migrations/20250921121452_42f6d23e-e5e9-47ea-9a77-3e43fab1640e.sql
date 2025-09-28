-- Fix the get_events_in_bounds function with correct return type
DROP FUNCTION IF EXISTS public.get_events_in_bounds(float8, float8, float8, float8, int, int, text, text, boolean);

CREATE OR REPLACE FUNCTION public.get_events_in_bounds(
  north_lat float8,
  south_lat float8,
  east_lng float8,
  west_lng float8,
  zoom_level int,
  max_events int,
  event_type_filter text DEFAULT NULL,
  city_filter text DEFAULT NULL,
  is_paid_filter boolean DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  title text,
  event_type text,
  start_date timestamptz,
  location_name text,
  location_city text,
  lat float8,
  lng float8,
  is_paid boolean,
  ticket_price numeric,
  max_participants int,
  participant_count bigint,
  cover_image_url text,
  organizer_display_name text,
  event_status text,
  cluster_count int
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    e.id,
    e.title,
    e.event_type::text,
    e.start_date,
    e.location_name,
    e.location_city,
    (e.location_coordinates->>'lat')::float8 as lat,
    (e.location_coordinates->>'lng')::float8 as lng,
    e.is_paid,
    e.ticket_price,
    e.max_participants,
    COALESCE(ep_count.participant_count, 0::bigint) as participant_count,
    e.cover_image_url,
    COALESCE(p.display_name, p.nickname, 'Organizer') as organizer_display_name,
    e.event_status,
    1 as cluster_count
  FROM public.events e
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  LEFT JOIN (
    SELECT 
      event_id, 
      COUNT(*)::bigint as participant_count 
    FROM public.event_participants 
    WHERE status IN ('confirmed', 'confirmed_paid') 
    GROUP BY event_id
  ) ep_count ON e.id = ep_count.event_id
  WHERE e.location_coordinates IS NOT NULL
    AND (e.location_coordinates->>'lat')::float8 BETWEEN south_lat AND north_lat
    AND (e.location_coordinates->>'lng')::float8 BETWEEN west_lng AND east_lng
    AND e.event_status IN ('confirmed', 'pending')
    AND e.start_date > now()
    AND e.publish_status = 'PUBLIC'
    AND (event_type_filter IS NULL OR e.event_type::text = event_type_filter)
    AND (city_filter IS NULL OR e.location_city ILIKE '%' || city_filter || '%')
    AND (is_paid_filter IS NULL OR e.is_paid = is_paid_filter)
  ORDER BY e.start_date ASC
  LIMIT max_events;
END;
$$;