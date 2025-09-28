-- SECURITY: Simplify profiles RLS and strictly protect contact fields

-- 1) Create helper function to determine legitimate relationship
CREATE OR REPLACE FUNCTION public.user_can_view_profile(target_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current uuid := auth.uid();
  has_direct boolean;
  has_group boolean;
BEGIN
  IF current IS NULL THEN
    RETURN false;
  END IF;

  IF current = target_user_id THEN
    RETURN true;
  END IF;

  -- Direct conversation exists
  SELECT EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.conversation_type = 'direct'
      AND ((c.user1_id = current AND c.user2_id = target_user_id)
        OR (c.user2_id = current AND c.user1_id = target_user_id))
  ) INTO has_direct;

  IF has_direct THEN
    RETURN true;
  END IF;

  -- Same active group chat
  SELECT EXISTS (
    SELECT 1
    FROM public.group_chat_participants g1
    JOIN public.group_chat_participants g2 ON g1.conversation_id = g2.conversation_id
    JOIN public.conversations c ON c.id = g1.conversation_id AND c.conversation_type = 'group' AND c.is_active = true
    WHERE g1.user_id = current AND g2.user_id = target_user_id
  ) INTO has_group;

  RETURN has_group;
END;
$$;

-- 2) Reset SELECT policies to two simple rules
-- Drop all existing SELECT policies first
DROP POLICY IF EXISTS "Authenticated users can view public profile data" ON public.profiles;
DROP POLICY IF EXISTS "Users can view public profile data in conversations" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own complete profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_related" ON public.profiles;

-- Own profile: full access
CREATE POLICY "profiles_select_own" 
ON public.profiles
FOR SELECT
USING (auth.uid() = user_id);

-- Others: only if a legitimate relationship exists
CREATE POLICY "profiles_select_related" 
ON public.profiles
FOR SELECT TO authenticated
USING (public.user_can_view_profile(user_id));

-- 3) Drop and recreate the public tutors function with new signature
DROP FUNCTION IF EXISTS public.get_public_tutors();

CREATE OR REPLACE FUNCTION public.get_public_tutors()
RETURNS TABLE(
  user_id uuid,
  display_name text,
  avatar_url text,
  subjects_taught text[],
  tutor_university text,
  tutor_degree text,
  tutor_bio text,
  price_range text,
  address_city text,
  tutor_hourly_rate numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.user_id,
    COALESCE(p.display_name, p.nickname, 'Tutor') as display_name,
    p.avatar_url,
    p.subjects_taught,
    p.tutor_university,
    p.tutor_degree,
    p.tutor_bio,
    p.price_range,
    p.address_city,
    p.tutor_hourly_rate
  FROM public.profiles p
  WHERE p.is_tutor_active = true
  AND 'tutor' = ANY(p.roles)
  ORDER BY p.display_name NULLS LAST;
$$;

COMMENT ON FUNCTION public.user_can_view_profile(uuid) IS 'Returns true if the current user has a legitimate relationship (direct conversation or same active group chat) with the target user.';
COMMENT ON FUNCTION public.get_public_tutors() IS 'Public, privacy-safe list of active tutors without exposing contact fields.';