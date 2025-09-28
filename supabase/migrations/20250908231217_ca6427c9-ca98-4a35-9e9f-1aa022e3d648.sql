-- Fix RLS for events_backup table
ALTER TABLE public.events_backup ENABLE ROW LEVEL SECURITY;

-- Create policies for events_backup (read-only backup table)
CREATE POLICY "Only system can access events_backup" 
ON public.events_backup 
FOR ALL 
USING (false);