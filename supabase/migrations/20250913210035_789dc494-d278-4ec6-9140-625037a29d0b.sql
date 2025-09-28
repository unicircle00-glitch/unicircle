-- Creare una funzione SECURITY DEFINER per aggiornare le richieste di hosting
-- Questo bypassa i problemi RLS per operazioni legittime

CREATE OR REPLACE FUNCTION public.update_hosting_request_status(
  request_event_id UUID,
  request_activity_id UUID, 
  new_status TEXT,
  response_message TEXT DEFAULT NULL,
  responded_by_user_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id UUID;
  request_exists BOOLEAN;
BEGIN
  -- Ottenere l'utente corrente
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'User not authenticated';
  END IF;
  
  -- Verificare che l'utente sia l'attività autorizzata
  IF current_user_id != request_activity_id THEN
    RAISE EXCEPTION 'Not authorized to update this request';
  END IF;
  
  -- Verificare che la richiesta esista e sia pending
  SELECT EXISTS(
    SELECT 1 FROM public.event_activity_requests 
    WHERE event_id = request_event_id 
    AND activity_id = request_activity_id 
    AND status = 'pending'
  ) INTO request_exists;
  
  IF NOT request_exists THEN
    RAISE EXCEPTION 'No pending request found for this event and activity';
  END IF;
  
  -- Aggiornare la richiesta
  UPDATE public.event_activity_requests 
  SET 
    status = new_status,
    response_message = COALESCE(response_message, ''),
    responded_by = COALESCE(responded_by_user_id, current_user_id),
    responded_at = now()
  WHERE event_id = request_event_id 
    AND activity_id = request_activity_id 
    AND status = 'pending';
  
  RETURN TRUE;
END;
$$;