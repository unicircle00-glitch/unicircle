-- Part 2: Fix dependency issues and complete migration

-- First remove the old trigger to avoid dependency conflicts
DROP TRIGGER IF EXISTS activity_followers_count_trigger ON user_followers;

-- Now we can safely drop the old function
DROP FUNCTION IF EXISTS public.update_activity_followers_count();

-- Add RLS policies for global_notifications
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

-- Update policies for the renamed user_followers table
DROP POLICY IF EXISTS "Activities can view their followers count" ON user_followers;
DROP POLICY IF EXISTS "Users can follow activities" ON user_followers;
DROP POLICY IF EXISTS "Users can unfollow activities" ON user_followers;
DROP POLICY IF EXISTS "Users can view their own follows" ON user_followers;

-- Create new policies for user_followers table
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

-- Create new function for user followers count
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

-- Create new trigger with updated name
CREATE TRIGGER update_user_followers_count_trigger
  AFTER INSERT OR DELETE ON public.user_followers
  FOR EACH ROW EXECUTE FUNCTION public.update_user_followers_count();