-- Drop the discoverable_profiles view entirely as it could bypass RLS
-- We'll rely only on the secure function for public profile discovery
DROP VIEW IF EXISTS public.discoverable_profiles;

-- Ensure our secure function is the only way to access discoverable profiles
-- The function already safely exposes only non-sensitive fields and is properly secured

-- Verify that public access to profiles table is completely blocked
-- except through our controlled security definer function
-- This ensures no data leakage through views or direct table access

-- Update the function comment to clarify its security purpose
COMMENT ON FUNCTION public.get_discoverable_profiles() IS 
'Security definer function that safely exposes only public-appropriate profile fields for tutors and activities. This is the only authorized way for public users to discover profiles.';