-- Create event_type enum
CREATE TYPE event_type AS ENUM (
  'gruppo_studio',
  'aperitivo', 
  'party',
  'tour',
  'passeggiata',
  'altro'
);

-- Create events table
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

-- Create event_participants table
CREATE TABLE public.event_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(event_id, user_id)
);

-- Enable RLS on events table
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- Enable RLS on event_participants table  
ALTER TABLE public.event_participants ENABLE ROW LEVEL SECURITY;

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

-- RLS Policies for event_participants table
CREATE POLICY "Everyone can view event participants" 
ON public.event_participants 
FOR SELECT 
USING (true);

CREATE POLICY "Users can join events" 
ON public.event_participants 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave events they joined" 
ON public.event_participants 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates on events
CREATE TRIGGER update_events_updated_at
BEFORE UPDATE ON public.events
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to get events with participant count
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

-- Create function to join/leave events
CREATE OR REPLACE FUNCTION public.toggle_event_participation(event_id_param uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_id_var uuid;
  is_participating boolean;
  current_participants integer;
  max_participants_var integer;
BEGIN
  -- Get current user
  user_id_var := auth.uid();
  
  IF user_id_var IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
  END IF;

  -- Check if user is already participating
  SELECT EXISTS(
    SELECT 1 FROM public.event_participants 
    WHERE event_id = event_id_param AND user_id = user_id_var
  ) INTO is_participating;

  -- Get event max participants
  SELECT max_participants INTO max_participants_var
  FROM public.events 
  WHERE id = event_id_param;

  IF is_participating THEN
    -- User is participating, remove them
    DELETE FROM public.event_participants 
    WHERE event_id = event_id_param AND user_id = user_id_var;
    
    RETURN jsonb_build_object(
      'success', true, 
      'message', 'Ti sei ritirato dall''evento',
      'is_participating', false
    );
  ELSE
    -- User is not participating, add them (if space available)
    SELECT COUNT(*) INTO current_participants
    FROM public.event_participants 
    WHERE event_id = event_id_param;
    
    IF max_participants_var IS NOT NULL AND current_participants >= max_participants_var THEN
      RETURN jsonb_build_object(
        'success', false, 
        'message', 'Evento al completo'
      );
    END IF;
    
    INSERT INTO public.event_participants (event_id, user_id)
    VALUES (event_id_param, user_id_var);
    
    RETURN jsonb_build_object(
      'success', true, 
      'message', 'Ti sei iscritto all''evento',
      'is_participating', true
    );
  END IF;
END;
$$;

-- Grant access to the function
GRANT EXECUTE ON FUNCTION public.toggle_event_participation(uuid) TO authenticated;