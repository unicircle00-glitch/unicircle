-- Enable RLS on event_participants table that was missing
ALTER TABLE public.event_participants ENABLE ROW LEVEL SECURITY;

-- Recreate RLS policies for event_participants table
CREATE POLICY "Everyone can view event participants" 
ON public.event_participants 
FOR SELECT 
USING (true);

CREATE POLICY "Users can join events" 
ON public.event_participants 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave events they joined" 
ON public.event_participants 
FOR DELETE 
USING (auth.uid() = user_id);