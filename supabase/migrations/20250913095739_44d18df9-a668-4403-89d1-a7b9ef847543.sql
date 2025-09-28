-- Enable realtime for profiles table
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;

-- Enable realtime for events table  
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;

-- Enable realtime for cities table
ALTER PUBLICATION supabase_realtime ADD TABLE public.cities;

-- Enable realtime for event_participants table
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_participants;

-- Set replica identity to full for complete row data during updates
ALTER TABLE public.profiles REPLICA IDENTITY FULL;
ALTER TABLE public.events REPLICA IDENTITY FULL;
ALTER TABLE public.cities REPLICA IDENTITY FULL;
ALTER TABLE public.event_participants REPLICA IDENTITY FULL;