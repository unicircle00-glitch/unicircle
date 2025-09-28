-- Drop and recreate the get_discoverable_profiles function with new return type
DROP FUNCTION IF EXISTS public.get_discoverable_profiles();

-- Create the updated function to include tutors
CREATE OR REPLACE FUNCTION public.get_discoverable_profiles()
RETURNS TABLE (
  id uuid,
  user_type user_type,
  roles text[],
  display_name text,
  bio text,
  avatar_url text,
  specialization text,
  activity_name text,
  activity_description text,
  activity_category text,
  address_city text,
  hourly_rate numeric,
  -- Tutor specific fields
  subjects_taught text[],
  tutor_university text,
  tutor_degree text,
  tutor_bio text,
  tutor_hourly_rate numeric,
  price_range text,
  is_tutor_active boolean,
  created_at timestamptz
)
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT 
    p.id,
    p.user_type,
    p.roles,
    p.display_name,
    p.bio,
    p.avatar_url,
    p.specialization,
    p.activity_name,
    p.activity_description,
    p.activity_category,
    p.address_city,
    p.hourly_rate,
    -- Tutor specific fields
    p.subjects_taught,
    p.tutor_university,
    p.tutor_degree,
    p.tutor_bio,
    p.tutor_hourly_rate,
    p.price_range,
    p.is_tutor_active,
    p.created_at
  FROM public.profiles p
  WHERE p.user_type IN ('tutor', 'activity') 
     OR (p.user_type = 'student' AND p.is_tutor_active = true);
$$;

-- Grant access to the function
GRANT EXECUTE ON FUNCTION public.get_discoverable_profiles() TO anon, authenticated;

-- Create a search function for tutors by subject, name or university
CREATE OR REPLACE FUNCTION public.search_tutors(
  search_term text DEFAULT '',
  subject_filter text DEFAULT '',
  university_filter text DEFAULT ''
)
RETURNS TABLE (
  id uuid,
  display_name text,
  avatar_url text,
  subjects_taught text[],
  tutor_university text,
  tutor_degree text,
  tutor_bio text,
  tutor_hourly_rate numeric,
  price_range text,
  tutor_social_contact text,
  created_at timestamptz
)
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT 
    p.id,
    p.display_name,
    p.avatar_url,
    p.subjects_taught,
    p.tutor_university,
    p.tutor_degree,
    p.tutor_bio,
    p.tutor_hourly_rate,
    p.price_range,
    p.tutor_social_contact,
    p.created_at
  FROM public.profiles p
  WHERE p.is_tutor_active = true
    AND (
      search_term = '' OR
      LOWER(p.display_name) LIKE LOWER('%' || search_term || '%') OR
      LOWER(p.tutor_bio) LIKE LOWER('%' || search_term || '%') OR
      EXISTS (
        SELECT 1 FROM unnest(p.subjects_taught) AS subject 
        WHERE LOWER(subject) LIKE LOWER('%' || search_term || '%')
      )
    )
    AND (
      subject_filter = '' OR
      EXISTS (
        SELECT 1 FROM unnest(p.subjects_taught) AS subject 
        WHERE LOWER(subject) LIKE LOWER('%' || subject_filter || '%')
      )
    )
    AND (
      university_filter = '' OR
      LOWER(p.tutor_university) LIKE LOWER('%' || university_filter || '%')
    )
  ORDER BY p.created_at DESC;
$$;

-- Grant access to the search function
GRANT EXECUTE ON FUNCTION public.search_tutors(text, text, text) TO anon, authenticated;