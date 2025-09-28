-- Refactoring completo tabella events con state machine

-- 1. Creare ENUM per venue_mode
CREATE TYPE venue_mode AS ENUM ('activity', 'manual', 'online');

-- 2. Creare ENUM per publish_status 
CREATE TYPE publish_status AS ENUM (
  'DRAFT', 
  'PENDING_APPROVAL', 
  'APPROVED', 
  'REJECTED', 
  'PUBLIC', 
  'CANCELLED', 
  'ARCHIVED'
);

-- 3. Backup dati esistenti
INSERT INTO events_backup SELECT * FROM events;

-- 4. Aggiungere nuove colonne alla tabella events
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

-- 5. Migrare dati esistenti alla nuova struttura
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

-- 6. Copiare dati attività negli eventi esistenti (se activity_id presente)
UPDATE public.events e SET 
  activity_name = p.activity_name,
  activity_address = p.full_address,
  activity_lat = (p.address_coordinates->>'lat')::numeric,
  activity_lng = (p.address_coordinates->>'lng')::numeric
FROM public.profiles p 
WHERE e.activity_id = p.user_id 
  AND e.venue_mode = 'activity'
  AND e.activity_name IS NULL; -- Only if not already set

-- 7. Creare indici per performance
CREATE INDEX IF NOT EXISTS idx_events_publish_status ON public.events(publish_status);
CREATE INDEX IF NOT EXISTS idx_events_dates ON public.events(start_at, end_at);
CREATE INDEX IF NOT EXISTS idx_events_city ON public.events(location_city);
CREATE INDEX IF NOT EXISTS idx_events_activity ON public.events(activity_id) WHERE activity_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_events_venue_mode ON public.events(venue_mode);

-- 8. Aggiungere vincoli di integrità
ALTER TABLE public.events 
ADD CONSTRAINT check_dates CHECK (start_at IS NULL OR end_at IS NULL OR start_at < end_at),
ADD CONSTRAINT check_participants CHECK (min_participants IS NULL OR max_participants IS NULL OR min_participants <= max_participants),
ADD CONSTRAINT check_activity_venue CHECK (
  (venue_mode = 'activity' AND activity_id IS NOT NULL) OR 
  (venue_mode != 'activity')
),
ADD CONSTRAINT check_manual_venue CHECK (
  (venue_mode = 'manual' AND address IS NOT NULL AND lat IS NOT NULL AND lng IS NOT NULL) OR 
  (venue_mode != 'manual')
),
ADD CONSTRAINT check_online_venue CHECK (
  (venue_mode = 'online' AND meeting_link IS NOT NULL) OR 
  (venue_mode != 'online')
),
ADD CONSTRAINT check_paid_price CHECK (
  (price_type = 'paid' AND price_amount IS NOT NULL AND price_amount > 0) OR 
  (price_type = 'free')
);

-- 9. Funzione per gestire transizioni di stato valide
CREATE OR REPLACE FUNCTION validate_status_transition(
  old_status publish_status,
  new_status publish_status
) RETURNS boolean AS $$
BEGIN
  -- Transizioni consentite secondo la state machine
  RETURN CASE
    WHEN old_status IS NULL OR old_status = 'DRAFT' THEN 
      new_status IN ('PENDING_APPROVAL', 'PUBLIC')
    WHEN old_status = 'PENDING_APPROVAL' THEN 
      new_status IN ('APPROVED', 'REJECTED')
    WHEN old_status = 'APPROVED' THEN 
      new_status = 'PUBLIC'
    WHEN old_status = 'PUBLIC' THEN 
      new_status IN ('CANCELLED', 'ARCHIVED')
    WHEN old_status = 'CANCELLED' THEN 
      new_status = 'ARCHIVED'
    ELSE FALSE
  END;
END;
$$ LANGUAGE plpgsql;

-- 10. Trigger per validare transizioni di stato
CREATE OR REPLACE FUNCTION validate_event_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.publish_status IS DISTINCT FROM NEW.publish_status THEN
    IF NOT validate_status_transition(OLD.publish_status, NEW.publish_status) THEN
      RAISE EXCEPTION 'Invalid status transition from % to %', OLD.publish_status, NEW.publish_status;
    END IF;
    
    -- Auto-update timestamps basati sullo stato
    CASE NEW.publish_status
      WHEN 'APPROVED' THEN
        NEW.approved_at = COALESCE(NEW.approved_at, NOW());
      WHEN 'PUBLIC' THEN
        -- Se viene da APPROVED, mantieni approved_at, altrimenti è pubblicazione diretta
        IF OLD.publish_status = 'APPROVED' THEN
          NEW.approved_at = COALESCE(NEW.approved_at, OLD.approved_at);
        ELSE
          NEW.approved_at = COALESCE(NEW.approved_at, NOW());
        END IF;
      WHEN 'REJECTED' THEN
        NEW.rejected_at = COALESCE(NEW.rejected_at, NOW());
      WHEN 'CANCELLED' THEN
        NEW.cancelled_at = COALESCE(NEW.cancelled_at, NOW());
      ELSE
        -- Do nothing for other statuses
    END CASE;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER validate_event_status_trigger
  BEFORE UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION validate_event_status_change();

