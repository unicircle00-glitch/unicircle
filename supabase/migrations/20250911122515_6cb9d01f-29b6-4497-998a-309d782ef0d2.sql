-- Drop the existing check constraint
ALTER TABLE public.event_participants DROP CONSTRAINT IF EXISTS event_participants_status_check;

-- Add new check constraint with all supported status values
ALTER TABLE public.event_participants 
ADD CONSTRAINT event_participants_status_check 
CHECK (status IN ('confirmed', 'pending_confirm', 'waitlist', 'cancelled', 'confirmed_paid'));