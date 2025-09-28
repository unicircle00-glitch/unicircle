-- Add activity-specific fields to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS activity_category text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS address_street text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS address_number text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS address_city text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS contact_email text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS contact_phone text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS website text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS opening_hours jsonb;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS social_links jsonb DEFAULT '{}'::jsonb;

-- Create unique constraint for activity names
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_activity_name_unique ON public.profiles (activity_name) WHERE activity_name IS NOT NULL;

-- Create function to check activity name availability
CREATE OR REPLACE FUNCTION public.is_activity_name_available(activity_name_to_check text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE lower(activity_name) = lower(activity_name_to_check)
    AND user_type = 'activity'
  );
$$;

-- Grant access to the activity name check function
GRANT EXECUTE ON FUNCTION public.is_activity_name_available(text) TO anon, authenticated;

-- Update the handle_new_user trigger function to include activity fields
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (
    user_id, 
    user_type, 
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
    -- General fields
    avatar_url,
    full_name
  )
  VALUES (
    NEW.id,
    (NEW.raw_user_meta_data ->> 'user_type')::user_type,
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
    -- General fields
    NEW.raw_user_meta_data ->> 'avatar_url',
    NEW.raw_user_meta_data ->> 'full_name'
  );
  RETURN NEW;
END;
$$;