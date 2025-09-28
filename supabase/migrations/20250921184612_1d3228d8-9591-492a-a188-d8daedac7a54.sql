-- Clean up any remaining orphaned data and add foreign key constraints
DELETE FROM public.event_participants 
WHERE event_id NOT IN (SELECT id FROM public.events);

DELETE FROM public.event_activity_requests 
WHERE event_id NOT IN (SELECT id FROM public.events);

-- Add foreign key relationships for event_participants table
ALTER TABLE public.event_participants 
ADD CONSTRAINT event_participants_event_id_fkey 
FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

ALTER TABLE public.event_participants 
ADD CONSTRAINT event_participants_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add foreign key relationship for event_activity_requests table  
ALTER TABLE public.event_activity_requests 
ADD CONSTRAINT event_activity_requests_event_id_fkey 
FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;