-- Fix JSON syntax error in send_notification_email function
CREATE OR REPLACE FUNCTION public.send_notification_email()
RETURNS TRIGGER AS $$
DECLARE
  user_email TEXT;
  user_name TEXT;
  email_enabled BOOLEAN := false;
BEGIN
  -- Get user email from auth.users and name from profiles
  SELECT 
    au.email as email,
    COALESCE(p.display_name, p.nickname, 'Utente') as name,
    COALESCE(p.email_notifications_enabled, true) as notifications_enabled
  INTO user_email, user_name, email_enabled
  FROM auth.users au
  LEFT JOIN public.profiles p ON au.id = p.user_id
  WHERE au.id = NEW.user_id;
  
  -- Only send email if user has email and notifications enabled
  IF user_email IS NOT NULL AND email_enabled = true THEN
    -- Call the send-email edge function asynchronously with proper JSON syntax
    PERFORM net.http_post(
      url := 'https://hxqzngwzjnfwvarjjtkx.supabase.co/functions/v1/send-email',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.jwt_token', true)
      ),
      body := jsonb_build_object(
        'to', user_email,
        'subject', NEW.title,
        'html', '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">UniCircle</h1>
          </div>
          <div style="padding: 30px 20px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">' || NEW.title || '</h2>
            <p style="color: #666; font-size: 16px; line-height: 1.6;">Ciao ' || user_name || ',</p>
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="color: #333;">' || NEW.message || '</p>
            </div>
          </div>
          <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
            <p style="margin: 0;">Questa notifica è stata inviata da UniCircle.</p>
          </div>
        </div>'
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public';