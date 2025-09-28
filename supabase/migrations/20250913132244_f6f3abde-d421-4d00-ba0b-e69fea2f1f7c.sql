-- Update get_filtered_profile_data function to respect show_city privacy setting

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
 SET search_path TO 'public'
AS $function$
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
    -- Contact info based on privacy and user relationship
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.contact_email
      WHEN profile_record.user_type = 'activity' THEN profile_record.contact_email
      ELSE NULL
    END,
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.contact_phone
      WHEN profile_record.user_type = 'activity' THEN profile_record.contact_phone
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
$function$;