-- Create table for official announcements/communications
CREATE TABLE public.official_announcements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  announcement_type TEXT NOT NULL DEFAULT 'general',
  image_url TEXT,
  link_url TEXT,
  link_title TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.official_announcements ENABLE ROW LEVEL SECURITY;

-- Create policies for official announcements
CREATE POLICY "Official profiles can manage their announcements"
ON public.official_announcements
FOR ALL
USING (
  auth.uid() = user_id 
  AND EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = auth.uid() 
    AND p.is_official = true 
    AND p.user_type = 'official'
  )
);

CREATE POLICY "Anyone can view active announcements from official profiles"
ON public.official_announcements
FOR SELECT
USING (
  is_active = true 
  AND EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = official_announcements.user_id 
    AND p.is_official = true 
    AND p.user_type = 'official'
  )
);

-- Add trigger for updated_at
CREATE TRIGGER update_official_announcements_updated_at
  BEFORE UPDATE ON public.official_announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to get official announcements for a profile
CREATE OR REPLACE FUNCTION public.get_official_announcements(profile_user_id uuid)
RETURNS TABLE(
  id uuid,
  title text,
  message text,
  announcement_type text,
  image_url text,
  link_url text,
  link_title text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    oa.id,
    oa.title,
    oa.message,
    oa.announcement_type,
    oa.image_url,
    oa.link_url,
    oa.link_title,
    oa.created_at,
    oa.updated_at
  FROM public.official_announcements oa
  WHERE oa.user_id = profile_user_id
  AND oa.is_active = true
  ORDER BY oa.created_at DESC;
$$;

-- Create function to notify followers when new announcement is created
CREATE OR REPLACE FUNCTION public.notify_followers_on_announcement()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  profile_name TEXT;
BEGIN
  -- Get profile display name
  SELECT display_name INTO profile_name
  FROM public.profiles 
  WHERE user_id = NEW.user_id;
  
  -- Create notification for all followers
  INSERT INTO public.notifications (user_id, type, title, message, data)
  SELECT 
    uf.user_id,
    'official_announcement',
    'Nuova comunicazione ufficiale',
    format('📢 %s ha pubblicato una nuova comunicazione: %s', 
           COALESCE(profile_name, 'Profilo Ufficiale'), 
           NEW.title),
    jsonb_build_object(
      'announcement_id', NEW.id,
      'official_profile_id', NEW.user_id,
      'profile_name', profile_name
    )
  FROM public.user_followers uf
  WHERE uf.activity_user_id = NEW.user_id;
  
  RETURN NEW;
END;
$$;

-- Create trigger for announcement notifications
CREATE TRIGGER notify_followers_on_new_announcement
  AFTER INSERT ON public.official_announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_followers_on_announcement();