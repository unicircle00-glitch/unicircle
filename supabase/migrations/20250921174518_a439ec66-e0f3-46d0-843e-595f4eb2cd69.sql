-- Update the notification email trigger to respect preferences and use queue
CREATE OR REPLACE FUNCTION public.send_notification_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  user_email TEXT;
  user_name TEXT;
  email_enabled BOOLEAN := false;
  email_subject TEXT;
  base_url TEXT := 'https://unicircle.it';
  action_url TEXT;
  event_title TEXT;
  event_id TEXT;
  organizer_name TEXT;
  activity_name TEXT;
  template_name TEXT := 'notification';
  template_data JSONB;
  email_event_id UUID;
BEGIN
  -- Get user email from auth.users and name/preferences from profiles
  SELECT 
    au.email as email,
    COALESCE(p.display_name, p.nickname, p.first_name, 'Utente') as name,
    COALESCE(
      CASE 
        WHEN NEW.type IN ('event_hosting_approved', 'event_hosting_rejected', 'hosting_approved', 'hosting_rejected', 'event_participation_request', 'event_approved', 'event_rejected') 
        THEN p.email_event_notifications
        WHEN NEW.type IN ('new_message', 'group_chat_added') 
        THEN p.email_chat_notifications
        WHEN NEW.type IN ('official_announcement') 
        THEN p.email_official_announcements
        ELSE p.email_notifications_enabled
      END, 
      true
    ) as notifications_enabled
  INTO user_email, user_name, email_enabled
  FROM auth.users au
  LEFT JOIN public.profiles p ON au.id = p.user_id
  WHERE au.id = NEW.user_id;
  
  -- Only proceed if user has email and notifications enabled for this type
  IF user_email IS NULL OR email_enabled = false THEN
    RETURN NEW;
  END IF;
  
  -- Extract data from notification for context
  event_id := NEW.data->>'event_id';
  event_title := NEW.data->>'event_title';
  organizer_name := NEW.data->>'organizer_name';
  activity_name := NEW.data->>'activity_name';
  
  -- Generate subject and action URL based on notification type
  CASE NEW.type
    WHEN 'event_hosting_approved', 'hosting_approved' THEN
      email_subject := 'Richiesta approvata: ' || COALESCE(event_title, 'Il tuo evento');
      action_url := base_url || CASE WHEN event_id IS NOT NULL THEN '/evento/' || event_id ELSE '/my-events' END;
      
    WHEN 'event_hosting_rejected', 'hosting_rejected' THEN
      email_subject := 'Richiesta non approvata: ' || COALESCE(event_title, 'Il tuo evento');
      action_url := base_url || '/my-events';
      
    WHEN 'event_participation_request' THEN
      email_subject := 'Nuova richiesta di iscrizione: ' || COALESCE(event_title, 'Il tuo evento');
      action_url := base_url || CASE WHEN event_id IS NOT NULL THEN '/evento/' || event_id ELSE '/my-events' END;
      
    WHEN 'group_chat_added' THEN
      email_subject := 'Aggiunto alla chat: ' || COALESCE(event_title, 'Gruppo');
      action_url := base_url || CASE WHEN event_id IS NOT NULL THEN '/evento/' || event_id ELSE '/conversazioni' END;
      
    WHEN 'friendship_request' THEN
      email_subject := 'Nuova richiesta di connessione';
      action_url := base_url || '/friends';
      
    WHEN 'friendship_accepted' THEN
      email_subject := 'Richiesta di connessione accettata';
      action_url := base_url || '/friends';
      
    WHEN 'official_announcement' THEN
      email_subject := 'Nuova comunicazione ufficiale';
      action_url := base_url || '/official-profiles';
      
    WHEN 'new_message' THEN
      email_subject := 'Nuovo messaggio ricevuto';
      action_url := base_url || '/conversazioni';
      
    WHEN 'event_approved' THEN
      email_subject := 'Evento approvato: ' || COALESCE(event_title, 'Il tuo evento');
      action_url := base_url || CASE WHEN event_id IS NOT NULL THEN '/evento/' || event_id ELSE '/my-events' END;
      
    WHEN 'event_rejected' THEN
      email_subject := 'Evento non approvato: ' || COALESCE(event_title, 'Il tuo evento');
      action_url := base_url || '/my-events';
      
    ELSE
      email_subject := NEW.title;
      action_url := base_url;
  END CASE;
  
  -- Prepare template data
  template_data := jsonb_build_object(
    'user_name', user_name,
    'title', NEW.title,
    'message', NEW.message,
    'action_url', action_url,
    'event_title', event_title,
    'event_id', event_id,
    'organizer_name', organizer_name,
    'activity_name', activity_name
  );
  
  -- Create email event record
  INSERT INTO public.email_events (
    user_id,
    email_address,
    subject,
    email_type,
    template_name,
    notification_id,
    status,
    template_data,
    retry_count,
    max_retries
  ) VALUES (
    NEW.user_id,
    user_email,
    email_subject,
    'notification',
    template_name,
    NEW.id,
    'pending',
    template_data,
    0,
    3
  ) RETURNING id INTO email_event_id;
  
  -- Add to email queue for immediate processing
  INSERT INTO public.email_queue (
    email_event_id,
    scheduled_for
  ) VALUES (
    email_event_id,
    now()
  );
  
  RETURN NEW;
END;
$function$;