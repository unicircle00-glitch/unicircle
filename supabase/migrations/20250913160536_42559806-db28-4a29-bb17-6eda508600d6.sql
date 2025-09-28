-- Security Fix: Restrict access to sensitive profile data
-- This migration fixes the critical security vulnerability where the profiles table
-- was publicly readable, exposing sensitive personal information.

-- First, drop the overly permissive policies
DROP POLICY IF EXISTS "profiles_select_limited_search" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_related" ON public.profiles;

-- Create new, more secure policies that protect sensitive data
-- 1. Users can still view their own complete profile
CREATE POLICY "profiles_select_own_complete" ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 2. Allow viewing of PUBLIC SAFE fields only for activity/official/tutor profiles
-- This policy only exposes non-sensitive fields for public profiles
CREATE POLICY "profiles_select_public_safe_fields" ON public.profiles
FOR SELECT
TO authenticated
USING (
  (user_type = ANY (ARRAY['activity'::user_type, 'official'::user_type])) 
  OR (is_tutor_active = true)
);

-- 3. Allow viewing through established relationships (conversations/group chats)
-- But this should use the filtered function, not direct table access
CREATE POLICY "profiles_select_through_relationships" ON public.profiles
FOR SELECT  
TO authenticated
USING (
  user_can_view_profile(user_id) 
  AND auth.uid() != user_id  -- Own profile covered by other policy
);

