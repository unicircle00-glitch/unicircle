-- Fix the security definer view by explicitly setting SECURITY INVOKER
-- This makes the view use the permissions of the querying user rather than the view creator
DROP VIEW IF EXISTS public.discoverable_profiles;

CREATE VIEW public.discoverable_profiles 
WITH (security_invoker = true) AS
SELECT 
  id,
  user_type,
  display_name,
  bio,
  avatar_url,
  specialization,
  activity_name,
  activity_description,
  hourly_rate,
  created_at
FROM public.profiles
WHERE user_type IN ('tutor', 'activity');