-- Create table for event hosting requests
CREATE TABLE public.event_activity_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  requested_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('pending_approval', 'approved', 'rejected')),
  request_message TEXT,
  response_message TEXT,
  responded_by UUID REFERENCES auth.users(id),
  responded_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.event_activity_requests ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own hosting requests" 
ON public.event_activity_requests 
FOR SELECT 
USING (requested_by = auth.uid() OR activity_id = auth.uid());

CREATE POLICY "Users can create hosting requests for their events" 
ON public.event_activity_requests 
FOR INSERT 
WITH CHECK (requested_by = auth.uid());

CREATE POLICY "Activities can update requests sent to them" 
ON public.event_activity_requests 
FOR UPDATE 
USING (activity_id = auth.uid());

-- Create indexes for better performance
CREATE INDEX idx_event_activity_requests_event_id ON public.event_activity_requests(event_id);
CREATE INDEX idx_event_activity_requests_activity_id ON public.event_activity_requests(activity_id);
CREATE INDEX idx_event_activity_requests_requested_by ON public.event_activity_requests(requested_by);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_event_activity_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_event_activity_requests_updated_at
  BEFORE UPDATE ON public.event_activity_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_event_activity_requests_updated_at();