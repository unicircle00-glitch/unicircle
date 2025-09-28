-- Add payment-related fields to events table
ALTER TABLE public.events 
ADD COLUMN is_paid BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN ticket_price NUMERIC(10,2),
ADD COLUMN payment_method TEXT,
ADD COLUMN payment_instructions TEXT;

-- Drop and recreate the get_events_with_participants function with payment fields
DROP FUNCTION IF EXISTS public.get_events_with_participants();

CREATE OR REPLACE FUNCTION public.get_events_with_participants()
RETURNS TABLE (
  id uuid,
  user_id uuid,
  title text,
  description text,
  start_date timestamptz,  
  end_date timestamptz,
  location_name text,
  location_address text,
  event_type event_type,
  cover_image_url text,
  max_participants integer,
  is_paid boolean,
  ticket_price numeric,
  payment_method text,
  payment_instructions text,
  created_at timestamptz,
  updated_at timestamptz,
  participant_count bigint,
  creator_name text,
  creator_avatar text
)
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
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
    e.cover_image_url,
    e.max_participants,
    e.is_paid,
    e.ticket_price,
    e.payment_method,
    e.payment_instructions,
    e.created_at,
    e.updated_at,
    COALESCE(COUNT(ep.user_id), 0) as participant_count,
    p.display_name as creator_name,
    p.avatar_url as creator_avatar
  FROM public.events e
  LEFT JOIN public.event_participants ep ON e.id = ep.event_id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  GROUP BY e.id, p.display_name, p.avatar_url
  ORDER BY e.start_date ASC;
$$;

-- Grant access to the updated function
GRANT EXECUTE ON FUNCTION public.get_events_with_participants() TO anon, authenticated;