-- Drop existing problematic policy and recreate it
DROP POLICY IF EXISTS "Allow anonymous read access to active official announcements" ON public.official_announcements;

-- Create new policy that explicitly allows anonymous access to official announcements
CREATE POLICY "Public access to active official announcements" 
ON public.official_announcements 
FOR SELECT 
USING (
  is_active = true 
  AND EXISTS (
    SELECT 1 FROM profiles p 
    WHERE p.user_id = official_announcements.user_id 
    AND p.is_official = true 
    AND p.user_type = 'official'::user_type
  )
);

-- Ensure the policy works for both authenticated and anonymous users
CREATE POLICY "Anonymous and authenticated access to official announcements"
ON public.official_announcements
FOR SELECT
TO anon, authenticated
USING (
  is_active = true 
  AND EXISTS (
    SELECT 1 FROM profiles p 
    WHERE p.user_id = official_announcements.user_id 
    AND p.is_official = true 
    AND p.user_type = 'official'::user_type
  )
);