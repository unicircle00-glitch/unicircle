-- Create a function to send notification emails automatically
CREATE OR REPLACE FUNCTION public.send_notification_email()
RETURNS TRIGGER AS $$
DECLARE
  user_email TEXT;
  user_name TEXT;
  email_enabled BOOLEAN := false;
BEGIN
  -- Get user email and name from profiles
  SELECT 
    COALESCE(p.email, au.email) as email,
    COALESCE(p.display_name, p.nickname, 'Utente') as name,
    COALESCE(p.email_notifications_enabled, false) as notifications_enabled
  INTO user_email, user_name, email_enabled
  FROM auth.users au
  LEFT JOIN public.profiles p ON au.id = p.user_id
  WHERE au.id = NEW.user_id;
  
  -- Only send email if user has email and notifications enabled
  IF user_email IS NOT NULL AND email_enabled = true THEN
    -- Call the send-email edge function asynchronously
    PERFORM
      net.http_post(
        url := 'https://hxqzngwzjnfwvarjjtkx.supabase.co/functions/v1/send-email',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4cXpuZ3d6am5md3ZhcmpqdGt4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczNjE0MTEsImV4cCI6MjA3MjkzNzQxMX0.na4X6kFWxVeb7Qjulp2hyi3CF6TfyZSJntxdmtLEOaw'
        ),
        body := jsonb_build_object(
          'to', user_email,
          'subject', NEW.title,
          'html', format('
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: linear-gradient(135deg, #667eea 0%%, #764ba2 100%%); color: white; padding: 20px; text-align: center;">
                <h1 style="margin: 0; font-size: 24px;">UniCircle</h1>
              </div>
              <div style="padding: 30px 20px; background: #f8f9fa;">
                <h2 style="color: #333; margin-bottom: 20px;">%s</h2>
                <p style="color: #666; font-size: 16px; line-height: 1.6;">Ciao %s,</p>
                <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea; margin: 20px 0;">
                  <p style="color: #333; margin: 0; font-size: 16px;">%s</p>
                </div>
                <p style="color: #666; font-size: 14px; margin-top: 30px;">
                  Accedi a <a href="https://unicircle.app" style="color: #667eea; text-decoration: none;">UniCircle</a> per vedere tutti i dettagli.
                </p>
              </div>
              <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
                <p style="margin: 0;">Ricevi questa email perché hai abilitato le notifiche via email su UniCircle.</p>
                <p style="margin: 5px 0 0 0;">Per disabilitarle, vai nelle impostazioni del tuo profilo.</p>
              </div>
            </div>
          ', NEW.title, user_name, NEW.message)
        )
      );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to send emails when notifications are inserted
DROP TRIGGER IF EXISTS send_notification_email_trigger ON public.notifications;

CREATE TRIGGER send_notification_email_trigger
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.send_notification_email();

-- Add email preferences to profiles table if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' 
    AND column_name = 'email_notifications_enabled'
    AND table_schema = 'public'
  ) THEN
    ALTER TABLE public.profiles 
    ADD COLUMN email_notifications_enabled BOOLEAN DEFAULT true;
  END IF;
END $$;