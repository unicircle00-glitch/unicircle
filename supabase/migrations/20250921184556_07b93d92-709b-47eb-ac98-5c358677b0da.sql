-- Fix the promote_from_waitlist function to handle record assignment properly
CREATE OR REPLACE FUNCTION public.promote_from_waitlist(event_id_param uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  event_max INTEGER;
  current_confirmed INTEGER;
  waitlist_user uuid;
  event_is_paid boolean;
  event_title text;
  event_location text;
  event_start_date timestamp with time zone;
  event_ticket_price numeric;
  event_payment_instructions text;
  participant_display_name text;
  participant_nickname text;
  notification_id uuid;
BEGIN
  -- Get event details with individual variables
  SELECT max_participants, is_paid, title, location_name, start_date, ticket_price, payment_instructions
  INTO event_max, event_is_paid, event_title, event_location, event_start_date, event_ticket_price, event_payment_instructions
  FROM public.events 
  WHERE id = event_id_param;
  
  -- Count current confirmed participants
  SELECT COUNT(*) INTO current_confirmed
  FROM public.event_participants 
  WHERE event_id = event_id_param 
  AND status = 'confirmed';
  
  -- Check if we can promote someone from waitlist
  IF event_max IS NULL OR current_confirmed < event_max THEN
    -- Get first waitlist user
    SELECT user_id INTO waitlist_user
    FROM public.event_participants 
    WHERE event_id = event_id_param 
    AND status = 'waitlist'
    ORDER BY joined_at ASC
    LIMIT 1;
    
    -- Promote if found
    IF waitlist_user IS NOT NULL THEN
      -- Get participant details for notification
      SELECT display_name, nickname
      INTO participant_display_name, participant_nickname
      FROM public.profiles
      WHERE user_id = waitlist_user;

      IF event_is_paid THEN
        -- For paid events, promote to pending_confirm
        UPDATE public.event_participants 
        SET status = 'pending_confirm'
        WHERE event_id = event_id_param 
        AND user_id = waitlist_user;
        
        -- Create notification for promoted participant
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          waitlist_user,
          'promoted_from_waitlist',
          'Promosso dalla lista d''attesa!',
          format('🎉 Sei stato promosso dalla lista d''attesa per "%s"! La tua richiesta è ora in attesa di approvazione.', event_title),
          jsonb_build_object(
            'event_id', event_id_param,
            'event_title', event_title
          )
        ) RETURNING id INTO notification_id;
        
      ELSE
        -- For free events, promote directly to confirmed
        UPDATE public.event_participants 
        SET status = 'confirmed'
        WHERE event_id = event_id_param 
        AND user_id = waitlist_user;
        
        -- Create notification for promoted participant
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          waitlist_user,
          'promoted_from_waitlist',
          'Promosso dalla lista d''attesa!',
          format('🎉 Sei stato promosso dalla lista d''attesa per "%s"! Sei ufficialmente iscritto!', event_title),
          jsonb_build_object(
            'event_id', event_id_param,
            'event_title', event_title
          )
        ) RETURNING id INTO notification_id;
      END IF;
      
      -- Send promotion email for both paid and free events
      PERFORM net.http_post(
        url := format('%s/functions/v1/send-event-email', current_setting('app.supabase_url')),
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', format('Bearer %s', current_setting('app.supabase_service_role_key'))
        ),
        body := jsonb_build_object(
          'to', (SELECT email FROM auth.users WHERE id = waitlist_user),
          'event_type', 'promoted_from_waitlist',
          'event_data', jsonb_build_object(
            'event_title', event_title,
            'event_date', event_start_date,
            'event_location', event_location,
            'payment_amount', event_ticket_price,
            'payment_instructions', event_payment_instructions
          ),
          'user_id', waitlist_user
        )::text
      );
      
    END IF;
  END IF;
END;
$$;