-- Abilitare realtime per le tabelle necessarie per le richieste di hosting
-- Verificare che il realtime sia abilitato per tutte le tabelle coinvolte

ALTER TABLE event_activity_requests REPLICA IDENTITY FULL;
ALTER TABLE notifications REPLICA IDENTITY FULL;
ALTER TABLE events REPLICA IDENTITY FULL;

-- Aggiungere le tabelle alla pubblicazione realtime se non sono già presenti
ALTER PUBLICATION supabase_realtime ADD TABLE event_activity_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE events;