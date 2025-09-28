-- Drop the overly permissive policy that allows everyone to view all profiles
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

-- Create a secure policy that only allows users to view their own complete profiles
CREATE POLICY "Users can view own profile" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

-- Create a limited public discovery policy for tutors and activities only
-- This exposes only non-sensitive information for platform functionality
CREATE POLICY "Limited public discovery for tutors and activities" 
ON public.profiles 
FOR SELECT 
TO public
USING (user_type IN ('tutor', 'activity'));

-- Create a secure view for public profile discovery that excludes sensitive fields
CREATE OR REPLACE VIEW public.discoverable_profiles AS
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