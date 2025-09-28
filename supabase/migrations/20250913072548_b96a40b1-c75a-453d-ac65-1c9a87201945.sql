-- SECURITY: Fix get_public_tutors return type and simplify RLS

-- 1) Drop existing function to allow return type change
DROP FUNCTION IF EXISTS public.get_public_tutors();

-- 2) Create helper function for legitimate relationship checking
CREATE OR REPLACE FUNCTION public.user_can_view_profile(target_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current uuid := auth.uid();
BEGIN
  IF current IS NULL THEN
    RETURN false;
  END IF;

  IF current = target_user_id THEN
    RETURN true;
  END IF;

  -- Check if users have legitimate relationship via conversations or group chats
  RETURN EXISTS (
    -- Direct conversation
    SELECT 1 FROM public.conversations c
    WHERE c.conversation_type = 'direct'
      AND ((c.user1_id = current AND c.user2_id = target_user_id)
        OR (c.user2_id = current AND c.user1_id = target_user_id))
  ) OR EXISTS (
    -- Same active group chat
    SELECT 1
    FROM public.group_chat_participants g1
    JOIN public.group_chat_participants g2 ON g1.conversation_id = g2.conversation_id
    JOIN public.conversations c ON c.id = g1.conversation_id 
    WHERE c.conversation_type = 'group' AND c.is_active = true
      AND g1.user_id = current AND g2.user_id = target_user_id
  );
END;
$$;

-- 3) Simplify SELECT policies to two clear rules
DROP POLICY IF EXISTS "Authenticated users can view public profile data" ON public.profiles;
DROP POLICY IF EXISTS "Users can view public profile data in conversations" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own complete profile" ON public.profiles;

-- Own profile: full access
CREATE POLICY "profiles_select_own" 
ON public.profiles
FOR SELECT
USING (auth.uid() = user_id);

-- Others: only if legitimate relationship exists
CREATE POLICY "profiles_select_related" 
ON public.profiles
FOR SELECT TO authenticated
USING (public.user_can_view_profile(user_id));

-- 4) Recreate public tutors function with hourly rate
CREATE FUNCTION public.get_public_tutors()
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

COMMENT ON FUNCTION public.user_can_view_profile(uuid) IS 'Returns true if current user has legitimate relationship with target user.';
COMMENT ON FUNCTION public.get_public_tutors() IS 'Public, privacy-safe list of active tutors without exposing sensitive contact fields.';