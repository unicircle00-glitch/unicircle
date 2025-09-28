-- Fix critical security vulnerability in event_participants table
-- Remove overly permissive RLS policy that allows public access to participant data

-- Drop the problematic policy that allows anyone to view confirmed participants
DROP POLICY IF EXISTS "Users can view approved participants and their own participatio" ON public.event_participants;

-- Drop the redundant policy since we'll consolidate them
DROP POLICY IF EXISTS "Users can view their own participation records" ON public.event_participants;

-- Create a secure policy that only allows:
-- 1. Event organizers to view participants in their events
-- 2. Users to view their own participation records
-- 3. No public access to other users' participation data
CREATE POLICY "Secure participant access" 
ON public.event_participants 
FOR SELECT 
USING (
  -- Event organizer can view all participants in their events
  (EXISTS (
    SELECT 1 FROM public.events e 
    WHERE e.id = event_participants.event_id 
    AND e.user_id = auth.uid()
  ))
  OR 
  -- Users can only view their own participation records
  (auth.uid() = user_id AND auth.uid() IS NOT NULL)
);