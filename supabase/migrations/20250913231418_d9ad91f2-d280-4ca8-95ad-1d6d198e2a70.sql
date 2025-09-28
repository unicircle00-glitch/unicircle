-- Fix Network search functionality

-- 1. Create missing tables if they don't exist
CREATE TABLE IF NOT EXISTS public.universities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  city TEXT,
  region TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.faculties (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  university_id UUID REFERENCES public.universities(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(name, university_id)
);

CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on these tables
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;

-- Allow everyone to read these reference tables
CREATE POLICY "Everyone can view universities" ON public.universities FOR SELECT USING (true);
CREATE POLICY "Everyone can view faculties" ON public.faculties FOR SELECT USING (true);
CREATE POLICY "Everyone can view subjects" ON public.subjects FOR SELECT USING (true);

-- 2. Add crucial RLS policy for network search on profiles
CREATE POLICY "profiles_network_search_access" 
ON public.profiles 
FOR SELECT 
USING (
  auth.uid() IS NOT NULL 
  AND user_id != auth.uid()
  AND (
    -- Students can be searched by other authenticated users (limited fields)
    user_type = 'student'
    OR
    -- Activities and officials are always searchable
    user_type IN ('activity', 'official')
    OR
    -- Active tutors are searchable
    (user_type = 'tutor' AND is_tutor_active = true)
  )
);

-- 3. Insert sample data for universities
INSERT INTO public.universities (name, city, region) VALUES
('Università di Bologna', 'Bologna', 'Emilia-Romagna'),
('Università La Sapienza', 'Roma', 'Lazio'),
('Politecnico di Milano', 'Milano', 'Lombardia'),
('Università di Firenze', 'Firenze', 'Toscana'),
('Università di Padova', 'Padova', 'Veneto'),
('Università Bocconi', 'Milano', 'Lombardia'),
('Università di Torino', 'Torino', 'Piemonte'),
('Università di Napoli Federico II', 'Napoli', 'Campania'),
('Università di Pisa', 'Pisa', 'Toscana'),
('Università di Genova', 'Genova', 'Liguria')
ON CONFLICT (name) DO NOTHING;

-- 4. Insert sample subjects
INSERT INTO public.subjects (name, category) VALUES
('Matematica', 'STEM'),
('Fisica', 'STEM'),
('Chimica', 'STEM'),
('Informatica', 'STEM'),
('Ingegneria', 'STEM'),
('Medicina', 'Salute'),
('Biologia', 'STEM'),
('Economia', 'Business'),
('Management', 'Business'),
('Diritto', 'Giuridico'),
('Storia', 'Umanistico'),
('Filosofia', 'Umanistico'),
('Letteratura', 'Umanistico'),
('Lingue Straniere', 'Linguistico'),
('Inglese', 'Linguistico'),
('Spagnolo', 'Linguistico'),
('Francese', 'Linguistico'),
('Tedesco', 'Linguistico'),
('Arte', 'Creativo'),
('Design', 'Creativo'),
('Architettura', 'Creativo'),
('Psicologia', 'Sociale'),
('Sociologia', 'Sociale'),
('Scienze Politiche', 'Sociale')
ON CONFLICT (name) DO NOTHING;

-- 5. Insert sample faculties
INSERT INTO public.faculties (name, university_id) 
SELECT f.name, u.id 
FROM (VALUES 
  ('Ingegneria'),
  ('Medicina e Chirurgia'),
  ('Economia e Commercio'),
  ('Giurisprudenza'),
  ('Lettere e Filosofia'),
  ('Scienze Matematiche, Fisiche e Naturali'),
  ('Scienze Politiche'),
  ('Psicologia'),
  ('Architettura'),
  ('Farmacia')
) AS f(name)
CROSS JOIN public.universities u
WHERE u.name IN ('Università di Bologna', 'Università La Sapienza', 'Politecnico di Milano')
ON CONFLICT (name, university_id) DO NOTHING;

-- 6. Enable Realtime for these tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.universities;
ALTER PUBLICATION supabase_realtime ADD TABLE public.faculties;
ALTER PUBLICATION supabase_realtime ADD TABLE public.subjects;