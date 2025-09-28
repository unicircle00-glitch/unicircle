-- Prima rimuovo il check constraint che limita i valori dello status
ALTER TABLE public.event_participants 
DROP CONSTRAINT IF EXISTS event_participants_status_check;

-- Ora aggiorno gli stati esistenti
UPDATE public.event_participants 
SET status = CASE 
  WHEN status = 'pending_confirm' THEN 'requested'
  WHEN status = 'confirmed' THEN 'approved'
  WHEN status = 'confirmed_paid' THEN 'approved'
  WHEN status = 'going' THEN 'approved'
  ELSE status -- mantieni waitlist e altri stati come sono
END;

-- Aggiungo un nuovo check constraint con i nuovi valori accettati
ALTER TABLE public.event_participants 
ADD CONSTRAINT event_participants_status_check 
CHECK (status IN ('requested', 'approved', 'rejected', 'waitlist'));