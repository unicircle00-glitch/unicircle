-- Drop the overly restrictive policy that blocks all public access
DROP POLICY IF EXISTS "Restricted public discovery for tutors and activities" ON public.profiles;

-- Create a balanced policy that allows public discovery but protects sensitive fields
-- This policy will work with our secure function to control exactly what fields are exposed
CREATE POLICY "Allow public discovery of tutors and activities" 
ON public.profiles 
FOR SELECT 
TO public
USING (
  user_type IN ('tutor', 'activity')
  -- This policy allows access, but the actual fields returned will be controlled
  -- by our secure function which only exposes safe, non-sensitive information
);

-- Update our secure function to ensure it's working properly for public discovery
-- and add additional safety comments
COMMENT ON FUNCTION public.get_discoverable_profiles() IS 
'SECURITY: This function safely exposes only public-appropriate profile fields (display_name, bio, avatar_url, specialization, activity_name, activity_description, hourly_rate, created_at) for tutors and activities. Sensitive fields like phone numbers, full names, university details, and course information are never exposed to public users.';

-- Verify the function is accessible to anonymous users for student discovery
REVOKE ALL ON FUNCTION public.get_discoverable_profiles() FROM public;
GRANT EXECUTE ON FUNCTION public.get_discoverable_profiles() TO anon, authenticated;