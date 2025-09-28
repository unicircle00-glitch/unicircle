-- Create functions for organizer event management (fixed types)

-- Function to get organizer events with detailed statistics  
CREATE OR REPLACE FUNCTION public.get_organizer_events(organizer_id_param uuid)
RETURNS TABLE(
  id uuid,
  title text,
  description text,
  start_date timestamp with time zone,
  end_date timestamp with time zone,
  location_name text,
  location_address text,
  event_type event_type,
  cover_image_url text,
  max_participants integer,
  min_participants integer,
  is_paid boolean,
  ticket_price numeric,
  payment_method text,
  payment_instructions text,
  event_status text,
  enable_group_chat boolean,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  confirmed_count integer,
  pending_count integer,
  waitlist_count integer,
  total_requests integer
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT 
    e.*,
    COALESCE(stats.confirmed_count, 0)::integer as confirmed_count,
    COALESCE(stats.pending_count, 0)::integer as pending_count,
    COALESCE(stats.waitlist_count, 0)::integer as waitlist_count,
    COALESCE(stats.total_requests, 0)::integer as total_requests
  FROM public.events e
  LEFT JOIN (
    SELECT 
      event_id,
      COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_count,
      COUNT(CASE WHEN status = 'pending_confirm' THEN 1 END) as pending_count,
      COUNT(CASE WHEN status = 'waitlist' THEN 1 END) as waitlist_count,
      COUNT(*) as total_requests
    FROM public.event_participants
    GROUP BY event_id
  ) stats ON e.id = stats.event_id
  WHERE e.user_id = organizer_id_param
  ORDER BY e.start_date ASC;
$$;

-- Function to get event participants with details for management
CREATE OR REPLACE FUNCTION public.get_event_participants_for_management(event_id_param uuid)
RETURNS TABLE(
  participant_id uuid,
  user_id uuid,
  nickname text,
  display_name text,
  avatar_url text,
  status text,
  payment_status text,
  joined_at timestamp with time zone,
  amount_paid numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT 
    ep.id as participant_id,
    ep.user_id,
    p.nickname,
    p.display_name,
    p.avatar_url,
    ep.status,
    ep.payment_status,
    ep.joined_at,
    ep.amount_paid
  FROM public.event_participants ep
  LEFT JOIN public.profiles p ON ep.user_id = p.user_id
  WHERE ep.event_id = event_id_param
  ORDER BY 
    CASE 
      WHEN ep.status = 'pending_confirm' THEN 1
      WHEN ep.status = 'confirmed' THEN 2
      WHEN ep.status = 'waitlist' THEN 3
      ELSE 4
    END,
    ep.joined_at ASC;
$$;

-- Function to approve/reject participation requests
CREATE OR REPLACE FUNCTION public.manage_event_participation(
  event_id_param uuid,
  participant_user_id_param uuid,
  action_param text, -- 'approve' or 'reject' or 'remove'
  organizer_note_param text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  organizer_id uuid;
  current_status text;
  event_is_paid boolean;
  current_confirmed integer;
  max_participants_var integer;
  result_message text;
BEGIN
  -- Get current user (organizer)
  organizer_id := auth.uid();
  
  IF organizer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
  END IF;

  -- Verify organizer owns the event
  IF NOT EXISTS (
    SELECT 1 FROM public.events 
    WHERE id = event_id_param AND user_id = organizer_id
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autorizzato a gestire questo evento');
  END IF;

  -- Get event details
  SELECT is_paid, max_participants INTO event_is_paid, max_participants_var
  FROM public.events 
  WHERE id = event_id_param;

  -- Get participant current status
  SELECT status INTO current_status
  FROM public.event_participants 
  WHERE event_id = event_id_param AND user_id = participant_user_id_param;

  IF current_status IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Partecipante non trovato');
  END IF;

  -- Count current confirmed participants
  SELECT COUNT(*) INTO current_confirmed
  FROM public.event_participants 
  WHERE event_id = event_id_param AND status = 'confirmed';

  CASE action_param
    WHEN 'approve' THEN
      IF current_status = 'pending_confirm' THEN
        -- Check capacity for approval
        IF max_participants_var IS NOT NULL AND current_confirmed >= max_participants_var THEN
          RETURN jsonb_build_object('success', false, 'message', 'Evento al completo, impossibile approvare');
        END IF;
        
        -- Approve request
        UPDATE public.event_participants 
        SET status = 'confirmed', payment_status = CASE WHEN event_is_paid THEN 'confirmed' ELSE 'not_required' END
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        result_message := 'Richiesta approvata con successo';
        
      ELSIF current_status = 'waitlist' THEN
        -- Promote from waitlist
        IF max_participants_var IS NOT NULL AND current_confirmed >= max_participants_var THEN
          RETURN jsonb_build_object('success', false, 'message', 'Evento al completo, impossibile promuovere');
        END IF;
        
        UPDATE public.event_participants 
        SET status = CASE WHEN event_is_paid THEN 'pending_confirm' ELSE 'confirmed' END,
            payment_status = CASE WHEN event_is_paid THEN 'pending' ELSE 'not_required' END
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        result_message := CASE WHEN event_is_paid THEN 'Promosso a richiesta in attesa' ELSE 'Promosso e confermato' END;
      ELSE
        RETURN jsonb_build_object('success', false, 'message', 'Stato non valido per approvazione');
      END IF;

    WHEN 'reject' THEN
      IF current_status IN ('pending_confirm', 'waitlist') THEN
        -- Remove participant
        DELETE FROM public.event_participants 
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        result_message := 'Richiesta rifiutata';
      ELSE
        RETURN jsonb_build_object('success', false, 'message', 'Stato non valido per rifiuto');
      END IF;

    WHEN 'remove' THEN
      IF current_status = 'confirmed' THEN
        -- Remove confirmed participant
        DELETE FROM public.event_participants 
        WHERE event_id = event_id_param AND user_id = participant_user_id_param;
        
        -- Try to promote someone from waitlist
        PERFORM public.promote_from_waitlist(event_id_param);
        
        result_message := 'Partecipante rimosso dall''evento';
      ELSE
        RETURN jsonb_build_object('success', false, 'message', 'Solo i partecipanti confermati possono essere rimossi');
      END IF;

    ELSE
      RETURN jsonb_build_object('success', false, 'message', 'Azione non valida');
  END CASE;

  RETURN jsonb_build_object('success', true, 'message', result_message);
END;
$$;

-- Function to check if user has created events (for menu visibility)
CREATE OR REPLACE FUNCTION public.user_has_created_events(user_id_param uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.events 
    WHERE user_id = user_id_param
  );
$$;