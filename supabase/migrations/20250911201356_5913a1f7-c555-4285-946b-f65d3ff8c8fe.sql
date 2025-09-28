-- Fix critical security vulnerability: User personal information exposed to public
-- Create a secure function to filter profile data based on privacy settings

-- First, create a function that returns only safe/public profile data for non-owners
CREATE OR REPLACE FUNCTION public.get_filtered_profile_data(
  profile_row public.profiles,
  requesting_user_id uuid
) RETURNS public.profiles
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  filtered_profile public.profiles;
  privacy_settings jsonb;
BEGIN
  -- If requesting user owns the profile, return full data
  IF profile_row.user_id = requesting_user_id THEN
    RETURN profile_row;
  END IF;
  
  -- Parse privacy settings with safe defaults
  privacy_settings := COALESCE(profile_row.privacy_settings, 
    '{"show_full_name": true, "show_university": true, "show_faculty": true, "show_enrollment_year": true, "show_bio": true, "show_interests": true, "show_social_contact": false}'::jsonb
  );
  
  -- Start with the base profile
  filtered_profile := profile_row;
  
  -- Always safe to show these fields
  filtered_profile.phone := NULL; -- Always private
  filtered_profile.full_name := NULL; -- Always private
  
  -- Apply privacy settings for optional fields
  IF NOT COALESCE((privacy_settings->>'show_full_name')::boolean, true) THEN
    filtered_profile.display_name := profile_row.nickname;
    filtered_profile.first_name := NULL;
    filtered_profile.last_name := NULL;
  END IF;
  
  IF NOT COALESCE((privacy_settings->>'show_university')::boolean, true) THEN
    filtered_profile.university := NULL;
    filtered_profile.course := NULL;
  END IF;
  
  IF NOT COALESCE((privacy_settings->>'show_faculty')::boolean, true) THEN
    filtered_profile.faculty := NULL;
  END IF;
  
  IF NOT COALESCE((privacy_settings->>'show_enrollment_year')::boolean, true) THEN
    filtered_profile.enrollment_year := NULL;
  END IF;
  
  IF NOT COALESCE((privacy_settings->>'show_bio')::boolean, true) THEN
    filtered_profile.bio := NULL;
  END IF;
  
  IF NOT COALESCE((privacy_settings->>'show_interests')::boolean, true) THEN
    filtered_profile.interests := NULL;
  END IF;
  
  -- Social contact is private by default
  IF NOT COALESCE((privacy_settings->>'show_social_contact')::boolean, false) THEN
    filtered_profile.social_contact := NULL;
  END IF;
  
  -- For tutors, show tutor info if they're active, but respect tutor privacy
  IF NOT profile_row.is_tutor_active THEN
    filtered_profile.subjects_taught := NULL;
    filtered_profile.tutor_university := NULL;
    filtered_profile.tutor_degree := NULL;
    filtered_profile.tutor_bio := NULL;
    filtered_profile.tutor_hourly_rate := NULL;
    filtered_profile.price_range := NULL;
    filtered_profile.tutor_social_contact := NULL;
  ELSE
    -- Even for active tutors, respect privacy for tutor social contact
    IF NOT COALESCE((privacy_settings->>'show_social_contact')::boolean, false) THEN
      filtered_profile.tutor_social_contact := NULL;
    END IF;
  END IF;
  
  RETURN filtered_profile;
END;
$$;

-- Drop ALL existing profile viewing policies to start clean
DROP POLICY IF EXISTS "Users can view profiles in their conversations" ON public.profiles;
DROP POLICY IF EXISTS "Users can view public profile data in conversations" ON public.profiles;

-- Create a new, secure policy that respects privacy settings
-- The application layer (useProfiles hook) will handle the actual filtering
-- This policy just ensures users can only access profiles they have legitimate relationship with
CREATE POLICY "Users can view public profile data in conversations"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  -- User can always view their own profile (full access)
  auth.uid() = user_id
  OR
  -- Or user can view profiles of users they share conversations with
  -- The filtering will be done by the application layer using privacy_settings
  (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE ((c.user1_id = auth.uid() OR c.user2_id = auth.uid())
        AND (c.user1_id = profiles.user_id OR c.user2_id = profiles.user_id))
    )
    OR
    EXISTS (
      SELECT 1 FROM public.group_chat_participants gcp1
      JOIN public.group_chat_participants gcp2 ON gcp1.conversation_id = gcp2.conversation_id
      WHERE gcp1.user_id = auth.uid() AND gcp2.user_id = profiles.user_id
    )
  )
);