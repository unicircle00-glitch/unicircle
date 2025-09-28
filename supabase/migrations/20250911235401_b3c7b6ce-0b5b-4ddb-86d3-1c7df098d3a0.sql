-- Enable realtime for profiles table updates
ALTER TABLE public.profiles REPLICA IDENTITY FULL;

-- Add profiles table to realtime publication if not already added
SELECT 'profiles' = ANY(string_to_array(schemaname||'.'||tablename, '.')) as is_published
FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime' AND tablename = 'profiles';

-- Only add if not already published
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND schemaname = 'public' 
        AND tablename = 'profiles'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
    END IF;
END $$;

-- Update RLS policy to allow viewing of tutor profiles by all authenticated users
CREATE POLICY IF NOT EXISTS "Tutors are viewable by authenticated users" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (is_tutor_active = true AND 'tutor' = ANY(roles));