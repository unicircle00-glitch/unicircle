-- Drop existing policies that might be conflicting
DROP POLICY IF EXISTS "Anonymous and authenticated access to official announcements" ON public.official_announcements;
DROP POLICY IF EXISTS "Public access to active official announcements" ON public.official_announcements;

-- Create a comprehensive policy for anonymous and authenticated users to view official announcements
CREATE POLICY "Enable anonymous access to official announcements" 
ON public.official_announcements 
FOR SELECT 
TO anon, authenticated
USING (
  is_active = true 
  AND EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = official_announcements.user_id 
    AND p.is_official = true 
    AND p.user_type = 'official'
  )
);

-- Keep the policy for official profiles to manage their announcements
-- (this should already exist)