-- Aggiungi nuovi stati eventi e collegamento con attività
ALTER TABLE public.events 
ADD COLUMN activity_id uuid REFERENCES public.profiles(user_id),
ADD COLUMN approval_status text DEFAULT 'approved' CHECK (approval_status IN ('pending_approval', 'approved', 'rejected')),
ADD COLUMN requested_by uuid REFERENCES public.profiles(user_id),
ADD COLUMN approved_by uuid REFERENCES public.profiles(user_id),
ADD COLUMN approved_at timestamp with time zone,
ADD COLUMN rejected_at timestamp with time zone,
ADD COLUMN rejection_reason text;

-- Crea tabella per le richieste di eventi presso attività
CREATE TABLE public.event_activity_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  activity_id uuid NOT NULL REFERENCES public.profiles(user_id),
  requested_by uuid NOT NULL REFERENCES public.profiles(user_id),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  request_message text,
  response_message text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  responded_at timestamp with time zone,
  responded_by uuid REFERENCES public.profiles(user_id)
);

-- Abilita RLS sulla nuova tabella
ALTER TABLE public.event_activity_requests ENABLE ROW LEVEL SECURITY;

-- Policy per vedere le proprie richieste
CREATE POLICY "Users can view their own event requests" ON public.event_activity_requests
FOR SELECT USING (
  requested_by = auth.uid() OR 
  activity_id = auth.uid()
);

-- Policy per creare richieste
CREATE POLICY "Users can create event requests" ON public.event_activity_requests
FOR INSERT WITH CHECK (requested_by = auth.uid());

-- Policy per attività di rispondere alle richieste
CREATE POLICY "Activities can respond to requests" ON public.event_activity_requests
FOR UPDATE USING (
  activity_id = auth.uid() AND 
  status = 'pending'
);

-- Aggiorna policy eventi per includere eventi in attesa
CREATE OR REPLACE POLICY "Public can view approved events" ON public.events
FOR SELECT USING (
  approval_status = 'approved' AND 
  event_status != 'cancelled' AND 
  start_date > now()
);

-- Policy per organizzatori vedere i propri eventi anche se pending
CREATE POLICY "Users can view their own events" ON public.events
FOR SELECT USING (auth.uid() = user_id);

-- Policy per attività vedere eventi richiesti
CREATE POLICY "Activities can view requested events" ON public.events
FOR SELECT USING (
  activity_id = auth.uid() OR
  (approval_status = 'approved' AND event_status != 'cancelled' AND start_date > now())
);

-- Indici per performance
CREATE INDEX idx_events_activity_id ON public.events(activity_id);
CREATE INDEX idx_events_approval_status ON public.events(approval_status);
CREATE INDEX idx_event_activity_requests_activity ON public.event_activity_requests(activity_id, status);
CREATE INDEX idx_event_activity_requests_requester ON public.event_activity_requests(requested_by, status);

-- Abilita realtime
ALTER TABLE public.event_activity_requests REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_activity_requests;