-- Drop and recreate get_events_in_bounds function to fix column ambiguity
DROP FUNCTION IF EXISTS public.get_events_in_bounds(double precision,double precision,double precision,double precision,integer,integer,text,text,boolean);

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
AS $$
DECLARE
  cluster_distance float8;
BEGIN
  -- Determine clustering distance based on zoom level
  cluster_distance := CASE 
    WHEN zoom_level <= 8 THEN 0.1    -- ~11km
    WHEN zoom_level <= 10 THEN 0.05  -- ~5.5km  
    WHEN zoom_level <= 12 THEN 0.01  -- ~1.1km
    WHEN zoom_level <= 14 THEN 0.005 -- ~550m
    ELSE 0.001                       -- ~110m
  END;

  RETURN QUERY
  WITH clustered_events AS (
    SELECT 
      e.id,
      e.title,
      e.event_type::text as event_type,
      e.start_date,
      e.location_name,
      e.location_city,
      (e.location_coordinates->>'lat')::float8 as lat,
      (e.location_coordinates->>'lng')::float8 as lng,
      e.is_paid,
      e.ticket_price,
      e.max_participants,
      COALESCE(ep_count.participant_count, 0) as participant_count,
      e.cover_image_url,
      COALESCE(p.display_name, p.nickname, 'Organizer') as organizer_display_name,
      e.event_status,
      -- Clustering tramite coordinate arrotondate
      ROUND((e.location_coordinates->>'lat')::float8 / cluster_distance) * cluster_distance as cluster_lat,
      ROUND((e.location_coordinates->>'lng')::float8 / cluster_distance) * cluster_distance as cluster_lng
    FROM public.events e
    LEFT JOIN public.profiles p ON e.user_id = p.user_id
    LEFT JOIN (
      SELECT 
        event_id, 
        COUNT(*) as participant_count 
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
    LIMIT max_events
  ),
  cluster_groups AS (
    SELECT 
      cluster_lat,
      cluster_lng,
      COUNT(*) as cluster_count,
      -- Prendi l'evento più vicino nel tempo come rappresentativo
      (array_agg(clustered_events.* ORDER BY clustered_events.start_date ASC))[1] as representative_event
    FROM clustered_events
    GROUP BY cluster_lat, cluster_lng
  )
  SELECT 
    (representative_event).id,
    (representative_event).title,
    (representative_event).event_type,
    (representative_event).start_date,
    (representative_event).location_name,
    (representative_event).location_city,
    cluster_lat as lat,
    cluster_lng as lng,
    (representative_event).is_paid,
    (representative_event).ticket_price,
    (representative_event).max_participants,
    (representative_event).participant_count,
    (representative_event).cover_image_url,
    (representative_event).organizer_display_name,
    (representative_event).event_status,
    cluster_groups.cluster_count::int
  FROM cluster_groups;
END;
$$;