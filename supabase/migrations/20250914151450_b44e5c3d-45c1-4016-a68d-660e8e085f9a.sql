-- Aggiungi policy per permettere a tutti di vedere eventi pubblici confermati
CREATE POLICY "Public can view confirmed events" 
ON public.events 
FOR SELECT 
USING (
  event_status IN ('confirmed', 'pending') 
  AND start_date > now()
);

-- Aggiungi policy specifica per eventi UniCircle visibili a tutti
CREATE POLICY "Anyone can view UniCircle events" 
ON public.events 
FOR SELECT 
USING (
  user_id = '027cf820-5bff-4c0b-976f-1fc86013c379'::uuid
  AND event_status IN ('confirmed', 'pending')
);