-- 11. Funzione per archiviazione automatica eventi terminati
CREATE OR REPLACE FUNCTION archive_finished_events()
RETURNS void AS $$
BEGIN
  UPDATE public.events 
  SET publish_status = 'ARCHIVED'::publish_status
  WHERE publish_status = 'PUBLIC'::publish_status
    AND (
      (end_at IS NOT NULL AND end_at < NOW() - INTERVAL '1 day') OR
      (end_at IS NULL AND start_at < NOW() - INTERVAL '1 day')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. Aggiornare funzione get_secure_public_events per nuova struttura
CREATE OR REPLACE FUNCTION public.get_secure_public_events()
RETURNS TABLE(
  id uuid, 
  user_id uuid, 
  title text, 
  description text, 
  location_name text, 
  location_address text, 
  location_city text, 
  location_coordinates jsonb, 
  event_type event_type, 
  start_date timestamp with time zone, 
  end_date timestamp with time zone, 
  max_participants integer, 
  is_paid boolean, 
  ticket_price numeric, 
  cover_image_url text, 
  created_at timestamp with time zone, 
  updated_at timestamp with time zone, 
  event_status text, 
  approval_status text, 
  organizer_display_name text, 
  organizer_avatar_url text, 
  participant_count bigint, 
  enable_group_chat boolean,
  -- Nuovi campi
  venue_mode text,
  publish_status text,
  price_type text,
  price_amount numeric,
  start_at timestamp with time zone,
  end_at timestamp with time zone,
  activity_name text,
  meeting_link text
) 
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT 
    e.id,
    e.user_id,
    e.title,
    e.description,
    e.location_name,
    COALESCE(e.address, e.location_address) as location_address,
    e.location_city,
    CASE 
      WHEN e.venue_mode = 'activity' AND e.activity_lat IS NOT NULL AND e.activity_lng IS NOT NULL 
      THEN jsonb_build_object('lat', e.activity_lat, 'lng', e.activity_lng)
      WHEN e.venue_mode = 'manual' AND e.lat IS NOT NULL AND e.lng IS NOT NULL 
      THEN jsonb_build_object('lat', e.lat, 'lng', e.lng)
      ELSE e.location_coordinates
    END as location_coordinates,
    e.event_type,
    COALESCE(e.start_at, e.start_date) as start_date,
    COALESCE(e.end_at, e.end_date) as end_date,
    e.max_participants,
    COALESCE(e.price_type = 'paid', e.is_paid) as is_paid,
    COALESCE(e.price_amount, e.ticket_price) as ticket_price,
    e.cover_image_url,
    e.created_at,
    e.updated_at,
    e.event_status,
    e.approval_status,
    COALESCE(p.display_name, p.nickname, 'Organizer') as organizer_display_name,
    p.avatar_url as organizer_avatar_url,
    COALESCE(COUNT(CASE WHEN ep.status IN ('confirmed', 'confirmed_paid') THEN ep.user_id END), 0) as participant_count,
    e.enable_group_chat,
    -- Nuovi campi
    e.venue_mode::text,
    e.publish_status::text,
    e.price_type,
    e.price_amount,
    COALESCE(e.start_at, e.start_date) as start_at,
    COALESCE(e.end_at, e.end_date) as end_at,
    CASE 
      WHEN e.venue_mode = 'activity' THEN COALESCE(e.activity_name, e.location_name)
      ELSE NULL
    END as activity_name,
    e.meeting_link
  FROM public.events e
  LEFT JOIN public.event_participants ep ON e.id = ep.event_id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  WHERE e.publish_status = 'PUBLIC'::publish_status
  AND (e.event_status != 'cancelled' OR e.event_status IS NULL)
  AND COALESCE(e.start_at, e.start_date) > now()
  GROUP BY e.id, p.display_name, p.nickname, p.avatar_url
  ORDER BY COALESCE(e.start_at, e.start_date) ASC;
$$;