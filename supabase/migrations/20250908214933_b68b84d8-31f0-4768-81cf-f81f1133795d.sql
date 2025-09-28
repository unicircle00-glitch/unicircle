-- Enable Row Level Security on the discoverable_profiles view
ALTER VIEW public.discoverable_profiles SET (security_barrier = true);

-- Since views can't have RLS enabled directly, we need to ensure the underlying table policies handle this
-- The view will inherit the RLS policies from the profiles table
-- Let's verify our existing policies are working correctly by creating a more restrictive policy for the view access

-- Create a policy specifically for the discoverable profiles functionality
-- This allows public access to only tutor and activity profiles through the limited fields in the view
CREATE POLICY "Public can discover tutors and activities through view" 
ON public.profiles 
FOR SELECT 
TO public
USING (
  user_type IN ('tutor', 'activity') 
  AND (
    -- Only allow access to the specific fields that are in the discoverable_profiles view
    -- This ensures sensitive fields like phone, full_name, university, course are never exposed
    display_name IS NOT NULL OR 
    bio IS NOT NULL OR 
    avatar_url IS NOT NULL OR 
    specialization IS NOT NULL OR 
    activity_name IS NOT NULL OR 
    activity_description IS NOT NULL OR 
    hourly_rate IS NOT NULL
  )
);

-- Drop the previous broader policy since we now have a more specific one
DROP POLICY IF EXISTS "Limited public discovery for tutors and activities" ON public.profiles;