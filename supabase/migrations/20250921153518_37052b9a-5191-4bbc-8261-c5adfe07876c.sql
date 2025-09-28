-- Enable HTTP extension for making API calls
CREATE EXTENSION IF NOT EXISTS http;

-- Create trigger to send email notifications when a notification is inserted
DROP TRIGGER IF EXISTS send_email_on_notification ON public.notifications;
CREATE TRIGGER send_email_on_notification
  AFTER INSERT ON public.notifications
  FOR EACH ROW 
  EXECUTE FUNCTION public.send_notification_email();