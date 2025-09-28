-- Add policy to allow public read access to basic profile data for search
CREATE POLICY "profiles_select_public_search" 
ON public.profiles 
FOR SELECT 
TO public
USING (true);