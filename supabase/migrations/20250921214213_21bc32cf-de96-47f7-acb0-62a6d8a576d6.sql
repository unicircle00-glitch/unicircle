-- Fix the event_participants status check constraint to include all valid statuses
ALTER TABLE public.event_participants 
DROP CONSTRAINT IF EXISTS event_participants_status_check;

-- Add updated constraint with all valid status values
ALTER TABLE public.event_participants 
ADD CONSTRAINT event_participants_status_check 
CHECK (status IN (
  'requested',
  'approved', 
  'rejected',
  'waitlist',
  'confirmed',
  'confirmed_paid',
  'pending_payment',
  'pending_confirm',
  'cancelled'
));