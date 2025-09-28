-- Allow public read access to confirmed events
DROP POLICY IF EXISTS "Public can view confirmed events" ON public.events;

CREATE POLICY "Public can view confirmed events" 
ON public.events 
FOR SELECT 
USING (
  event_status != 'cancelled' 
  AND (event_status = 'confirmed' OR start_date > now())
);

-- Enable realtime for events table to support guest users
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;