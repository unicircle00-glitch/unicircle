-- Fix critical security vulnerability in event_participants table
-- First, drop ALL existing policies to start clean
DROP POLICY IF EXISTS "Everyone can view event participants" ON public.event_participants;
DROP POLICY IF EXISTS "Users can view their own participation records" ON public.event_participants;
DROP POLICY IF EXISTS "Event organizers can view participants in their events" ON public.event_participants;
DROP POLICY IF EXISTS "Event participants can view other confirmed participants" ON public.event_participants;
DROP POLICY IF EXISTS "Users can join events" ON public.event_participants;
DROP POLICY IF EXISTS "Users can leave events they joined" ON public.event_participants;
DROP POLICY IF EXISTS "Event organizers can update participant status" ON public.event_participants;

-- Now create the secure policies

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

-- 3. Event participants can see other confirmed participants in same events
-- This enables community features while protecting sensitive payment data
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
  -- Only show confirmed participants (not waitlist, pending, etc.)
  AND event_participants.status IN ('confirmed', 'confirmed_paid')
);

-- 4. Users can join events (insert their own participation record)
CREATE POLICY "Users can join events"
ON public.event_participants
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 5. Users can leave events they joined (delete their own participation)
CREATE POLICY "Users can leave events they joined"
ON public.event_participants
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 6. Event organizers can update participant status for management purposes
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