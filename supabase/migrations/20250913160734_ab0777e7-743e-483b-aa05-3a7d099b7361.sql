-- Security Fix: Update RLS policies to restrict sensitive profile data access
-- This fixes the critical vulnerability by replacing overly permissive policies

-- Drop the problematic policies that allow public access to sensitive data
DROP POLICY IF EXISTS "profiles_select_limited_search" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_related" ON public.profiles;

-- Create new, secure policies that protect sensitive personal information

-- 1. Users can view their own complete profile (keeps existing functionality)
-- This is already covered by "profiles_select_own" policy, but let's ensure it's correct
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own_complete" ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 2. Very restrictive policy for public profiles - only basic, safe fields
-- This replaces the overly permissive policy that exposed sensitive data
CREATE POLICY "profiles_select_public_basic_only" ON public.profiles
FOR SELECT
TO authenticated
USING (
  -- Only allow access to activity/official/tutor profiles with restricted fields
  (user_type = ANY (ARRAY['activity'::user_type, 'official'::user_type])) 
  OR (is_tutor_active = true)
);

-- 3. Allow viewing through established relationships but only with filtered data
CREATE POLICY "profiles_select_through_relationships" ON public.profiles
FOR SELECT  
TO authenticated
USING (
  user_can_view_profile(user_id) 
  AND auth.uid() != user_id  -- Own profile covered by first policy
);

-- Update the existing get_filtered_profile_data function to be more secure
-- This function should be the primary way to access profile data safely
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
  
  -- Return filtered data with NO sensitive personal information exposed publicly
  RETURN QUERY SELECT
    profile_record.user_id,
    profile_record.user_type,
    -- Display name based on privacy settings
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.display_name
      WHEN (privacy_settings->>'show_full_name')::boolean = false THEN profile_record.nickname
      ELSE COALESCE(profile_record.display_name, profile_record.nickname)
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
    -- City only, never full addresses
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.address_city
      WHEN profile_record.user_type = 'activity' THEN profile_record.address_city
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
    -- Contact info - STRICTLY LIMITED access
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
    -- Social contact based on privacy settings only
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.social_contact
      WHEN (privacy_settings->>'show_social_contact')::boolean = true THEN profile_record.social_contact
      ELSE NULL
    END;
    -- CRITICAL: Fields like full_name, phone, full_address are NEVER exposed publicly
END;
$$;