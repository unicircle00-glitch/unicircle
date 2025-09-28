-- Enable realtime for events table
ALTER TABLE public.events REPLICA IDENTITY FULL;

-- Add events table to realtime publication if not already added
DO $$ 
BEGIN
  -- Check if events table is already in the publication
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'events'
  ) THEN
    -- Add table to publication
    ALTER PUBLICATION supabase_realtime ADD TABLE public.events;
  END IF;
END $$;