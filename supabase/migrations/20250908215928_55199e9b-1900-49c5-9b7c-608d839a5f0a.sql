-- Create function to check nickname uniqueness
CREATE OR REPLACE FUNCTION public.is_nickname_available(nickname_to_check text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE lower(nickname) = lower(nickname_to_check)
  );
$$;

-- Grant access to the nickname check function
GRANT EXECUTE ON FUNCTION public.is_nickname_available(text) TO anon, authenticated;

-- Update the handle_new_user trigger function to include student fields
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
    nickname,
    first_name,
    last_name,
    university,
    faculty,
    enrollment_year,
    bio,
    interests,
    social_contact
  )
  VALUES (
    NEW.id,
    (NEW.raw_user_meta_data ->> 'user_type')::user_type,
    NEW.raw_user_meta_data ->> 'display_name',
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
    NEW.raw_user_meta_data ->> 'social_contact'
  );
  RETURN NEW;
END;
$$;