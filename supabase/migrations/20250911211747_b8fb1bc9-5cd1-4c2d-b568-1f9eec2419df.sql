-- Add 'official' type to user_type enum
ALTER TYPE user_type ADD VALUE 'official';

-- Add verification field to profiles table
ALTER TABLE public.profiles 
ADD COLUMN is_verified boolean DEFAULT false,
ADD COLUMN is_official boolean DEFAULT false,
ADD COLUMN can_send_global_notifications boolean DEFAULT false;

-- Create index for verified profiles
CREATE INDEX idx_profiles_verified ON public.profiles(is_verified) WHERE is_verified = true;
CREATE INDEX idx_profiles_official ON public.profiles(is_official) WHERE is_official = true;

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

-- Allow following official profiles (extend existing activity_followers to support official profiles)
ALTER TABLE public.activity_followers 
RENAME TO user_followers;

-- Update existing policies to work with the renamed table
DROP POLICY IF EXISTS "Activities can view their followers count" ON user_followers;
DROP POLICY IF EXISTS "Users can follow activities" ON user_followers;
DROP POLICY IF EXISTS "Users can unfollow activities" ON user_followers;
DROP POLICY IF EXISTS "Users can view their own follows" ON user_followers;

-- Create new policies for user_followers table (supports both activities and official profiles)
CREATE POLICY "Followable users can view their followers count" 
ON public.user_followers 
FOR SELECT 
USING (
  auth.uid() = activity_user_id AND 
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = user_followers.activity_user_id 
    AND (user_type = 'activity' OR user_type = 'official')
  )
);

CREATE POLICY "Users can follow activities and official profiles" 
ON public.user_followers 
FOR INSERT 
WITH CHECK (
  auth.uid() = user_id AND 
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = user_followers.activity_user_id 
    AND (user_type = 'activity' OR user_type = 'official')
  )
);

CREATE POLICY "Users can unfollow activities and official profiles" 
ON public.user_followers 
FOR DELETE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own follows" 
ON public.user_followers 
FOR SELECT 
USING (auth.uid() = user_id);

-- Create global notifications table
CREATE TABLE public.global_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  notification_type text DEFAULT 'announcement',
  data jsonb DEFAULT '{}',
  target_audience jsonb DEFAULT '{"all": true}', -- Can target specific user types
  is_active boolean DEFAULT true,
  scheduled_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on global_notifications
ALTER TABLE public.global_notifications ENABLE ROW LEVEL SECURITY;

-- Policies for global notifications
CREATE POLICY "Official users can create global notifications" 
ON public.global_notifications 
FOR INSERT 
WITH CHECK (
  auth.uid() = sender_id AND 
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() 
    AND can_send_global_notifications = true
  )
);

CREATE POLICY "Official users can manage their global notifications" 
ON public.global_notifications 
FOR ALL 
USING (
  auth.uid() = sender_id AND 
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() 
    AND can_send_global_notifications = true
  )
);

CREATE POLICY "All users can view active global notifications" 
ON public.global_notifications 
FOR SELECT 
USING (
  is_active = true AND 
  (scheduled_at IS NULL OR scheduled_at <= now())
);

-- Update the function names in existing code
DROP FUNCTION IF EXISTS public.update_activity_followers_count();

CREATE OR REPLACE FUNCTION public.update_user_followers_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Increment followers count
    UPDATE public.profiles 
    SET followers_count = followers_count + 1
    WHERE user_id = NEW.activity_user_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Decrement followers count
    UPDATE public.profiles 
    SET followers_count = GREATEST(followers_count - 1, 0)
    WHERE user_id = OLD.activity_user_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- Update trigger name
DROP TRIGGER IF EXISTS update_activity_followers_count_trigger ON user_followers;
CREATE TRIGGER update_user_followers_count_trigger
  AFTER INSERT OR DELETE ON public.user_followers
  FOR EACH ROW EXECUTE FUNCTION public.update_user_followers_count();

-- Update existing functions to work with new table name
DROP FUNCTION IF EXISTS public.get_user_followed_activities(uuid);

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

DROP FUNCTION IF EXISTS public.is_following_activity(uuid, uuid);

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

DROP FUNCTION IF EXISTS public.get_activity_followers_count(uuid);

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