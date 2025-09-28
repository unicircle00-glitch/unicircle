-- Aggiungere vincolo unico per prevenire richieste duplicate
-- Questo impedirà completamente la creazione di richieste duplicate a livello di database

ALTER TABLE event_activity_requests 
ADD CONSTRAINT unique_event_activity_request 
UNIQUE (event_id, activity_id, requested_by);

-- Aggiungere anche un indice per migliorare le performance
CREATE INDEX IF NOT EXISTS idx_event_activity_requests_unique 
ON event_activity_requests (event_id, activity_id, requested_by);