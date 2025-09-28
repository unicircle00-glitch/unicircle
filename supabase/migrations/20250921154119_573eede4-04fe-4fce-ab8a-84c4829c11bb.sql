-- Drop existing function and trigger
DROP TRIGGER IF EXISTS send_notification_email_trigger ON public.notifications;
DROP FUNCTION IF EXISTS public.send_notification_email();

-- Create improved function that calls edge function correctly
CREATE OR REPLACE FUNCTION public.send_notification_email()
RETURNS TRIGGER AS $$
DECLARE
  user_email TEXT;
  user_name TEXT;
  email_enabled BOOLEAN := false;
  email_subject TEXT;
  email_html TEXT;
  base_url TEXT := 'https://f48edc8e-d33e-4c87-b2f7-461a12b60ff6.lovableproject.com';
  action_url TEXT;
  event_title TEXT;
  event_id TEXT;
  organizer_name TEXT;
  activity_name TEXT;
  api_key TEXT;
BEGIN
  -- Get user email from auth.users and name from profiles
  SELECT 
    au.email as email,
    COALESCE(p.display_name, p.nickname, p.first_name, 'Utente') as name,
    COALESCE(p.email_notifications_enabled, true) as notifications_enabled
  INTO user_email, user_name, email_enabled
  FROM auth.users au
  LEFT JOIN public.profiles p ON au.id = p.user_id
  WHERE au.id = NEW.user_id;
  
  -- Only send email if user has email and notifications enabled
  IF user_email IS NOT NULL AND email_enabled = true THEN
    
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
    
    -- Generate HTML email template
    email_html := '<div style="font-family: -apple-system, BlinkMacSystemFont, ''Segoe UI'', Roboto, ''Helvetica Neue'', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center;">
        <img src="' || base_url || '/unicircle-logo.png" alt="UniCircle" style="height: 40px; margin-bottom: 10px;" />
        <h1 style="margin: 0; font-size: 28px; font-weight: 600;">UniCircle</h1>
        <p style="margin: 10px 0 0 0; opacity: 0.9; font-size: 16px;">La tua community universitaria</p>
      </div>
      
      <!-- Content -->
      <div style="padding: 40px 30px; background: #f8f9fa;">
        <div style="background: white; padding: 30px; border-radius: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h2 style="color: #333; margin: 0 0 20px 0; font-size: 24px; font-weight: 600;">' || NEW.title || '</h2>
          
          <p style="color: #666; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">Ciao ' || user_name || ',</p>
          
          <div style="background: #f0f7ff; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea; margin: 20px 0;">
            <p style="color: #333; margin: 0; font-size: 16px; line-height: 1.6;">' || NEW.message || '</p>
          </div>';
    
    -- Add specific context based on notification type
    IF NEW.type IN ('event_hosting_approved', 'event_hosting_rejected', 'hosting_approved', 'hosting_rejected') AND event_title IS NOT NULL THEN
      email_html := email_html || '
          <div style="margin: 20px 0;">
            <p style="color: #666; margin: 5px 0;"><strong>Evento:</strong> ' || event_title || '</p>
          </div>';
    END IF;
    
    IF organizer_name IS NOT NULL THEN
      email_html := email_html || '
          <div style="margin: 20px 0;">
            <p style="color: #666; margin: 5px 0;"><strong>Organizzatore:</strong> ' || organizer_name || '</p>
          </div>';
    END IF;
    
    IF activity_name IS NOT NULL THEN
      email_html := email_html || '
          <div style="margin: 20px 0;">
            <p style="color: #666; margin: 5px 0;"><strong>Attività:</strong> ' || activity_name || '</p>
          </div>';
    END IF;
    
    -- Add action button
    email_html := email_html || '
          <div style="text-align: center; margin: 30px 0;">
            <a href="' || action_url || '" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; padding: 15px 30px; border-radius: 8px; font-weight: 600; font-size: 16px; transition: transform 0.2s;">
              Vai su UniCircle
            </a>
          </div>
        </div>
      </div>
      
      <!-- Footer -->
      <div style="background: #333; color: #999; padding: 30px 20px; text-align: center;">
        <p style="margin: 0 0 10px 0; font-size: 14px;">Hai ricevuto questa email perché sei iscritto alle notifiche di UniCircle.</p>
        <p style="margin: 0; font-size: 12px;">
          <a href="' || base_url || '/profile" style="color: #667eea; text-decoration: none;">Gestisci le tue preferenze</a> | 
          <a href="' || base_url || '" style="color: #667eea; text-decoration: none;">Visita UniCircle</a>
        </p>
      </div>
    </div>';
    
    -- Send email using supabase.functions.invoke instead of direct HTTP call
    PERFORM supabase.functions.invoke('send-email', jsonb_build_object(
      'to', user_email,
      'subject', email_subject,
      'html', email_html,
      'from', 'UniCircle <noreply@unicircle.app>'
    ));
    
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to send email on notification insert
CREATE TRIGGER send_notification_email_trigger
  AFTER INSERT ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.send_notification_email();