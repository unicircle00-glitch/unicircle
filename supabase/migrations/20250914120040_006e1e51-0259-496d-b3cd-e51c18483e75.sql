-- Fix security vulnerability: Restrict official announcements to authenticated users only
-- Currently anyone (including anonymous users) can read all official announcements

-- Drop existing public policy
DROP POLICY IF EXISTS "Anyone can view active announcements from official profiles" ON public.official_announcements;

-- Create new policy that requires authentication
CREATE POLICY "Authenticated users can view active announcements from official profiles" 
ON public.official_announcements 
FOR SELECT 
TO authenticated
USING (
  (is_active = true) AND 
  (EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = official_announcements.user_id 
    AND p.is_official = true 
    AND p.user_type = 'official'::user_type
  ))
);

-- Official profiles can still manage their announcements (keep existing policy)
-- This policy is already restricted to authenticated users who are official profiles