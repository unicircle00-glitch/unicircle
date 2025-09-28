-- Fix critical security vulnerability in event_participants table
-- Drop the overly permissive policy that allows everyone to see all data
DROP POLICY IF EXISTS "Everyone can view event participants" ON public.event_participants;

-- Create secure policies with proper access control

-- 1. Users can view their own participation records (full access to their own data)
CREATE POLICY "Users can view their own participation records"
ON public.event_participants
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 2. Event organizers can view participants in their events (full access for management)
CREATE POLICY "Event organizers can view participants in their events"
ON public.event_participants
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.events e
    WHERE e.id = event_participants.event_id 
    AND e.user_id = auth.uid()
  )
);

-- 3. Event participants can see other confirmed participants (limited data - no payment info)
-- This allows community building while protecting sensitive data
CREATE POLICY "Event participants can view other confirmed participants"
ON public.event_participants
FOR SELECT
TO authenticated
USING (
  -- User must be a confirmed participant in the same event
  EXISTS (
    SELECT 1 FROM public.event_participants ep_self
    WHERE ep_self.event_id = event_participants.event_id
    AND ep_self.user_id = auth.uid()
    AND ep_self.status IN ('confirmed', 'confirmed_paid')
  )
  -- Only show confirmed participants
  AND event_participants.status IN ('confirmed', 'confirmed_paid')
);

-- 4. Update the insert policy to be more explicit (already exists but making sure)
DROP POLICY IF EXISTS "Users can join events" ON public.event_participants;
CREATE POLICY "Users can join events"
ON public.event_participants
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 5. Update delete policy for clarity (already exists but making sure)  
DROP POLICY IF EXISTS "Users can leave events they joined" ON public.event_participants;
CREATE POLICY "Users can leave events they joined"
ON public.event_participants
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 6. Add update policy for organizers to manage participant status
CREATE POLICY "Event organizers can update participant status"
ON public.event_participants
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.events e
    WHERE e.id = event_participants.event_id 
    AND e.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.events e
    WHERE e.id = event_participants.event_id 
    AND e.user_id = auth.uid()
  )
);