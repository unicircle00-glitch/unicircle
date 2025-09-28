-- Part 3: Add helper functions using the 'official' enum value

-- Function to check if user can send global notifications
CREATE OR REPLACE FUNCTION public.can_send_global_notifications(user_id_param uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT COALESCE(can_send_global_notifications, false)
  FROM public.profiles 
  WHERE user_id = user_id_param;
$$;

-- Function to get official profiles
CREATE OR REPLACE FUNCTION public.get_official_profiles()
RETURNS TABLE(
  user_id uuid, 
  display_name text, 
  avatar_url text, 
  bio text,
  nickname text,
  followers_count integer,
  is_verified boolean
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT 
    p.user_id,
    p.display_name,
    p.avatar_url,
    p.bio,
    p.nickname,
    p.followers_count,
    p.is_verified
  FROM public.profiles p
  WHERE p.is_official = true
  AND p.user_type = 'official'
  ORDER BY p.display_name;
$$;

-- Update existing functions to work with new table name
CREATE OR REPLACE FUNCTION public.get_user_followed_profiles(user_id_param uuid)
RETURNS TABLE(
  followed_user_id uuid, 
  display_name text, 
  bio text, 
  user_type user_type,
  activity_name text,
  activity_description text, 
  activity_category text, 
  address_city text, 
  avatar_url text, 
  followers_count integer, 
  followed_at timestamp with time zone,
  is_verified boolean
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT 
    p.user_id,
    p.display_name,
    p.bio,
    p.user_type,
    p.activity_name,
    p.activity_description,
    p.activity_category,
    p.address_city,
    p.avatar_url,
    p.followers_count,
    uf.followed_at,
    p.is_verified
  FROM public.user_followers uf
  JOIN public.profiles p ON uf.activity_user_id = p.user_id
  WHERE uf.user_id = user_id_param
  AND (p.user_type = 'activity' OR p.user_type = 'official')
  ORDER BY uf.followed_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.is_following_user(user_id_param uuid, target_user_id_param uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_followers 
    WHERE user_id = user_id_param 
    AND activity_user_id = target_user_id_param
  );
$$;

CREATE OR REPLACE FUNCTION public.get_user_followers_count(target_user_id_param uuid)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT COUNT(*)::integer
  FROM public.user_followers 
  WHERE activity_user_id = target_user_id_param;
$$;