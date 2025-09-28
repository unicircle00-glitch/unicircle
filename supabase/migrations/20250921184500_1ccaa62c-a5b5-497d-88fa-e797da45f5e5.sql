-- First, clean up orphaned data in event_participants table
DELETE FROM public.event_participants 
WHERE event_id NOT IN (SELECT id FROM public.events);

-- Clean up orphaned data in event_activity_requests table  
DELETE FROM public.event_activity_requests 
WHERE event_id NOT IN (SELECT id FROM public.events);

-- Now add the foreign key relationships for event_participants table
ALTER TABLE public.event_participants 
ADD CONSTRAINT event_participants_event_id_fkey 
FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

ALTER TABLE public.event_participants 
ADD CONSTRAINT event_participants_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add missing foreign key relationships for event_activity_requests table  
ALTER TABLE public.event_activity_requests 
ADD CONSTRAINT event_activity_requests_event_id_fkey 
FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;