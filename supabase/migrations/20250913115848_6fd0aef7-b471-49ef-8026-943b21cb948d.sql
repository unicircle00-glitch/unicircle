-- SECURITY FIX: Remove the remaining dangerous policy that exposes official events data
-- This policy allows public access to events table for official profiles, exposing sensitive data

DROP POLICY IF EXISTS "Official events viewable by public" ON public.events;

-- SECURITY EXPLANATION:
-- The "Official events viewable by public" policy was allowing direct public access to:
-- - user_id of official organizers  
-- - Full location addresses
-- - Event status and other sensitive information
-- 
-- Official events should also go through the secure get_secure_public_events() function
-- which properly filters sensitive data while still showing official events publicly.
--
-- The get_secure_public_events() function already handles official events properly
-- by checking is_official_profile(user_id) internally while filtering sensitive data.

-- REMAINING SECURE POLICIES (unchanged):
-- - "Users can view their own events" - Organizers can see their own events
-- - "Users can create their own events" - Users can create events  
-- - "Users can update their own events" - Organizers can edit their events
-- - "Users can delete their own events" - Organizers can delete their events
-- - "Activities can view requested events" - Activities can see events requested from them

-- ALL PUBLIC ACCESS now goes through get_secure_public_events() function which:
-- ✅ Filters out user_id (prevents stalking)
-- ✅ Shows only city instead of full address (protects privacy)  
-- ✅ Shows only public organizer info (display_name, avatar)
-- ✅ Includes official events when appropriate
-- ✅ Prevents unauthorized data scraping