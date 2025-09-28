-- Rimuovo il vincolo esistente e ne creo uno nuovo per i nuovi stati
ALTER TABLE public.event_participants DROP CONSTRAINT IF EXISTS event_participants_status_check;

-- Creo il nuovo vincolo che permette gli stati semplificati
ALTER TABLE public.event_participants 
ADD CONSTRAINT event_participants_status_check 
CHECK (status IN ('requested', 'approved', 'rejected', 'waitlist'));

-- Ora applico la trasformazione degli stati esistenti
UPDATE public.event_participants 
SET status = CASE 
  WHEN status = 'pending_confirm' THEN 'requested'
  WHEN status = 'confirmed' THEN 'approved'
  WHEN status = 'confirmed_paid' THEN 'approved'
  WHEN status = 'going' THEN 'approved'
  ELSE status -- mantieni waitlist e altri stati come sono
END;