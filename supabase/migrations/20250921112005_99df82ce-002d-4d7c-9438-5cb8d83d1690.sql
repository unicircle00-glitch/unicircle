-- Ottimizzazioni database per mappa eventi ad alte performance

-- 1. Indici ottimizzati per query geografiche e filtri
CREATE INDEX IF NOT EXISTS idx_events_geo_active 
ON public.events USING gist(
  (location_coordinates->'lat')::float8,
  (location_coordinates->'lng')::float8
) 
WHERE event_status IN ('confirmed', 'pending') 
AND start_date > now() 
AND publish_status = 'PUBLIC';

-- Indice composito per filtri comuni
CREATE INDEX IF NOT EXISTS idx_events_filters_performance 
ON public.events (start_date, event_status, publish_status, location_city, event_type, is_paid)
WHERE start_date > now() AND publish_status = 'PUBLIC';

-- Indice per coordinate geografiche per clustering
CREATE INDEX IF NOT EXISTS idx_events_coordinates 
ON public.events ((location_coordinates->'lat')::float8, (location_coordinates->'lng')::float8)
WHERE location_coordinates IS NOT NULL 
AND event_status IN ('confirmed', 'pending') 
AND start_date > now();

-- 2. Funzione per eventi in bounds geografici con clustering intelligente
CREATE OR REPLACE FUNCTION public.get_events_in_bounds(
  north_lat float8,
  south_lat float8,
  east_lng float8,
  west_lng float8,
  zoom_level int DEFAULT 10,
  max_events int DEFAULT 1000,
  event_type_filter text DEFAULT NULL,
  city_filter text DEFAULT NULL,
  is_paid_filter boolean DEFAULT NULL
)
RETURNS TABLE(
  id uuid,
  title text,
  event_type event_type,
  start_date timestamp with time zone,
  location_name text,
  location_city text,
  lat float8,
  lng float8,
  is_paid boolean,
  ticket_price numeric,
  max_participants integer,
  participant_count bigint,
  cover_image_url text,
  organizer_display_name text,
  event_status text,
  cluster_count int
) 
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  use_clustering boolean := zoom_level < 12;
  cluster_distance float8 := CASE 
    WHEN zoom_level < 8 THEN 0.1
    WHEN zoom_level < 10 THEN 0.05  
    WHEN zoom_level < 12 THEN 0.02
    ELSE 0.001
  END;
BEGIN
  IF use_clustering THEN
    -- Modalità clustering per zoom bassi
    RETURN QUERY
    WITH clustered_events AS (
      SELECT 
        e.id,
        e.title,
        e.event_type,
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
        (array_agg(clustered_events.* ORDER BY start_date ASC))[1] as representative_event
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
  ELSE
    -- Modalità dettagliata per zoom alti
    RETURN QUERY
    SELECT 
      e.id,
      e.title,
      e.event_type,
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
      1 as cluster_count -- Non clustering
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
    LIMIT max_events;
  END IF;
END;
$$;

-- 3. Funzione per conteggio rapido eventi in area
CREATE OR REPLACE FUNCTION public.count_events_in_bounds(
  north_lat float8,
  south_lat float8,
  east_lng float8,
  west_lng float8,
  event_type_filter text DEFAULT NULL,
  city_filter text DEFAULT NULL,
  is_paid_filter boolean DEFAULT NULL
)
RETURNS int
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT COUNT(*)::int
  FROM public.events e
  WHERE e.location_coordinates IS NOT NULL
    AND (e.location_coordinates->>'lat')::float8 BETWEEN south_lat AND north_lat
    AND (e.location_coordinates->>'lng')::float8 BETWEEN west_lng AND east_lng
    AND e.event_status IN ('confirmed', 'pending')
    AND e.start_date > now()
    AND e.publish_status = 'PUBLIC'
    AND (event_type_filter IS NULL OR e.event_type::text = event_type_filter)
    AND (city_filter IS NULL OR e.location_city ILIKE '%' || city_filter || '%')
    AND (is_paid_filter IS NULL OR e.is_paid = is_paid_filter);
$$;

-- 4. Vista materializzata per statistiche eventi (opzionale, per dashboard)
CREATE MATERIALIZED VIEW IF NOT EXISTS public.events_stats_by_city AS
SELECT 
  location_city,
  COUNT(*) as total_events,
  COUNT(*) FILTER (WHERE is_paid = true) as paid_events,
  COUNT(*) FILTER (WHERE is_paid = false) as free_events,
  AVG((location_coordinates->>'lat')::float8) as avg_lat,
  AVG((location_coordinates->>'lng')::float8) as avg_lng
FROM public.events 
WHERE location_city IS NOT NULL 
  AND event_status IN ('confirmed', 'pending')
  AND start_date > now()
  AND publish_status = 'PUBLIC'
GROUP BY location_city;

-- Indice per la vista materializzata
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_stats_city 
ON public.events_stats_by_city (location_city);

-- 5. Trigger per aggiornare le statistiche
CREATE OR REPLACE FUNCTION refresh_events_stats()
RETURNS trigger AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY public.events_stats_by_city;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger per aggiornamento automatico (eseguito ogni ora via cron job)
-- In produzione potresti voler usare pg_cron
-- CREATE TRIGGER refresh_events_stats_trigger
--   AFTER INSERT OR UPDATE OR DELETE ON public.events
--   FOR EACH STATEMENT EXECUTE FUNCTION refresh_events_stats();