-- Create moderation logs table
CREATE TABLE public.moderation_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  content_type TEXT NOT NULL, -- 'text', 'image'
  content_context TEXT NOT NULL, -- 'event', 'profile_bio', 'activity_description', 'chat_message', 'official_announcement', 'profile_image', 'event_image', etc.
  content TEXT, -- original text content (for text moderation)
  image_url TEXT, -- image URL (for image moderation)
  user_id UUID NOT NULL,
  moderation_result JSONB NOT NULL, -- full API response
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  block_reason TEXT, -- human readable reason
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.moderation_logs ENABLE ROW LEVEL SECURITY;

-- Admin users can view all moderation logs
CREATE POLICY "Admin users can view all moderation logs" 
ON public.moderation_logs 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND can_send_global_notifications = true
  )
);

-- Users can view their own moderation logs
CREATE POLICY "Users can view their own moderation logs" 
ON public.moderation_logs 
FOR SELECT 
USING (auth.uid() = user_id);

-- System can insert moderation logs
CREATE POLICY "System can insert moderation logs" 
ON public.moderation_logs 
FOR INSERT 
WITH CHECK (true);

-- Add trigger for updated_at
CREATE TRIGGER update_moderation_logs_updated_at
BEFORE UPDATE ON public.moderation_logs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();