-- Add offers_online_lessons column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN offers_online_lessons boolean DEFAULT false;

-- Add index for better performance when filtering online tutors
CREATE INDEX idx_profiles_offers_online_lessons ON public.profiles(offers_online_lessons) 
WHERE is_tutor_active = true;

-- Drop and recreate the get_public_tutors function with the new field
DROP FUNCTION IF EXISTS public.get_public_tutors();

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
  address_city text, 
  tutor_hourly_rate numeric,
  offers_online_lessons boolean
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
    p.address_city,
    p.tutor_hourly_rate,
    COALESCE(p.offers_online_lessons, false) as offers_online_lessons
  FROM public.profiles p
  WHERE p.is_tutor_active = true
  AND 'tutor' = ANY(p.roles)
  ORDER BY p.display_name NULLS LAST;
$function$;