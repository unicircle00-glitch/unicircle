-- Fix the RLS policy to allow anonymous (guest) access to official announcements
-- First drop the existing policy
DROP POLICY IF EXISTS "Enable public read access for active official announcements" ON public.official_announcements;

-- Create a simpler policy that explicitly allows anonymous access
CREATE POLICY "Allow anonymous read access to active official announcements"
ON public.official_announcements
FOR SELECT 
USING (
  is_active = true 
  AND EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = official_announcements.user_id 
    AND p.is_official = true 
    AND p.user_type = 'official'
  )
);