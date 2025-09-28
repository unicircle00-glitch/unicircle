-- Drop existing function first
DROP FUNCTION IF EXISTS public.get_secure_public_events();

-- Create function to get secure public events (including approved hosted events)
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
  event_type text,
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
  organizer_display_name text,
  organizer_avatar_url text,
  participant_count bigint,
  -- New state machine fields
  venue_mode text,
  publish_status text,
  price_type text,
  price_amount numeric,
  start_at timestamp with time zone,
  end_at timestamp with time zone,
  activity_name text,
  meeting_link text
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
    e.location_name,
    e.location_address,
    e.location_city,
    e.location_coordinates,
    e.event_type::text,
    e.start_date,
    e.end_date,
    e.max_participants,
    e.min_participants,
    e.is_paid,
    e.ticket_price,
    e.payment_method,
    e.payment_instructions,
    e.cover_image_url,
    e.created_at,
    e.updated_at,
    e.event_status,
    e.approval_status,
    e.cancellation_reason,
    e.cancelled_at,
    e.enable_group_chat,
    e.group_chat_enabled_at,
    COALESCE(p.display_name, p.nickname, 'Organizer') as organizer_display_name,
    p.avatar_url as organizer_avatar_url,
    COALESCE(COUNT(CASE WHEN ep.status IN ('confirmed', 'confirmed_paid') THEN ep.user_id END), 0) as participant_count,
    -- Map new state machine fields
    COALESCE(e.venue_mode::text, 'manual') as venue_mode,
    COALESCE(e.publish_status::text, 'PUBLIC') as publish_status,
    COALESCE(e.price_type, 'free') as price_type,
    e.price_amount,
    COALESCE(e.start_at, e.start_date) as start_at,
    COALESCE(e.end_at, e.end_date) as end_at,
    e.activity_name,
    e.meeting_link
  FROM public.events e
  LEFT JOIN public.event_participants ep ON e.id = ep.event_id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  WHERE 
    -- Show events that are either:
    -- 1. PUBLIC status (approved events)
    -- 2. Confirmed events that haven't been cancelled
    (e.publish_status = 'PUBLIC' OR 
     (e.event_status IN ('confirmed', 'pending') AND e.approval_status = 'approved'))
    AND e.event_status != 'cancelled'
    AND (e.start_date > now() OR e.start_at > now()) -- Future events only
  GROUP BY e.id, p.display_name, p.nickname, p.avatar_url
  ORDER BY COALESCE(e.start_at, e.start_date) ASC;
END;
$$;