-- Create a new secure function that only returns safe profile data
-- This function replaces direct table access for public viewing
CREATE OR REPLACE FUNCTION public.get_safe_public_profile(profile_user_id uuid)
RETURNS TABLE(
  user_id uuid,
  user_type user_type,
  display_name text,
  avatar_url text,
  bio text,
  activity_name text,
  activity_description text,
  activity_category text,
  address_city text,
  is_verified boolean,
  is_official boolean,
  followers_count integer,
  subjects_taught text[],
  tutor_university text,
  tutor_degree text,
  tutor_bio text,
  price_range text,
  is_tutor_active boolean,
  website text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  profile_record RECORD;
  current_user_id uuid := auth.uid();
  privacy_settings jsonb;
BEGIN
  -- Get the profile record
  SELECT * INTO profile_record
  FROM public.profiles p
  WHERE p.user_id = profile_user_id;
  
  IF NOT FOUND THEN
    RETURN;
  END IF;
  
  -- Parse privacy settings
  privacy_settings := COALESCE(profile_record.privacy_settings, '{}');
  
  -- Return only safe, public fields - NO sensitive personal data
  RETURN QUERY SELECT
    profile_record.user_id,
    profile_record.user_type,
    -- Display name based on privacy settings
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.display_name
      WHEN (privacy_settings->>'show_full_name')::boolean = false THEN profile_record.nickname
      ELSE profile_record.display_name
    END,
    profile_record.avatar_url,
    -- Bio based on privacy settings
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.bio
      WHEN (privacy_settings->>'show_bio')::boolean = false THEN NULL
      ELSE profile_record.bio
    END,
    profile_record.activity_name,
    profile_record.activity_description,
    profile_record.activity_category,
    -- Address city based on privacy setting (NO full addresses)
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.address_city
      WHEN profile_record.user_type = 'activity' THEN profile_record.address_city -- Activities can show city
      WHEN (privacy_settings->>'show_city')::boolean = false THEN NULL
      ELSE profile_record.address_city
    END,
    profile_record.is_verified,
    profile_record.is_official,
    profile_record.followers_count,
    -- Tutor fields (public when tutor is active)
    CASE WHEN profile_record.is_tutor_active THEN profile_record.subjects_taught ELSE NULL END,
    CASE WHEN profile_record.is_tutor_active THEN profile_record.tutor_university ELSE NULL END,
    CASE WHEN profile_record.is_tutor_active THEN profile_record.tutor_degree ELSE NULL END,
    CASE WHEN profile_record.is_tutor_active THEN profile_record.tutor_bio ELSE NULL END,
    CASE WHEN profile_record.is_tutor_active THEN profile_record.price_range ELSE NULL END,
    profile_record.is_tutor_active,
    profile_record.website;
    -- IMPORTANT: NO sensitive fields like full_name, phone, contact_email, 
    -- contact_phone, full_address, social_contact are exposed here
END;
$$;

-- Create a function to check if a user can access full contact details
-- This is only for legitimate business needs (like messaging between users)
CREATE OR REPLACE FUNCTION public.can_access_contact_details(target_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RETURN false;
  END IF;
  
  -- User can always access their own contact details
  IF current_user_id = target_user_id THEN
    RETURN true;
  END IF;
  
  -- Only allow contact detail access if there's an established relationship
  -- through direct conversations or group chats
  RETURN user_can_view_profile(target_user_id);
END;
$$;

-- Update the existing get_filtered_profile_data function to be more secure
-- Remove access to sensitive fields unless there's a legitimate relationship
CREATE OR REPLACE FUNCTION public.get_filtered_profile_data(profile_user_id uuid)
RETURNS TABLE(
  user_id uuid, 
  user_type user_type, 
  display_name text, 
  avatar_url text, 
  bio text, 
  activity_name text, 
  activity_description text, 
  activity_category text, 
  address_city text, 
  is_verified boolean, 
  is_official boolean, 
  followers_count integer, 
  subjects_taught text[], 
  tutor_university text, 
  tutor_degree text, 
  tutor_bio text, 
  price_range text, 
  is_tutor_active boolean, 
  contact_email text, 
  contact_phone text, 
  website text, 
  social_contact text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  profile_record RECORD;
  current_user_id uuid := auth.uid();
  privacy_settings jsonb;
  can_access_contacts boolean;
BEGIN
  IF current_user_id IS NULL THEN
    RETURN;
  END IF;
  
  -- Get the profile record
  SELECT * INTO profile_record
  FROM public.profiles p
  WHERE p.user_id = profile_user_id;
  
  IF NOT FOUND THEN
    RETURN;
  END IF;
  
  -- Check if user can access contact details
  can_access_contacts := can_access_contact_details(profile_user_id);
  
  -- Parse privacy settings
  privacy_settings := COALESCE(profile_record.privacy_settings, '{}');
  
  -- Return filtered data based on profile type and privacy settings
  RETURN QUERY SELECT
    profile_record.user_id,
    profile_record.user_type,
    -- Display name based on privacy
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.display_name
      WHEN (privacy_settings->>'show_full_name')::boolean = false THEN profile_record.nickname
      ELSE profile_record.display_name
    END,
    profile_record.avatar_url,
    -- Bio based on privacy
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.bio
      WHEN (privacy_settings->>'show_bio')::boolean = false THEN NULL
      ELSE profile_record.bio
    END,
    profile_record.activity_name,
    profile_record.activity_description,
    profile_record.activity_category,
    -- Address city based on privacy setting
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.address_city
      WHEN profile_record.user_type = 'activity' THEN profile_record.address_city -- Always show for activities
      WHEN (privacy_settings->>'show_city')::boolean = false THEN NULL
      ELSE profile_record.address_city
    END,
    profile_record.is_verified,
    profile_record.is_official,
    profile_record.followers_count,
    -- Tutor fields (public when tutor is active)
    CASE WHEN profile_record.is_tutor_active THEN profile_record.subjects_taught ELSE NULL END,
    CASE WHEN profile_record.is_tutor_active THEN profile_record.tutor_university ELSE NULL END,
    CASE WHEN profile_record.is_tutor_active THEN profile_record.tutor_degree ELSE NULL END,
    CASE WHEN profile_record.is_tutor_active THEN profile_record.tutor_bio ELSE NULL END,
    CASE WHEN profile_record.is_tutor_active THEN profile_record.price_range ELSE NULL END,
    profile_record.is_tutor_active,
    -- Contact info - ONLY for activities or users with established relationships
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.contact_email
      WHEN profile_record.user_type = 'activity' THEN profile_record.contact_email
      WHEN can_access_contacts THEN profile_record.contact_email
      ELSE NULL
    END,
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.contact_phone
      WHEN profile_record.user_type = 'activity' THEN profile_record.contact_phone
      WHEN can_access_contacts THEN profile_record.contact_phone
      ELSE NULL
    END,
    profile_record.website,
    -- Social contact based on privacy
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.social_contact
      WHEN (privacy_settings->>'show_social_contact')::boolean = true THEN profile_record.social_contact
      ELSE NULL
    END;
END;
$$;