-- Update handle_new_user function to include city field
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  initial_roles text[];
BEGIN
  -- Set initial roles based on user_type
  initial_roles := ARRAY[NEW.raw_user_meta_data ->> 'user_type'];

  INSERT INTO public.profiles (
    user_id, 
    user_type, 
    roles,
    display_name,
    -- Student fields
    nickname,
    first_name,
    last_name,
    university,
    faculty,
    enrollment_year,
    bio,
    interests,
    social_contact,
    city,
    privacy_settings,
    -- Activity fields
    activity_name,
    activity_description,
    activity_category,
    address_street,
    address_number,
    address_city,
    contact_email,
    contact_phone,
    website,
    opening_hours,
    social_links,
    -- Tutor fields
    subjects_taught,
    tutor_university,
    tutor_degree,
    tutor_bio,
    experience_certifications,
    tutor_hourly_rate,
    price_range,
    availability_schedule,
    tutor_social_contact,
    tutor_website,
    is_tutor_active,
    -- General fields
    avatar_url,
    full_name
  )
  VALUES (
    NEW.id,
    (NEW.raw_user_meta_data ->> 'user_type')::user_type,
    initial_roles,
    NEW.raw_user_meta_data ->> 'display_name',
    -- Student fields
    NEW.raw_user_meta_data ->> 'nickname',
    NEW.raw_user_meta_data ->> 'first_name',
    NEW.raw_user_meta_data ->> 'last_name',
    NEW.raw_user_meta_data ->> 'university',
    NEW.raw_user_meta_data ->> 'faculty',
    (NEW.raw_user_meta_data ->> 'enrollment_year')::integer,
    NEW.raw_user_meta_data ->> 'bio',
    CASE 
      WHEN NEW.raw_user_meta_data ->> 'interests' IS NOT NULL 
      THEN string_to_array(NEW.raw_user_meta_data ->> 'interests', ',')
      ELSE NULL 
    END,
    NEW.raw_user_meta_data ->> 'social_contact',
    NEW.raw_user_meta_data ->> 'city',
    CASE 
      WHEN NEW.raw_user_meta_data ->> 'privacy_settings' IS NOT NULL 
      THEN (NEW.raw_user_meta_data ->> 'privacy_settings')::jsonb
      ELSE NULL 
    END,
    -- Activity fields
    NEW.raw_user_meta_data ->> 'activity_name',
    NEW.raw_user_meta_data ->> 'activity_description',
    NEW.raw_user_meta_data ->> 'activity_category',
    NEW.raw_user_meta_data ->> 'address_street',
    NEW.raw_user_meta_data ->> 'address_number',
    NEW.raw_user_meta_data ->> 'address_city',
    NEW.raw_user_meta_data ->> 'contact_email',
    NEW.raw_user_meta_data ->> 'contact_phone',
    NEW.raw_user_meta_data ->> 'website',
    CASE 
      WHEN NEW.raw_user_meta_data ->> 'opening_hours' IS NOT NULL 
      THEN (NEW.raw_user_meta_data ->> 'opening_hours')::jsonb
      ELSE NULL 
    END,
    CASE 
      WHEN NEW.raw_user_meta_data ->> 'social_links' IS NOT NULL 
      THEN (NEW.raw_user_meta_data ->> 'social_links')::jsonb
      ELSE '{}'::jsonb 
    END,
    -- Tutor fields
    CASE 
      WHEN NEW.raw_user_meta_data ->> 'subjects_taught' IS NOT NULL 
      THEN string_to_array(NEW.raw_user_meta_data ->> 'subjects_taught', ',')
      ELSE NULL 
    END,
    NEW.raw_user_meta_data ->> 'tutor_university',
    NEW.raw_user_meta_data ->> 'tutor_degree',
    NEW.raw_user_meta_data ->> 'tutor_bio',
    NEW.raw_user_meta_data ->> 'experience_certifications',
    (NEW.raw_user_meta_data ->> 'tutor_hourly_rate')::numeric,
    NEW.raw_user_meta_data ->> 'price_range',
    CASE 
      WHEN NEW.raw_user_meta_data ->> 'availability_schedule' IS NOT NULL 
      THEN (NEW.raw_user_meta_data ->> 'availability_schedule')::jsonb
      ELSE NULL 
    END,
    NEW.raw_user_meta_data ->> 'tutor_social_contact',
    NEW.raw_user_meta_data ->> 'tutor_website',
    COALESCE((NEW.raw_user_meta_data ->> 'is_tutor_active')::boolean, false),
    -- General fields
    NEW.raw_user_meta_data ->> 'avatar_url',
    NEW.raw_user_meta_data ->> 'full_name'
  );
  RETURN NEW;
END;
$function$;