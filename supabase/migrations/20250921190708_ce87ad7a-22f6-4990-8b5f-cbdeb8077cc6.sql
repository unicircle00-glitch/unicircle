-- Drop existing function first
DROP FUNCTION IF EXISTS manage_event_participation(uuid, uuid, text);

-- Recreate with fixed logic
CREATE OR REPLACE FUNCTION manage_event_participation(
    event_id_param UUID,
    participant_user_id_param UUID,
    action_param TEXT
) RETURNS JSON AS $$
DECLARE
    result_success BOOLEAN := false;
    result_message TEXT;
    event_record RECORD;
    participant_record RECORD;
BEGIN
    -- Get event details
    SELECT * INTO event_record
    FROM events 
    WHERE id = event_id_param;
    
    IF NOT FOUND THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Evento non trovato'
        );
    END IF;
    
    -- Check if user is event organizer
    IF event_record.user_id != auth.uid() THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Non hai i permessi per gestire questo evento'
        );
    END IF;
    
    -- Get participant record
    SELECT * INTO participant_record
    FROM event_participants 
    WHERE event_id = event_id_param AND user_id = participant_user_id_param;
    
    IF NOT FOUND THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Partecipante non trovato'
        );
    END IF;
    
    -- Handle different actions
    CASE action_param
        WHEN 'approve' THEN
            UPDATE event_participants 
            SET status = 'approved'
            WHERE event_id = event_id_param AND user_id = participant_user_id_param;
            result_success := true;
            result_message := 'Partecipante approvato con successo';
            
        WHEN 'reject' THEN
            UPDATE event_participants 
            SET status = 'rejected'
            WHERE event_id = event_id_param AND user_id = participant_user_id_param;
            result_success := true;
            result_message := 'Richiesta rifiutata';
            
        WHEN 'remove' THEN
            DELETE FROM event_participants 
            WHERE event_id = event_id_param AND user_id = participant_user_id_param;
            result_success := true;
            result_message := 'Partecipante rimosso';
            
        ELSE
            result_success := false;
            result_message := 'Azione non valida';
    END CASE;
    
    RETURN json_build_object(
        'success', result_success,
        'message', result_message
    );
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN json_build_object(
            'success', false,
            'message', 'Errore interno: ' || SQLERRM
        );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;