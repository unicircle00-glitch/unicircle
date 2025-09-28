-- Make official announcements publicly accessible
-- This allows both authenticated and unauthenticated users to view official announcements
-- while maintaining security for create/update/delete operations

-- 1. Drop existing restrictive SELECT policy
DROP POLICY IF EXISTS "Authenticated users can view active announcements from official" ON public.official_announcements;

-- 2. Create new public SELECT policy for official announcements
CREATE POLICY "Public can view active official announcements" 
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

-- 3. Keep existing management policies for official profiles (unchanged)
-- These policies remain the same to maintain security for CRUD operations by official profiles