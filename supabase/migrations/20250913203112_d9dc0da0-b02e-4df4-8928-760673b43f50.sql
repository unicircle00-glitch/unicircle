-- Pulire eventi e richieste duplicate per risolvere il problema
-- Mantenere solo l'evento più recente per ogni titolo duplicato

WITH duplicate_events AS (
  SELECT id, title, user_id, created_at,
    ROW_NUMBER() OVER (PARTITION BY title, user_id ORDER BY created_at DESC) as rn
  FROM events
  WHERE publish_status = 'PENDING_APPROVAL'
)
DELETE FROM events 
WHERE id IN (
  SELECT id FROM duplicate_events WHERE rn > 1
);

-- Pulire anche le richieste di hosting duplicate
WITH duplicate_requests AS (
  SELECT id, event_id, activity_id, requested_by, created_at,
    ROW_NUMBER() OVER (PARTITION BY event_id, activity_id, requested_by ORDER BY created_at DESC) as rn
  FROM event_activity_requests
  WHERE status = 'pending'
)
DELETE FROM event_activity_requests 
WHERE id IN (
  SELECT id FROM duplicate_requests WHERE rn > 1
);

-- Pulire notifiche duplicate
WITH duplicate_notifications AS (
  SELECT id, user_id, type, data, created_at,
    ROW_NUMBER() OVER (PARTITION BY user_id, type, data ORDER BY created_at DESC) as rn
  FROM notifications
  WHERE type = 'hosting_request'
)
DELETE FROM notifications 
WHERE id IN (
  SELECT id FROM duplicate_notifications WHERE rn > 1
);