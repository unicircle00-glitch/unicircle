-- Update get_events_with_participants function to exclude cancelled events
CREATE OR REPLACE FUNCTION public.get_events_with_participants(exclude_organizer_events boolean DEFAULT false)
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
  cover_image_url text, 
  max_participants integer, 
  is_paid boolean, 
  ticket_price numeric, 
  payment_method text, 
  payment_instructions text, 
  created_at timestamp with time zone, 
  updated_at timestamp with time zone, 
  participant_count bigint, 
  creator_name text, 
  creator_avatar text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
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
    e.cover_image_url,
    e.max_participants,
    e.is_paid,
    e.ticket_price,
    e.payment_method,
    e.payment_instructions,
    e.created_at,
    e.updated_at,
    COALESCE(COUNT(CASE WHEN ep.status = 'confirmed' THEN ep.user_id END), 0) as participant_count,
    COALESCE(p.display_name, p.nickname, 'Utente') as creator_name,
    p.avatar_url as creator_avatar
  FROM public.events e
  LEFT JOIN public.event_participants ep ON e.id = ep.event_id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  WHERE 
    -- Exclude cancelled events (from deleted accounts or manually cancelled)
    e.event_status != 'cancelled'
    -- If exclude_organizer_events is true and user is authenticated, exclude their own events
    AND (NOT exclude_organizer_events OR auth.uid() IS NULL OR e.user_id != auth.uid())
  GROUP BY e.id, p.display_name, p.nickname, p.avatar_url
  ORDER BY e.start_date ASC;
$$;

-- Update get_public_events function to exclude cancelled events
CREATE OR REPLACE FUNCTION public.get_public_events()
RETURNS TABLE(
  id uuid,
  title text,
  description text,
  location_name text,
  location_city text,
  event_type event_type,
  start_date timestamp with time zone,
  end_date timestamp with time zone,
  max_participants integer,
  is_paid boolean,
  ticket_price numeric,
  cover_image_url text,
  created_at timestamp with time zone,
  event_status text,
  organizer_display_name text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT 
    e.id,
    e.title,
    e.description,
    e.location_name,
    -- Extract only city from full address for privacy
    CASE 
      WHEN e.location_address LIKE '%,%' 
      THEN TRIM(SPLIT_PART(e.location_address, ',', -1))
      ELSE 'Location available'
    END as location_city,
    e.event_type,
    e.start_date,
    e.end_date,
    e.max_participants,
    e.is_paid,
    e.ticket_price,
    e.cover_image_url,
    e.created_at,
    e.event_status,
    COALESCE(p.display_name, p.nickname, 'Organizer') as organizer_display_name
  FROM public.events e
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  WHERE e.event_status != 'cancelled'
  AND e.start_date > now()
  ORDER BY e.start_date ASC;
$$;