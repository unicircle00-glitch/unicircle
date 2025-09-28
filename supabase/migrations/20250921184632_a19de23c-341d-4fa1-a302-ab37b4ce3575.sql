-- Clean up orphaned data first
DELETE FROM public.event_participants 
WHERE event_id NOT IN (SELECT id FROM public.events);

DELETE FROM public.event_activity_requests 
WHERE event_id NOT IN (SELECT id FROM public.events);

-- Add only the missing foreign key constraints using IF NOT EXISTS pattern
DO $$ 
BEGIN
    -- Check if event_participants_event_id_fkey exists, if not add it
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'event_participants_event_id_fkey' 
        AND table_name = 'event_participants'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.event_participants 
        ADD CONSTRAINT event_participants_event_id_fkey 
        FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;
    END IF;

    -- Check if event_activity_requests_event_id_fkey exists, if not add it
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'event_activity_requests_event_id_fkey' 
        AND table_name = 'event_activity_requests'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.event_activity_requests 
        ADD CONSTRAINT event_activity_requests_event_id_fkey 
        FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;
    END IF;
END $$;