-- Enable realtime for cities table
ALTER TABLE public.cities REPLICA IDENTITY FULL;

-- Add cities table to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.cities;

-- Update RLS policy to ensure all users can see cities
DROP POLICY IF EXISTS "Cities are viewable by everyone" ON public.cities;
CREATE POLICY "Cities are viewable by everyone" 
ON public.cities 
FOR SELECT 
USING (true);

-- Ensure cities can be viewed by anonymous users too
DROP POLICY IF EXISTS "Anonymous can view cities" ON public.cities;
CREATE POLICY "Anonymous can view cities" 
ON public.cities 
FOR SELECT 
TO anon
USING (true);