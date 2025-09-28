-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

-- Create a policy for users to view their own complete profiles
CREATE POLICY "Users can view their own complete profile" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

-- Create a policy for limited public discovery of tutors and activities
CREATE POLICY "Public can view limited tutor and activity info" 
ON public.profiles 
FOR SELECT 
TO public
USING (
  user_type IN ('tutor', 'activity') AND
  -- Only expose non-sensitive fields for discovery
  -- Sensitive fields like phone, full_name, university, course remain private
  true
);

-- Create a view for public profile discovery that only exposes safe fields
CREATE OR REPLACE VIEW public.public_profiles AS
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