-- Aggiungi colonne mancanti alla tabella cities
ALTER TABLE public.cities 
ADD COLUMN slug text,
ADD COLUMN is_active boolean DEFAULT true,
ADD COLUMN latitude numeric(10,8),
ADD COLUMN longitude numeric(11,8),
ADD COLUMN zoom_level integer DEFAULT 12;

-- Crea indici per performance
CREATE INDEX IF NOT EXISTS idx_cities_name_active ON public.cities (name, is_active);
CREATE INDEX IF NOT EXISTS idx_cities_slug ON public.cities (slug);
CREATE UNIQUE INDEX IF NOT EXISTS idx_cities_slug_unique ON public.cities (slug) WHERE is_active = true;

-- Elimina dati esistenti per ricaricare con lista completa
DELETE FROM public.cities;

-- Inserisci tutte le città richieste con slug, coordinate e stato attivo
INSERT INTO public.cities (name, region, slug, is_active, latitude, longitude, zoom_level) VALUES
('Aosta', 'Valle d''Aosta', 'aosta', true, 45.7372, 7.3201, 12),
('Torino', 'Piemonte', 'torino', true, 45.0703, 7.6869, 11),
('Alessandria', 'Piemonte', 'alessandria', true, 44.9147, 8.6151, 12),
('Novara', 'Piemonte', 'novara', true, 45.4461, 8.6217, 12),
('Vercelli', 'Piemonte', 'vercelli', true, 45.3199, 8.4192, 12),
('Milano', 'Lombardia', 'milano', true, 45.4642, 9.1900, 11),
('Pavia', 'Lombardia', 'pavia', true, 45.1845, 9.1601, 12),
('Bergamo', 'Lombardia', 'bergamo', true, 45.6944, 9.6692, 12),
('Brescia', 'Lombardia', 'brescia', true, 45.5416, 10.2118, 12),
('Como', 'Lombardia', 'como', true, 45.8081, 9.0852, 12),
('Varese', 'Lombardia', 'varese', true, 45.8206, 8.8251, 12),
('Trento', 'Trentino-Alto Adige', 'trento', true, 46.0748, 11.1217, 12),
('Bolzano', 'Trentino-Alto Adige', 'bolzano', true, 46.4983, 11.3548, 12),
('Verona', 'Veneto', 'verona', true, 45.4384, 10.9916, 12),
('Padova', 'Veneto', 'padova', true, 45.4064, 11.8768, 12),
('Venezia', 'Veneto', 'venezia', true, 45.4408, 12.3155, 12),
('Treviso', 'Veneto', 'treviso', true, 45.6669, 12.2434, 12),
('Vicenza', 'Veneto', 'vicenza', true, 45.5476, 11.5449, 12),
('Udine', 'Friuli-Venezia Giulia', 'udine', true, 46.0621, 13.2434, 12),
('Trieste', 'Friuli-Venezia Giulia', 'trieste', true, 45.6495, 13.7768, 12),
('Parma', 'Emilia-Romagna', 'parma', true, 44.8015, 10.3279, 12),
('Modena', 'Emilia-Romagna', 'modena', true, 44.6471, 10.9252, 12),
('Reggio Emilia', 'Emilia-Romagna', 'reggio-emilia', true, 44.6989, 10.6298, 12),
('Ferrara', 'Emilia-Romagna', 'ferrara', true, 44.8381, 11.6196, 12),
('Bologna', 'Emilia-Romagna', 'bologna', true, 44.4949, 11.3426, 12),
('Cesena', 'Emilia-Romagna', 'cesena', true, 44.1391, 12.2431, 12),
('Forlì', 'Emilia-Romagna', 'forli', true, 44.2226, 12.0401, 12),
('Ravenna', 'Emilia-Romagna', 'ravenna', true, 44.4184, 12.2035, 12),
('Rimini', 'Emilia-Romagna', 'rimini', true, 44.0678, 12.5695, 12),
('Firenze', 'Toscana', 'firenze', true, 43.7696, 11.2558, 12),
('Pisa', 'Toscana', 'pisa', true, 43.7161, 10.4036, 12),
('Siena', 'Toscana', 'siena', true, 43.3188, 11.3307, 12),
('Perugia', 'Umbria', 'perugia', true, 43.1122, 12.3888, 12),
('Urbino', 'Marche', 'urbino', true, 43.7263, 12.6363, 12),
('Ancona', 'Marche', 'ancona', true, 43.6158, 13.5189, 12),
('Macerata', 'Marche', 'macerata', true, 43.3009, 13.4527, 12),
('Camerino', 'Marche', 'camerino', true, 43.1355, 13.0686, 12),
('Roma', 'Lazio', 'roma', true, 41.9028, 12.4964, 11),
('Viterbo', 'Lazio', 'viterbo', true, 42.4175, 12.1067, 12),
('Cassino', 'Lazio', 'cassino', true, 41.4899, 13.8307, 12),
('L''Aquila', 'Abruzzo', 'l-aquila', true, 42.3598, 13.3994, 12),
('Chieti', 'Abruzzo', 'chieti', true, 42.3518, 14.1677, 12),
('Pescara', 'Abruzzo', 'pescara', true, 42.4584, 14.2101, 12),
('Teramo', 'Abruzzo', 'teramo', true, 42.6589, 13.7037, 12),
('Napoli', 'Campania', 'napoli', true, 40.8518, 14.2681, 11),
('Salerno', 'Campania', 'salerno', true, 40.6824, 14.7681, 12),
('Benevento', 'Campania', 'benevento', true, 41.1297, 14.7824, 12),
('Fisciano', 'Campania', 'fisciano', true, 40.7726, 14.7951, 12),
('Avellino', 'Campania', 'avellino', true, 40.9145, 14.7907, 12),
('Bari', 'Puglia', 'bari', true, 41.1171, 16.8719, 12),
('Foggia', 'Puglia', 'foggia', true, 41.4621, 15.5444, 12),
('Lecce', 'Puglia', 'lecce', true, 40.3515, 18.1750, 12),
('Taranto', 'Puglia', 'taranto', true, 40.4668, 17.2725, 12),
('Potenza', 'Basilicata', 'potenza', true, 40.6389, 15.8080, 12),
('Matera', 'Basilicata', 'matera', true, 40.6664, 16.6043, 12),
('Cosenza', 'Calabria', 'cosenza', true, 39.2989, 16.2540, 12),
('Catanzaro', 'Calabria', 'catanzaro', true, 38.9097, 16.5907, 12),
('Reggio Calabria', 'Calabria', 'reggio-calabria', true, 38.1157, 15.6509, 12),
('Palermo', 'Sicilia', 'palermo', true, 38.1157, 13.3613, 11),
('Catania', 'Sicilia', 'catania', true, 37.5079, 15.0830, 12),
('Messina', 'Sicilia', 'messina', true, 38.1938, 15.5540, 12),
('Enna', 'Sicilia', 'enna', true, 37.5672, 14.2789, 12),
('Sassari', 'Sardegna', 'sassari', true, 40.7259, 8.5592, 12),
('Cagliari', 'Sardegna', 'cagliari', true, 39.2238, 9.1217, 12);

-- Abilita realtime su cities
ALTER TABLE public.cities REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.cities;