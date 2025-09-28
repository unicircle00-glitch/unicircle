-- Remove the public search policy
DROP POLICY IF EXISTS "profiles_select_public_search" ON public.profiles;

-- Add policy to allow search only for authenticated users
CREATE POLICY "profiles_select_authenticated_search" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (true);