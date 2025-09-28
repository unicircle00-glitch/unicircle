-- Drop and recreate get_secure_public_events to only show approved events
DROP FUNCTION IF EXISTS public.get_secure_public_events();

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
   enable_group_chat boolean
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
    e.location_city,
    e.location_coordinates,
    e.event_type,
    e.start_date,
    e.end_date,
    e.max_participants,
    e.is_paid,
    e.ticket_price,
    e.cover_image_url,
    e.created_at,
    e.updated_at,
    e.event_status,
    e.approval_status,
    COALESCE(p.display_name, p.nickname, 'Organizer') as organizer_display_name,
    p.avatar_url as organizer_avatar_url,
    COALESCE(COUNT(CASE WHEN ep.status IN ('confirmed', 'confirmed_paid') THEN ep.user_id END), 0) as participant_count,
    e.enable_group_chat
  FROM public.events e
  LEFT JOIN public.event_participants ep ON e.id = ep.event_id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  WHERE (e.event_status != 'cancelled' OR e.event_status IS NULL)
  AND e.start_date > now()
  AND (e.approval_status = 'approved' OR e.approval_status IS NULL OR e.activity_id IS NULL)
  -- Show only approved events for hosting requests, or events without hosting (approval_status = NULL, activity_id = NULL)
  GROUP BY e.id, p.display_name, p.nickname, p.avatar_url
  ORDER BY e.start_date ASC;
$function$