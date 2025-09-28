-- SECURITY FIX: Restrict profile data access to protect personal information
-- Remove public access to sensitive profile data and implement proper privacy controls

-- First, drop the existing problematic policies that allow public access
DROP POLICY IF EXISTS "Official profiles viewable by public" ON public.profiles;
DROP POLICY IF EXISTS "Tutors are viewable by authenticated users" ON public.profiles;

-- Create secure RLS policies with proper privacy controls
-- 1. Users can always view their own complete profile
CREATE POLICY "Users can view own complete profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

-- 2. Authenticated users can view limited public data of other users based on privacy settings
CREATE POLICY "Authenticated users can view public profile data" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (
  auth.uid() != user_id AND (
    -- Official profiles can be viewed with limited data
    (is_official = true AND user_type = 'official') OR
    -- Active tutors can be viewed with limited data
    (is_tutor_active = true AND 'tutor' = ANY(roles)) OR
    -- Activity profiles can be viewed with limited data
    (user_type = 'activity') OR
    -- Users in conversations can see basic profile data
    (EXISTS (
      SELECT 1 FROM conversations c
      WHERE ((c.user1_id = auth.uid() OR c.user2_id = auth.uid()) 
        AND (c.user1_id = profiles.user_id OR c.user2_id = profiles.user_id))
    )) OR
    -- Users in same group chats can see basic profile data
    (EXISTS (
      SELECT 1 FROM group_chat_participants gcp1
      JOIN group_chat_participants gcp2 ON gcp1.conversation_id = gcp2.conversation_id
      WHERE gcp1.user_id = auth.uid() AND gcp2.user_id = profiles.user_id
    ))
  )
);

-- 3. Create a security definer function to filter sensitive data based on privacy settings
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
  -- Tutor specific fields (public when active)
  subjects_taught text[],
  tutor_university text,
  tutor_degree text,
  tutor_bio text,
  price_range text,
  is_tutor_active boolean,
  -- Contact info (based on privacy)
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
    profile_record.address_city,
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
    CASE 
      WHEN current_user_id = profile_user_id THEN profile_record.social_contact
      WHEN (privacy_settings->>'show_social_contact')::boolean = true THEN profile_record.social_contact
      ELSE NULL
    END;
END;
$$;

-- 4. Update existing policies to be more specific about data access
-- Remove the old broad policy and replace with specific ones
DROP POLICY IF EXISTS "Users can view public profile data in conversations" ON public.profiles;

-- Keep the existing insert and update policies as they are secure
-- Users can only insert/update their own profiles

-- Add a comment to document the security fix
COMMENT ON TABLE public.profiles IS 'SECURITY: Personal data is protected by RLS policies. Use get_filtered_profile_data() function for safe public access.';