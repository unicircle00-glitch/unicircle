-- SECURITY FIX: Remove dangerous RLS policy that exposes sensitive event data
-- This policy allows anyone to directly query the events table and see user_id, full addresses, etc.

DROP POLICY IF EXISTS "Public can view approved events" ON public.events;

-- Add a more secure policy that only allows viewing through the secure function
-- The get_secure_public_events() function already filters sensitive data properly

-- NOTE: Public access to events should ONLY be through the get_secure_public_events() function
-- which filters out sensitive information like organizer user_id and full addresses.

-- Keep existing secure policies for authenticated users to manage their own events
-- These remain unchanged:
-- - "Users can view their own events" 
-- - "Users can create their own events"
-- - "Users can update their own events" 
-- - "Users can delete their own events"
-- - "Activities can view requested events"
-- - "Official events viewable by public" (uses is_official_profile function for filtering)