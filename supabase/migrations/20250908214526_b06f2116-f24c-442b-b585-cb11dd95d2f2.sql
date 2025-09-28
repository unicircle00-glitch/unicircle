-- Remove the problematic security definer view
DROP VIEW IF EXISTS public.public_profiles;

-- Update the RLS policy to be more granular and secure
-- This will require application-level filtering for sensitive data
DROP POLICY IF EXISTS "Restricted profile access" ON public.profiles;

-- Create a policy that only allows authenticated users to see profiles
-- but we'll handle sensitive data filtering in the application
CREATE POLICY "Authenticated users can view profiles" 
ON public.profiles 
FOR SELECT 
USING (
  -- Only allow authenticated users to view profiles
  auth.uid() IS NOT NULL
);