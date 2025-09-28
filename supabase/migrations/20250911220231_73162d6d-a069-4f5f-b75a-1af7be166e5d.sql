-- Remove the problematic policy that causes infinite recursion
DROP POLICY IF EXISTS "Anyone can view events from official profiles" ON public.events;

-- Create a simpler approach: use security definer functions to avoid recursion
-- First, create a function to check if a user is official (security definer avoids recursion)
CREATE OR REPLACE FUNCTION public.is_official_profile(user_id_param uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(is_official, false) AND user_type = 'official'
  FROM public.profiles 
  WHERE user_id = user_id_param;
$$;

-- Now create the policy using the function
CREATE POLICY "Public can view events from official profiles"
ON public.events
FOR SELECT
TO public
USING (public.is_official_profile(user_id));

-- Also ensure we have a simple policy for viewing official profiles directly
-- without complex queries that could cause recursion
DROP POLICY IF EXISTS "Anyone can view official profiles" ON public.profiles;

CREATE POLICY "Public can view official profiles"
ON public.profiles
FOR SELECT
TO public  
USING (is_official = true AND user_type = 'official');