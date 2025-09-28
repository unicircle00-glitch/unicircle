-- Drop the existing public discovery policy that could expose sensitive data
DROP POLICY IF EXISTS "Public can discover tutors and activities through view" ON public.profiles;

-- Create a more secure policy that prevents any direct public access to sensitive fields
-- This policy will work with the discoverable_profiles view which only exposes safe fields
CREATE POLICY "Restricted public discovery for tutors and activities" 
ON public.profiles 
FOR SELECT 
TO public
USING (
  user_type IN ('tutor', 'activity') 
  AND false  -- This prevents direct public access to the profiles table
);

-- Since we're blocking direct public access, we need to grant access through a function
-- Create a security definer function that safely exposes only the allowed fields
CREATE OR REPLACE FUNCTION public.get_discoverable_profiles()
RETURNS TABLE (
  id uuid,
  user_type user_type,
  display_name text,
  bio text,
  avatar_url text,
  specialization text,
  activity_name text,
  activity_description text,
  hourly_rate numeric,
  created_at timestamptz
)
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT 
    p.id,
    p.user_type,
    p.display_name,
    p.bio,
    p.avatar_url,
    p.specialization,
    p.activity_name,
    p.activity_description,
    p.hourly_rate,
    p.created_at
  FROM public.profiles p
  WHERE p.user_type IN ('tutor', 'activity');
$$;

-- Grant public access to the safe function
GRANT EXECUTE ON FUNCTION public.get_discoverable_profiles() TO anon, authenticated;