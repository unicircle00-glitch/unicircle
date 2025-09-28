-- Create table for activity followers
CREATE TABLE public.activity_followers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  activity_user_id uuid NOT NULL,
  followed_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, activity_user_id)
);

-- Enable RLS on activity_followers
ALTER TABLE public.activity_followers ENABLE ROW LEVEL SECURITY;

-- Create policies for activity_followers
CREATE POLICY "Users can view their own follows" 
ON public.activity_followers
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Activities can view their followers count" 
ON public.activity_followers
FOR SELECT 
USING (auth.uid() = activity_user_id);

CREATE POLICY "Users can follow activities" 
ON public.activity_followers
FOR INSERT 
WITH CHECK (
  auth.uid() = user_id AND
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = activity_followers.activity_user_id 
    AND user_type = 'activity'
  )
);

CREATE POLICY "Users can unfollow activities" 
ON public.activity_followers
FOR DELETE 
USING (auth.uid() = user_id);

-- Add followers count to profiles table for caching
ALTER TABLE public.profiles 
ADD COLUMN followers_count integer DEFAULT 0;

-- Function to update followers count
CREATE OR REPLACE FUNCTION public.update_activity_followers_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
$function$;

-- Create trigger to maintain followers count
CREATE TRIGGER activity_followers_count_trigger
  AFTER INSERT OR DELETE ON public.activity_followers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_activity_followers_count();

-- Function to get user's followed activities
CREATE OR REPLACE FUNCTION public.get_user_followed_activities(user_id_param uuid)
RETURNS TABLE(
  activity_id uuid,
  activity_name text,
  activity_description text,
  activity_category text,
  address_city text,
  avatar_url text,
  followers_count integer,
  followed_at timestamp with time zone
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT 
    p.user_id,
    p.activity_name,
    p.activity_description,
    p.activity_category,
    p.address_city,
    p.avatar_url,
    p.followers_count,
    af.followed_at
  FROM public.activity_followers af
  JOIN public.profiles p ON af.activity_user_id = p.user_id
  WHERE af.user_id = user_id_param
  AND p.user_type = 'activity'
  ORDER BY af.followed_at DESC;
$function$;

-- Function to check if user follows activity
CREATE OR REPLACE FUNCTION public.is_following_activity(user_id_param uuid, activity_user_id_param uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.activity_followers 
    WHERE user_id = user_id_param 
    AND activity_user_id = activity_user_id_param
  );
$function$;

-- Function to get activity followers count
CREATE OR REPLACE FUNCTION public.get_activity_followers_count(activity_user_id_param uuid)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COUNT(*)::integer
  FROM public.activity_followers 
  WHERE activity_user_id = activity_user_id_param;
$function$;