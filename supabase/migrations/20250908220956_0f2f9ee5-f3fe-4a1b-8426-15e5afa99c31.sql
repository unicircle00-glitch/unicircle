-- Modify user_type enum to support multiple roles
-- We'll keep the current enum but add a new approach for multiple roles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS roles text[] DEFAULT ARRAY[]::text[];

-- Add tutor-specific fields
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS subjects_taught text[];
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tutor_university text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tutor_degree text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tutor_bio text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS experience_certifications text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tutor_hourly_rate numeric;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS price_range text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS availability_schedule jsonb;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tutor_social_contact text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tutor_website text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_tutor_active boolean DEFAULT false;

-- Create function to add tutor role to existing student
CREATE OR REPLACE FUNCTION public.activate_tutor_role(
  user_profile_id uuid,
  tutor_data jsonb
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if user exists and can become tutor
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = user_profile_id) THEN
    RETURN false;
  END IF;

  -- Update profile with tutor information
  UPDATE public.profiles SET
    roles = CASE 
      WHEN 'tutor' = ANY(roles) THEN roles
      ELSE array_append(roles, 'tutor')
    END,
    is_tutor_active = true,
    subjects_taught = COALESCE((tutor_data->>'subjects_taught')::text[], subjects_taught),
    tutor_university = COALESCE(tutor_data->>'tutor_university', tutor_university),
    tutor_degree = COALESCE(tutor_data->>'tutor_degree', tutor_degree),
    tutor_bio = COALESCE(tutor_data->>'tutor_bio', tutor_bio),
    experience_certifications = COALESCE(tutor_data->>'experience_certifications', experience_certifications),
    tutor_hourly_rate = COALESCE((tutor_data->>'tutor_hourly_rate')::numeric, tutor_hourly_rate),
    price_range = COALESCE(tutor_data->>'price_range', price_range),
    availability_schedule = COALESCE((tutor_data->>'availability_schedule')::jsonb, availability_schedule),
    tutor_social_contact = COALESCE(tutor_data->>'tutor_social_contact', tutor_social_contact),
    tutor_website = COALESCE(tutor_data->>'tutor_website', tutor_website),
    updated_at = now()
  WHERE id = user_profile_id;

  RETURN true;
END;
$$;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION public.activate_tutor_role(uuid, jsonb) TO authenticated;

-- Update the handle_new_user function to support multiple roles and tutor fields
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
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
$$;