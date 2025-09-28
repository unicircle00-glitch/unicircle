-- Create table for event activity requests
CREATE TABLE IF NOT EXISTS public.event_activity_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL,
  requested_by UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  request_message TEXT,
  response_message TEXT,
  responded_by UUID,
  responded_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add columns to events table for hosting requests
ALTER TABLE public.events 
ADD COLUMN IF NOT EXISTS activity_id UUID,
ADD COLUMN IF NOT EXISTS requested_by UUID,
ADD COLUMN IF NOT EXISTS approval_status TEXT DEFAULT 'approved' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
ADD COLUMN IF NOT EXISTS approved_by UUID,
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- Enable RLS on event_activity_requests
ALTER TABLE public.event_activity_requests ENABLE ROW LEVEL SECURITY;

-- Create policies for event_activity_requests
CREATE POLICY "Users can create event requests" ON public.event_activity_requests
  FOR INSERT
  WITH CHECK (requested_by = auth.uid());

CREATE POLICY "Users can view their own event requests" ON public.event_activity_requests
  FOR SELECT
  USING (requested_by = auth.uid() OR activity_id = auth.uid());

CREATE POLICY "Activities can respond to requests" ON public.event_activity_requests
  FOR UPDATE
  USING (activity_id = auth.uid() AND status = 'pending');

-- Add policies for activities to view requested events
CREATE POLICY "Activities can view requested events" ON public.events
  FOR SELECT
  USING (activity_id = auth.uid());

-- Enable realtime for event_activity_requests
ALTER TABLE public.event_activity_requests REPLICA IDENTITY FULL;