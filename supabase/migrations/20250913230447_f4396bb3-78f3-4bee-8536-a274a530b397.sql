-- Step 1: Enable Realtime on necessary tables
ALTER TABLE public.profiles REPLICA IDENTITY FULL;
ALTER TABLE public.cities REPLICA IDENTITY FULL;

-- Step 2: Add profiles to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.cities;

-- Step 3: Add normalized search columns for full-text search
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS full_name_normalized text GENERATED ALWAYS AS (
  COALESCE(
    lower(unaccent(COALESCE(display_name, '') || ' ' || COALESCE(nickname, '') || ' ' || COALESCE(first_name, '') || ' ' || COALESCE(last_name, ''))), 
    ''
  )
) STORED;

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS activity_normalized text GENERATED ALWAYS AS (
  COALESCE(lower(unaccent(COALESCE(activity_name, ''))), '')
) STORED;

-- Step 4: Create necessary indexes for optimized search
CREATE INDEX IF NOT EXISTS idx_profiles_fullname_search ON public.profiles USING gin(full_name_normalized gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_activity_search ON public.profiles USING gin(activity_normalized gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_user_type ON public.profiles (user_type);
CREATE INDEX IF NOT EXISTS idx_profiles_city ON public.profiles (address_city);
CREATE INDEX IF NOT EXISTS idx_profiles_university ON public.profiles (university);
CREATE INDEX IF NOT EXISTS idx_profiles_faculty ON public.profiles (faculty);
CREATE INDEX IF NOT EXISTS idx_profiles_roles_gin ON public.profiles USING gin(roles);
CREATE INDEX IF NOT EXISTS idx_profiles_subjects_gin ON public.profiles USING gin(subjects_taught);
CREATE INDEX IF NOT EXISTS idx_profiles_online_available ON public.profiles (offers_online_lessons) WHERE offers_online_lessons = true;
CREATE INDEX IF NOT EXISTS idx_profiles_tutor_active ON public.profiles (is_tutor_active) WHERE is_tutor_active = true;
CREATE INDEX IF NOT EXISTS idx_profiles_activity_category ON public.profiles (activity_category);

-- Step 5: Enable pg_trgm extension for trigram similarity search
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Step 6: Create universities and faculties tables for better normalization
CREATE TABLE IF NOT EXISTS public.universities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  city_id uuid REFERENCES public.cities(id),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.faculties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  university_id uuid REFERENCES public.universities(id) ON DELETE CASCADE,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(name, university_id)
);

CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category text,
  created_at timestamp with time zone DEFAULT now()
);

-- Step 7: Add RLS policies for public read access to new tables
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Universities are publicly readable" ON public.universities FOR SELECT USING (true);
CREATE POLICY "Faculties are publicly readable" ON public.faculties FOR SELECT USING (true);
CREATE POLICY "Subjects are publicly readable" ON public.subjects FOR SELECT USING (true);

-- Step 8: Enable realtime on new tables
ALTER TABLE public.universities REPLICA IDENTITY FULL;
ALTER TABLE public.faculties REPLICA IDENTITY FULL;
ALTER TABLE public.subjects REPLICA IDENTITY FULL;

ALTER PUBLICATION supabase_realtime ADD TABLE public.universities;
ALTER PUBLICATION supabase_realtime ADD TABLE public.faculties;
ALTER PUBLICATION supabase_realtime ADD TABLE public.subjects;

-- Step 9: Create function for advanced user search with privacy controls
CREATE OR REPLACE FUNCTION public.search_network_profiles(
  search_query text DEFAULT '',
  user_types text[] DEFAULT '{}',
  city_filter text DEFAULT '',
  university_filter text DEFAULT '',
  faculty_filter text DEFAULT '',
  online_only boolean DEFAULT false,
  subjects_filter text[] DEFAULT '{}',
  activity_category_filter text DEFAULT '',
  limit_count integer DEFAULT 50,
  current_user_id uuid DEFAULT NULL
)
RETURNS TABLE(
  user_id uuid,
  user_type user_type,
  display_name text,
  nickname text,
  first_name text,
  last_name text,
  avatar_url text,
  bio text,
  university text,
  faculty text,
  address_city text,
  subjects_taught text[],
  activity_name text,
  activity_category text,
  offers_online_lessons boolean,
  is_tutor_active boolean,
  is_verified boolean,
  followers_count integer,
  created_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.user_id,
    p.user_type,
    p.display_name,
    p.nickname,
    p.first_name,
    p.last_name,
    p.avatar_url,
    p.bio,
    p.university,
    p.faculty,
    p.address_city,
    p.subjects_taught,
    p.activity_name,
    p.activity_category,
    p.offers_online_lessons,
    p.is_tutor_active,
    p.is_verified,
    p.followers_count,
    p.created_at
  FROM public.profiles p
  WHERE 
    -- Exclude current user if authenticated
    (current_user_id IS NULL OR p.user_id != current_user_id)
    
    -- Search query filter (minimum 2 characters)
    AND (
      search_query = '' 
      OR length(trim(search_query)) < 2 
      OR (
        p.full_name_normalized % lower(unaccent(search_query))
        OR p.activity_normalized % lower(unaccent(search_query))
        OR p.full_name_normalized LIKE '%' || lower(unaccent(search_query)) || '%'
        OR p.activity_normalized LIKE '%' || lower(unaccent(search_query)) || '%'
      )
    )
    
    -- User types filter
    AND (
      array_length(user_types, 1) IS NULL 
      OR p.user_type = ANY(user_types::user_type[])
    )
    
    -- City filter
    AND (city_filter = '' OR p.address_city = city_filter)
    
    -- University filter
    AND (university_filter = '' OR p.university ILIKE '%' || university_filter || '%')
    
    -- Faculty filter
    AND (faculty_filter = '' OR p.faculty ILIKE '%' || faculty_filter || '%')
    
    -- Online lessons filter
    AND (NOT online_only OR p.offers_online_lessons = true)
    
    -- Subjects filter
    AND (
      array_length(subjects_filter, 1) IS NULL 
      OR p.subjects_taught && subjects_filter
    )
    
    -- Activity category filter
    AND (activity_category_filter = '' OR p.activity_category = activity_category_filter)
    
    -- Only show profiles with minimum required data
    AND (
      (p.user_type = 'activity' AND p.activity_name IS NOT NULL) OR
      (p.user_type = 'official' AND p.display_name IS NOT NULL) OR
      (p.user_type IN ('student', 'tutor') AND (p.display_name IS NOT NULL OR p.nickname IS NOT NULL))
    )
    
  ORDER BY 
    -- Prioritize exact matches
    CASE WHEN p.display_name ILIKE search_query THEN 1
         WHEN p.nickname ILIKE search_query THEN 2
         WHEN p.activity_name ILIKE search_query THEN 3
         ELSE 4 END,
    -- Then by similarity score
    similarity(p.full_name_normalized, lower(unaccent(search_query))) DESC,
    -- Finally by name
    COALESCE(p.display_name, p.nickname) ASC
    
  LIMIT limit_count;
END;
$$;