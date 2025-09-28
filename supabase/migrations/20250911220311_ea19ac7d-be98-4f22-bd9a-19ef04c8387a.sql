-- Clean up all problematic policies first
DROP POLICY IF EXISTS "Anyone can view events from official profiles" ON public.events;
DROP POLICY IF EXISTS "Public can view events from official profiles" ON public.events;
DROP POLICY IF EXISTS "Anyone can view official profiles" ON public.profiles;
DROP POLICY IF EXISTS "Public can view official profiles" ON public.profiles;

-- Create security definer function to avoid recursion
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

-- Create clean policies without recursion
CREATE POLICY "Official profiles viewable by public"
ON public.profiles
FOR SELECT
TO public  
USING (is_official = true AND user_type = 'official');

CREATE POLICY "Official events viewable by public"
ON public.events
FOR SELECT
TO public
USING (public.is_official_profile(user_id));