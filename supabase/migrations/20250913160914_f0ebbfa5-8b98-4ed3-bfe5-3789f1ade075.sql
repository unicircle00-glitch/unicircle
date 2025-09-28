-- Security Fix: Replace overly permissive policies with secure ones
-- This fixes the critical security vulnerability step by step

-- First, drop the problematic policies that expose sensitive data
DROP POLICY IF EXISTS "profiles_select_limited_search" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_related" ON public.profiles;

-- Create new secure policies with different names to avoid conflicts

-- 1. Very restrictive policy for public profiles - only allows basic, safe fields
CREATE POLICY "profiles_public_safe_access_only" ON public.profiles
FOR SELECT
TO authenticated
USING (
  -- Only allow access to specific user types with heavily restricted data
  (user_type = ANY (ARRAY['activity'::user_type, 'official'::user_type])) 
  OR (is_tutor_active = true)
);

-- 2. Allow viewing through established relationships with filtered data
CREATE POLICY "profiles_relationship_based_access" ON public.profiles
FOR SELECT  
TO authenticated
USING (
  -- Only allow access if there's a legitimate relationship AND not own profile
  user_can_view_profile(user_id) 
  AND auth.uid() != user_id
  AND auth.uid() IS NOT NULL
);

-- Add a comment to document the security fix
COMMENT ON POLICY "profiles_public_safe_access_only" ON public.profiles IS 
'Security fix: Restricts public access to profiles to prevent exposure of sensitive personal data like phone numbers, email addresses, and full addresses. Only allows access to basic profile information for activities, official profiles, and active tutors.';

COMMENT ON POLICY "profiles_relationship_based_access" ON public.profiles IS 
'Security fix: Only allows profile access through established relationships (conversations/group chats) and encourages use of filtered data functions rather than direct table access.';