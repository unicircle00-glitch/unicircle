-- Drop the existing enum and recreate with all event types
DROP TYPE IF EXISTS event_type CASCADE;

CREATE TYPE event_type AS ENUM (
  'gruppo_studio',
  'aperitivo', 
  'party',
  'tour_visita',
  'passeggiata',
  'sport_allenamento',
  'workshop_laboratorio',
  'conferenza_talk',
  'proiezione_film',
  'gioco_tavolo',
  'musica_concerto',
  'networking',
  'volontariato',
  'altro'
);

-- Recreate the events table with the updated enum
-- First backup any existing data (if any)
CREATE TABLE IF NOT EXISTS events_backup AS 
SELECT * FROM public.events;

-- Drop and recreate the events table
DROP TABLE IF EXISTS public.events CASCADE;

CREATE TABLE public.events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE,
  location_name TEXT NOT NULL,
  location_address TEXT NOT NULL,
  event_type event_type NOT NULL,
  cover_image_url TEXT,
  max_participants INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on events table
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- RLS Policies for events table
CREATE POLICY "Everyone can view events" 
ON public.events 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create their own events" 
ON public.events 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own events" 
ON public.events 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own events" 
ON public.events 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates on events
CREATE TRIGGER update_events_updated_at
BEFORE UPDATE ON public.events
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Recreate the get_events_with_participants function
CREATE OR REPLACE FUNCTION public.get_events_with_participants()
RETURNS TABLE (
  id uuid,
  user_id uuid,
  title text,
  description text,
  start_date timestamptz,  
  end_date timestamptz,
  location_name text,
  location_address text,
  event_type event_type,
  cover_image_url text,
  max_participants integer,
  created_at timestamptz,
  updated_at timestamptz,
  participant_count bigint,
  creator_name text,
  creator_avatar text
)
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT 
    e.id,
    e.user_id,
    e.title,
    e.description,
    e.start_date,
    e.end_date,
    e.location_name,
    e.location_address,
    e.event_type,
    e.cover_image_url,
    e.max_participants,
    e.created_at,
    e.updated_at,
    COALESCE(COUNT(ep.user_id), 0) as participant_count,
    p.display_name as creator_name,
    p.avatar_url as creator_avatar
  FROM public.events e
  LEFT JOIN public.event_participants ep ON e.id = ep.event_id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  GROUP BY e.id, p.display_name, p.avatar_url
  ORDER BY e.start_date ASC;
$$;

-- Grant access to the function
GRANT EXECUTE ON FUNCTION public.get_events_with_participants() TO anon, authenticated;