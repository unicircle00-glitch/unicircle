-- Update get_public_tutors function to include students with active tutor mode
CREATE OR REPLACE FUNCTION public.get_public_tutors()
RETURNS TABLE(
  user_id uuid, 
  display_name text, 
  avatar_url text, 
  subjects_taught text[], 
  tutor_university text, 
  tutor_degree text, 
  tutor_bio text, 
  price_range text, 
  address_city text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT 
    p.user_id,
    COALESCE(p.display_name, p.nickname, 'Tutor') as display_name,
    p.avatar_url,
    p.subjects_taught,
    p.tutor_university,
    p.tutor_degree,
    p.tutor_bio,
    p.price_range,
    p.address_city -- City is okay for discovery
  FROM public.profiles p
  WHERE p.is_tutor_active = true
  AND (p.user_type = 'tutor' OR p.user_type = 'student') -- Allow both tutors and students with tutor mode active
  ORDER BY p.display_name;
$function$;