-- Refactoring completo tabella events con state machine - Versione corretta

-- 1. Creare ENUM per venue_mode
DO $$ BEGIN
  CREATE TYPE venue_mode AS ENUM ('activity', 'manual', 'online');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 2. Creare ENUM per publish_status 
DO $$ BEGIN
  CREATE TYPE publish_status AS ENUM (
    'DRAFT', 
    'PENDING_APPROVAL', 
    'APPROVED', 
    'REJECTED', 
    'PUBLIC', 
    'CANCELLED', 
    'ARCHIVED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 3. Aggiungere nuove colonne alla tabella events
ALTER TABLE public.events 
ADD COLUMN IF NOT EXISTS price_type text CHECK (price_type IN ('free', 'paid')) DEFAULT 'free',
ADD COLUMN IF NOT EXISTS price_amount numeric,
ADD COLUMN IF NOT EXISTS start_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS end_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS venue_mode venue_mode DEFAULT 'manual',
ADD COLUMN IF NOT EXISTS activity_name text,
ADD COLUMN IF NOT EXISTS activity_address text,
ADD COLUMN IF NOT EXISTS activity_lat numeric,
ADD COLUMN IF NOT EXISTS activity_lng numeric,
ADD COLUMN IF NOT EXISTS address text,
ADD COLUMN IF NOT EXISTS lat numeric,
ADD COLUMN IF NOT EXISTS lng numeric,
ADD COLUMN IF NOT EXISTS meeting_link text,
ADD COLUMN IF NOT EXISTS publish_status publish_status DEFAULT 'DRAFT',
ADD COLUMN IF NOT EXISTS rejected_reason text;

-- 4. Migrare dati esistenti alla nuova struttura
UPDATE public.events SET 
  price_type = CASE WHEN is_paid THEN 'paid' ELSE 'free' END,
  price_amount = ticket_price,
  start_at = start_date,
  end_at = end_date,
  venue_mode = CASE 
    WHEN activity_id IS NOT NULL THEN 'activity'::venue_mode 
    ELSE 'manual'::venue_mode 
  END,
  address = location_address,
  lat = CASE 
    WHEN location_coordinates IS NOT NULL 
    THEN (location_coordinates->>'lat')::numeric 
    ELSE NULL 
  END,
  lng = CASE 
    WHEN location_coordinates IS NOT NULL 
    THEN (location_coordinates->>'lng')::numeric 
    ELSE NULL 
  END,
  publish_status = CASE 
    WHEN approval_status = 'approved' OR approval_status IS NULL THEN 'PUBLIC'::publish_status
    WHEN approval_status = 'pending_approval' THEN 'PENDING_APPROVAL'::publish_status
    WHEN approval_status = 'rejected' THEN 'REJECTED'::publish_status
    ELSE 'DRAFT'::publish_status
  END
WHERE start_at IS NULL; -- Only update if not already migrated

-- 5. Copiare dati attività negli eventi esistenti (se activity_id presente)
UPDATE public.events e SET 
  activity_name = p.activity_name,
  activity_address = p.full_address,
  activity_lat = (p.address_coordinates->>'lat')::numeric,
  activity_lng = (p.address_coordinates->>'lng')::numeric
FROM public.profiles p 
WHERE e.activity_id = p.user_id 
  AND e.venue_mode = 'activity'
  AND e.activity_name IS NULL; -- Only if not already set

-- 6. Creare indici per performance
CREATE INDEX IF NOT EXISTS idx_events_publish_status ON public.events(publish_status);
CREATE INDEX IF NOT EXISTS idx_events_dates ON public.events(start_at, end_at);
CREATE INDEX IF NOT EXISTS idx_events_city ON public.events(location_city);
CREATE INDEX IF NOT EXISTS idx_events_activity ON public.events(activity_id) WHERE activity_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_events_venue_mode ON public.events(venue_mode);

-- 7. Aggiungere vincoli di integrità
DO $$ BEGIN
  ALTER TABLE public.events 
  ADD CONSTRAINT check_dates_new CHECK (start_at IS NULL OR end_at IS NULL OR start_at < end_at);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE public.events 
  ADD CONSTRAINT check_participants_new CHECK (min_participants IS NULL OR max_participants IS NULL OR min_participants <= max_participants);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE public.events 
  ADD CONSTRAINT check_activity_venue CHECK (
    (venue_mode = 'activity' AND activity_id IS NOT NULL) OR 
    (venue_mode != 'activity')
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE public.events 
  ADD CONSTRAINT check_manual_venue CHECK (
    (venue_mode = 'manual' AND address IS NOT NULL AND lat IS NOT NULL AND lng IS NOT NULL) OR 
    (venue_mode != 'manual')
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE public.events 
  ADD CONSTRAINT check_online_venue CHECK (
    (venue_mode = 'online' AND meeting_link IS NOT NULL) OR 
    (venue_mode != 'online')
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE public.events 
  ADD CONSTRAINT check_paid_price CHECK (
    (price_type = 'paid' AND price_amount IS NOT NULL AND price_amount > 0) OR 
    (price_type = 'free')
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;