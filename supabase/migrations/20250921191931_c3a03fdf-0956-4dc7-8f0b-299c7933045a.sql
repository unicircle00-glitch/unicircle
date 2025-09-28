-- Update the get_event_participants function to ensure all users can see participant names
-- This function is SECURITY DEFINER so it bypasses RLS policies
CREATE OR REPLACE FUNCTION public.get_event_participants(event_id_param uuid)
RETURNS TABLE(
  user_id uuid, 
  nickname text, 
  display_name text, 
  avatar_url text, 
  status text, 
  joined_at timestamp with time zone
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT 
    ep.user_id,
    p.nickname,
    COALESCE(p.display_name, p.nickname) as display_name,
    p.avatar_url,
    ep.status,
    ep.joined_at
  FROM public.event_participants ep
  LEFT JOIN public.profiles p ON ep.user_id = p.user_id
  WHERE ep.event_id = event_id_param
  ORDER BY 
    CASE 
      WHEN ep.status = 'confirmed' THEN 1 
      WHEN ep.status = 'confirmed_paid' THEN 2
      WHEN ep.status = 'approved' THEN 3
      ELSE 4 
    END,
    ep.joined_at ASC;
$function$