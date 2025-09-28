-- Enable realtime for official_announcements table
ALTER TABLE public.official_announcements REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.official_announcements;

-- Ensure the RLS policy for public access to official announcements works correctly
-- First, drop the existing policy if it exists
DROP POLICY IF EXISTS "Public can view active official announcements" ON public.official_announcements;

-- Create an improved policy that allows public read access to active official announcements
CREATE POLICY "Enable public read access for active official announcements"
ON public.official_announcements
FOR SELECT 
TO public
USING (
  is_active = true 
  AND EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = official_announcements.user_id 
    AND p.is_official = true 
    AND p.user_type = 'official'
  )
);