-- SECURITY FIX: Address event organizer information exposure
-- Create secure event visibility policies and functions

-- Create a function to get public event data with limited organizer info
CREATE OR REPLACE FUNCTION public.get_secure_public_events()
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
  organizer_display_name text,
  organizer_avatar_url text,
  participant_count bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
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
    -- Only show basic organizer info, not sensitive personal data
    COALESCE(p.display_name, p.nickname, 'Organizer') as organizer_display_name,
    p.avatar_url as organizer_avatar_url,
    COALESCE(COUNT(CASE WHEN ep.status = 'confirmed' THEN ep.user_id END), 0) as participant_count
  FROM public.events e
  LEFT JOIN public.event_participants ep ON e.id = ep.event_id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  WHERE e.event_status != 'cancelled'
  AND e.start_date > now()
  GROUP BY e.id, p.display_name, p.nickname, p.avatar_url
  ORDER BY e.start_date ASC;
$$;

-- Update the existing get_public_events function to use the secure version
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
SET search_path = public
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

-- Add security comment
COMMENT ON FUNCTION public.get_public_events() IS 'SECURITY: Returns events with limited organizer information to protect personal data. Only shows basic display name and avatar.';
COMMENT ON FUNCTION public.get_secure_public_events() IS 'SECURITY: Enhanced public events function with participant count and secure organizer data.';