-- Update the public events function to include all required fields for the map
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
  min_participants integer,
  is_paid boolean,
  ticket_price numeric,
  payment_method text,
  payment_instructions text,
  cover_image_url text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  event_status text,
  cancellation_reason text,
  cancelled_at timestamp with time zone,
  enable_group_chat boolean,
  group_chat_enabled_at timestamp with time zone,
  organizer_display_name text,
  organizer_avatar_url text,
  participant_count bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT 
    e.id,
    e.user_id,
    e.title,
    e.description,
    e.location_name,
    e.location_address,
    -- Use the location_city column if available, otherwise extract from address
    COALESCE(
      e.location_city,
      CASE 
        WHEN e.location_address LIKE '%,%' 
        THEN TRIM(SPLIT_PART(e.location_address, ',', -1))
        ELSE 'Location available'
      END
    ) as location_city,
    e.location_coordinates,
    e.event_type,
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
    e.cancellation_reason,
    e.cancelled_at,
    e.enable_group_chat,
    e.group_chat_enabled_at,
    -- Only show basic organizer info, not sensitive personal data
    COALESCE(p.display_name, p.nickname, 'Organizer') as organizer_display_name,
    p.avatar_url as organizer_avatar_url,
    COALESCE(COUNT(CASE WHEN ep.status = 'confirmed' THEN ep.user_id END), 0) as participant_count
  FROM public.events e
  LEFT JOIN public.event_participants ep ON e.id = ep.event_id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  WHERE (e.event_status != 'cancelled' OR e.event_status IS NULL)
  AND e.start_date > now()
  GROUP BY 
    e.id, e.user_id, e.title, e.description, e.location_name, e.location_address, e.location_city,
    e.location_coordinates, e.event_type, e.start_date, e.end_date, e.max_participants, 
    e.min_participants, e.is_paid, e.ticket_price, e.payment_method, e.payment_instructions,
    e.cover_image_url, e.created_at, e.updated_at, e.event_status, e.cancellation_reason,
    e.cancelled_at, e.enable_group_chat, e.group_chat_enabled_at, 
    p.display_name, p.nickname, p.avatar_url
  ORDER BY e.start_date ASC;
$function$;