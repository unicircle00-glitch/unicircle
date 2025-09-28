-- Drop the policy that allows direct public access to all profile fields
DROP POLICY IF EXISTS "Allow public discovery of tutors and activities" ON public.profiles;

-- Create a secure policy that completely blocks direct public table access
-- This forces all public discovery to go through our secure function only
CREATE POLICY "Block direct public access to profiles" 
ON public.profiles 
FOR SELECT 
TO public
USING (false); -- Completely block direct public access to the table

-- Ensure our secure function remains the only way for public users to discover profiles
-- This function only exposes safe fields: id, user_type, display_name, bio, avatar_url, 
-- specialization, activity_name, activity_description, hourly_rate, created_at
-- and excludes sensitive data like: phone, full_name, university, course

-- Add a policy specifically for our secure function to work properly
-- Security definer functions need table access to function
CREATE POLICY "Allow access via security definer functions" 
ON public.profiles 
FOR SELECT 
TO public
USING (false); -- This policy is intentionally restrictive as the function uses SECURITY DEFINER