-- Add location_city and location_coordinates columns to events table if they don't exist
DO $$ 
BEGIN 
    -- Add location_city column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='events' AND column_name='location_city') THEN
        ALTER TABLE public.events ADD COLUMN location_city TEXT;
    END IF;
    
    -- Add location_coordinates column as JSONB to store GPS coordinates {lat: number, lng: number}
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='events' AND column_name='location_coordinates') THEN
        ALTER TABLE public.events ADD COLUMN location_coordinates JSONB;
    END IF;
END $$;

-- Create an index on location_city for better query performance
CREATE INDEX IF NOT EXISTS idx_events_location_city ON public.events(location_city);

-- Create a GIN index on location_coordinates for better JSON query performance
CREATE INDEX IF NOT EXISTS idx_events_location_coordinates ON public.events USING GIN(location_coordinates);

-- Add a comment to document the new fields
COMMENT ON COLUMN public.events.location_city IS 'City extracted from the event location address for filtering and search purposes';
COMMENT ON COLUMN public.events.location_coordinates IS 'GPS coordinates of the event location as JSON object {lat: number, lng: number}';