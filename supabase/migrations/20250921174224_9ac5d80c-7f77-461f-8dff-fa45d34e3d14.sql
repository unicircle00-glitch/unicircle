-- Create email events table for tracking email status
CREATE TABLE public.email_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email_address TEXT NOT NULL,
  subject TEXT NOT NULL,
  email_type TEXT NOT NULL, -- 'notification', 'auth', 'welcome', etc.
  template_name TEXT,
  notification_id UUID REFERENCES public.notifications(id) ON DELETE CASCADE,
  resend_message_id TEXT, -- ID from Resend API
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'sent', 'delivered', 'bounced', 'complained', 'opened', 'clicked', 'failed', 'suppressed'
  failure_reason TEXT,
  sent_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  opened_at TIMESTAMP WITH TIME ZONE,
  clicked_at TIMESTAMP WITH TIME ZONE,
  retry_count INTEGER NOT NULL DEFAULT 0,
  max_retries INTEGER NOT NULL DEFAULT 3,
  next_retry_at TIMESTAMP WITH TIME ZONE,
  template_data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_email_events_user_id ON public.email_events(user_id);
CREATE INDEX idx_email_events_status ON public.email_events(status);
CREATE INDEX idx_email_events_notification_id ON public.email_events(notification_id);
CREATE INDEX idx_email_events_next_retry ON public.email_events(next_retry_at) WHERE status = 'pending' AND retry_count < max_retries;
CREATE INDEX idx_email_events_resend_id ON public.email_events(resend_message_id) WHERE resend_message_id IS NOT NULL;

-- Enable RLS
ALTER TABLE public.email_events ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own email events" 
ON public.email_events 
FOR SELECT 
USING (auth.uid() = user_id);

-- Create email queue table for retry mechanism
CREATE TABLE public.email_queue (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email_event_id UUID NOT NULL REFERENCES public.email_events(id) ON DELETE CASCADE,
  scheduled_for TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  processing BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for queue processing
CREATE INDEX idx_email_queue_scheduled ON public.email_queue(scheduled_for) WHERE processing = false;

-- Enable RLS
ALTER TABLE public.email_queue ENABLE ROW LEVEL SECURITY;

-- Admin only access to queue
CREATE POLICY "Only admins can access email queue" 
ON public.email_queue 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND can_send_global_notifications = true
  )
);

-- Create email suppressions table for bounced/complained emails
CREATE TABLE public.email_suppressions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email_address TEXT NOT NULL UNIQUE,
  suppression_type TEXT NOT NULL, -- 'bounce', 'complaint', 'manual'
  reason TEXT,
  suppressed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index
CREATE INDEX idx_email_suppressions_email ON public.email_suppressions(email_address);

-- Enable RLS
ALTER TABLE public.email_suppressions ENABLE ROW LEVEL SECURITY;

-- Admin only access
CREATE POLICY "Only admins can access email suppressions" 
ON public.email_suppressions 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND can_send_global_notifications = true
  )
);

-- Create trigger to update email_events updated_at
CREATE OR REPLACE FUNCTION public.update_email_events_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_email_events_updated_at
BEFORE UPDATE ON public.email_events
FOR EACH ROW
EXECUTE FUNCTION public.update_email_events_updated_at_column();

-- Add email preferences columns to profiles if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'email_event_notifications') THEN
    ALTER TABLE public.profiles ADD COLUMN email_event_notifications BOOLEAN DEFAULT true;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'email_chat_notifications') THEN
    ALTER TABLE public.profiles ADD COLUMN email_chat_notifications BOOLEAN DEFAULT false;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'email_official_announcements') THEN
    ALTER TABLE public.profiles ADD COLUMN email_official_announcements BOOLEAN DEFAULT true;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'email_marketing') THEN
    ALTER TABLE public.profiles ADD COLUMN email_marketing BOOLEAN DEFAULT false;
  END IF;
END $$;