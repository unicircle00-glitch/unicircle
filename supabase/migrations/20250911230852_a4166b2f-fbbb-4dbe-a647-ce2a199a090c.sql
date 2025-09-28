-- Create cities table for university cities
CREATE TABLE public.cities (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  region text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;

-- Allow public read access for cities
CREATE POLICY "Cities are viewable by everyone" 
ON public.cities 
FOR SELECT 
USING (true);

-- Insert Italian university cities
INSERT INTO public.cities (name, region) VALUES
('Ancona', 'Marche'),
('Bari', 'Puglia'),
('Bergamo', 'Lombardia'),
('Bologna', 'Emilia-Romagna'),
('Brescia', 'Lombardia'),
('Cagliari', 'Sardegna'),
('Camerino', 'Marche'),
('Catania', 'Sicilia'),
('Catanzaro', 'Calabria'),
('Chieti', 'Abruzzo'),
('Ferrara', 'Emilia-Romagna'),
('Firenze', 'Toscana'),
('Foggia', 'Puglia'),
('Genova', 'Liguria'),
('L''Aquila', 'Abruzzo'),
('Lecce', 'Puglia'),
('Macerata', 'Marche'),
('Messina', 'Sicilia'),
('Milano', 'Lombardia'),
('Modena', 'Emilia-Romagna'),
('Napoli', 'Campania'),
('Padova', 'Veneto'),
('Palermo', 'Sicilia'),
('Parma', 'Emilia-Romagna'),
('Pavia', 'Lombardia'),
('Perugia', 'Umbria'),
('Pisa', 'Toscana'),
('Reggio Calabria', 'Calabria'),
('Roma', 'Lazio'),
('Salerno', 'Campania'),
('Sassari', 'Sardegna'),
('Siena', 'Toscana'),
('Teramo', 'Abruzzo'),
('Torino', 'Piemonte'),
('Trento', 'Trentino-Alto Adige'),
('Trieste', 'Friuli-Venezia Giulia'),
('Udine', 'Friuli-Venezia Giulia'),
('Urbino', 'Marche'),
('Venezia', 'Veneto'),
('Verona', 'Veneto'),
('Viterbo', 'Lazio');