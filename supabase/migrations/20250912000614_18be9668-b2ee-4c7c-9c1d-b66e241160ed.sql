-- Function to notify followers when an official profile creates a new event
CREATE OR REPLACE FUNCTION public.notify_followers_on_official_event()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public' 
AS $$
DECLARE
  profile_name TEXT;
  is_official_user BOOLEAN DEFAULT FALSE;
BEGIN
  -- Check if the event creator is an official profile
  SELECT display_name, is_official INTO profile_name, is_official_user
  FROM public.profiles 
  WHERE user_id = NEW.user_id
  AND is_official = true 
  AND user_type = 'official';
  
  -- Only create notifications if it's an official profile
  IF is_official_user THEN
    -- Create notification for all followers
    INSERT INTO public.notifications (user_id, type, title, message, data)
    SELECT 
      uf.user_id,
      'official_event',
      'Nuovo evento ufficiale',
      format('📅 %s ha pubblicato un nuovo evento: %s', 
             COALESCE(profile_name, 'Profilo Ufficiale'), 
             NEW.title),
      jsonb_build_object(
        'event_id', NEW.id,
        'official_profile_id', NEW.user_id,
        'profile_name', profile_name,
        'event_title', NEW.title,
        'event_date', NEW.start_date
      )
    FROM public.user_followers uf
    WHERE uf.activity_user_id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for official events
DROP TRIGGER IF EXISTS trigger_notify_followers_on_official_event ON public.events;
CREATE TRIGGER trigger_notify_followers_on_official_event
  AFTER INSERT ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_followers_on_official_event();

-- Ensure the announcement trigger exists (in case it's missing)
DROP TRIGGER IF EXISTS trigger_notify_followers_on_announcement ON public.official_announcements;
CREATE TRIGGER trigger_notify_followers_on_announcement
  AFTER INSERT ON public.official_announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_followers_on_announcement();