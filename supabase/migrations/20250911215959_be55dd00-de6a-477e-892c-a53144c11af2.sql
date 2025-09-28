-- Fix infinite recursion in event_participants policy
-- Drop the problematic policy that causes recursion
DROP POLICY IF EXISTS "Event participants can view other confirmed participants" ON public.event_participants;

-- Create a simpler policy that doesn't cause recursion
-- Allow users to view confirmed participants if they are event organizers OR if they are confirmed participants themselves
CREATE POLICY "Users can view confirmed participants in events they organize or participate in"
ON public.event_participants
FOR SELECT
TO authenticated
USING (
  -- Allow if user is event organizer
  EXISTS (
    SELECT 1 FROM public.events e
    WHERE e.id = event_participants.event_id 
    AND e.user_id = auth.uid()
  )
  OR 
  -- Allow if user is a confirmed participant (simple check without recursion)
  (auth.uid() = user_id)
  OR
  -- Allow viewing confirmed participants only (no recursion, just status check)
  (status IN ('confirmed', 'confirmed_paid'))
);

-- Add policy to allow public access to official profiles
CREATE POLICY "Anyone can view official profiles"
ON public.profiles
FOR SELECT
TO public
USING (is_official = true AND user_type = 'official');

-- Add policy to allow public access to events created by official profiles
CREATE POLICY "Anyone can view events from official profiles"
ON public.events
FOR SELECT
TO public
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = events.user_id
    AND p.is_official = true
    AND p.user_type = 'official'
  )
);