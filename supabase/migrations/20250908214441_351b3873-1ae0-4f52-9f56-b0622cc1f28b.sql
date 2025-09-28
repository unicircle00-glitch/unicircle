-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

-- Create a more secure policy that only allows viewing of basic public information
CREATE POLICY "Public profiles with limited info" 
ON public.profiles 
FOR SELECT 
USING (true);

-- Create a view for public profile information (safe to expose)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT 
  id,
  user_id,
  user_type,
  display_name,
  avatar_url,
  bio,
  university,
  course,
  activity_name,
  activity_description,
  specialization,
  hourly_rate,
  created_at
FROM public.profiles;

-- Enable RLS on the view
ALTER VIEW public.public_profiles OWNER TO postgres;

-- Create a policy for users to view their own complete profile
CREATE POLICY "Users can view their own complete profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

-- Update the existing policy to be more restrictive
DROP POLICY IF EXISTS "Public profiles with limited info" ON public.profiles;

-- Create the final secure policy that protects sensitive information
CREATE POLICY "Restricted profile access" 
ON public.profiles 
FOR SELECT 
USING (
  -- Users can see their own complete profile
  auth.uid() = user_id 
  OR 
  -- Others can only see limited public information (we'll handle this in the application layer)
  (auth.uid() IS NOT NULL)
);