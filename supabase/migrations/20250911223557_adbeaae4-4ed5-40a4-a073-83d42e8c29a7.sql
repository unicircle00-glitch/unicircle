-- Enable realtime for official_announcements table if not already enabled
DO $$
BEGIN
    -- Check if table is already in publication
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND tablename = 'official_announcements'
    ) THEN
        ALTER TABLE public.official_announcements REPLICA IDENTITY FULL;
        ALTER PUBLICATION supabase_realtime ADD TABLE public.official_announcements;
    END IF;
END $$;