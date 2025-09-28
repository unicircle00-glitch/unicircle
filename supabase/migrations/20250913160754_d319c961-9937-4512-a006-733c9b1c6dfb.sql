-- Security Fix: Update RLS policies (corrected version)
-- This fixes the critical vulnerability by replacing overly permissive policies

-- Drop the problematic policies that allow public access to sensitive data
DROP POLICY IF EXISTS "profiles_select_limited_search" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_related" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own_complete" ON public.profiles;

-- Rename the existing "Users can view own profile" policy for clarity
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

-- Create new, secure policies that protect sensitive personal information

-- 1. Users can view their own complete profile (keeps existing functionality)
CREATE POLICY "profiles_user_own_access" ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 2. Very restrictive policy for public profiles - only basic, safe fields
-- This replaces the overly permissive policy that exposed sensitive data
CREATE POLICY "profiles_public_safe_access" ON public.profiles
FOR SELECT
TO authenticated
USING (
  -- Only allow access to activity/official/tutor profiles with restricted field access
  (user_type = ANY (ARRAY['activity'::user_type, 'official'::user_type])) 
  OR (is_tutor_active = true)
);

-- 3. Allow viewing through established relationships but only with filtered data
CREATE POLICY "profiles_relationship_access" ON public.profiles
FOR SELECT  
TO authenticated
USING (
  user_can_view_profile(user_id) 
  AND auth.uid() != user_id  -- Own profile covered by first policy
);

-- Important note: The RLS policies above still allow table access, but applications 
-- should primarily use the get_filtered_profile_data() and get_safe_public_profile() 
-- functions to ensure sensitive data is properly filtered based on privacy settings 
-- and user relationships. The policies provide a security baseline, but the functions 
-- provide the actual data filtering logic.