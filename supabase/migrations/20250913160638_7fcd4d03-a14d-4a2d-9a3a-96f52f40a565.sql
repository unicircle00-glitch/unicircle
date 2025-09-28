-- Security Fix: Create secure functions first
-- This creates the security functions needed for the policy update

-- Create a function to check if a user can access full contact details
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
  RETURN user_can_view_profile(target_user_id);
END;
$$;

-- Create a new secure function that only returns safe profile data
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
    -- Address city only, NO full addresses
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
    profile_record.website;
    -- IMPORTANT: NO sensitive fields like full_name, phone, contact_email, 
    -- contact_phone, full_address, social_contact are exposed
END;
$$;