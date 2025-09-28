-- Update get_secure_public_events to include 'approved' status in participant count
CREATE OR REPLACE FUNCTION public.get_secure_public_events()
RETURNS TABLE(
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
  is_paid boolean, 
  ticket_price numeric, 
  cover_image_url text, 
  created_at timestamp with time zone, 
  updated_at timestamp with time zone, 
  event_status text, 
  approval_status text, 
  organizer_display_name text, 
  organizer_avatar_url text, 
  participant_count bigint, 
  enable_group_chat boolean,
  -- Nuovi campi per la state machine
  venue_mode text,
  publish_status text,
  price_type text,
  price_amount numeric,
  start_at timestamp with time zone,
  end_at timestamp with time zone,
  activity_name text,
  meeting_link text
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
    e.location_name,
    COALESCE(e.address, e.location_address) as location_address,
    e.location_city,
    CASE 
      WHEN e.venue_mode = 'activity' AND e.activity_lat IS NOT NULL AND e.activity_lng IS NOT NULL 
      THEN jsonb_build_object('lat', e.activity_lat, 'lng', e.activity_lng)
      WHEN e.venue_mode = 'manual' AND e.lat IS NOT NULL AND e.lng IS NOT NULL 
      THEN jsonb_build_object('lat', e.lat, 'lng', e.lng)
      ELSE e.location_coordinates
    END as location_coordinates,
    e.event_type,
    COALESCE(e.start_at, e.start_date) as start_date,
    COALESCE(e.end_at, e.end_date) as end_date,
    e.max_participants,
    COALESCE(e.price_type = 'paid', e.is_paid) as is_paid,
    COALESCE(e.price_amount, e.ticket_price) as ticket_price,
    e.cover_image_url,
    e.created_at,
    e.updated_at,
    e.event_status,
    e.approval_status,
    COALESCE(p.display_name, p.nickname, 'Organizer') as organizer_display_name,
    p.avatar_url as organizer_avatar_url,
    -- Fix participant count to include 'approved' status
    COALESCE(COUNT(CASE WHEN ep.status IN ('confirmed', 'confirmed_paid', 'approved') THEN ep.user_id END), 0) as participant_count,
    e.enable_group_chat,
    -- Nuovi campi per la state machine
    e.venue_mode::text,
    e.publish_status::text,
    e.price_type,
    e.price_amount,
    COALESCE(e.start_at, e.start_date) as start_at,
    COALESCE(e.end_at, e.end_date) as end_at,
    CASE 
      WHEN e.venue_mode = 'activity' THEN COALESCE(e.activity_name, e.location_name)
      ELSE NULL
    END as activity_name,
    e.meeting_link
  FROM public.events e
  LEFT JOIN public.event_participants ep ON e.id = ep.event_id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  WHERE e.publish_status = 'PUBLIC'::publish_status
  AND (e.event_status != 'cancelled' OR e.event_status IS NULL)
  AND COALESCE(e.start_at, e.start_date) > now()
  GROUP BY e.id, p.display_name, p.nickname, p.avatar_url
  ORDER BY COALESCE(e.start_at, e.start_date) ASC;
$$;