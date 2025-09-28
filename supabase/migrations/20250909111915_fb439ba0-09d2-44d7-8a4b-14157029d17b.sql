-- Add waitlist support to event_participants table
ALTER TABLE public.event_participants 
ADD COLUMN status TEXT NOT NULL DEFAULT 'confirmed' 
CHECK (status IN ('confirmed', 'waitlist'));

-- Update the toggle_event_participation function to handle waitlist
CREATE OR REPLACE FUNCTION public.toggle_event_participation(event_id_param uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  user_id_var uuid;
  is_participating boolean;
  current_participants integer;
  max_participants_var integer;
  user_status text;
BEGIN
  -- Get current user
  user_id_var := auth.uid();
  
  IF user_id_var IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
  END IF;

  -- Check if user is already participating and get their status
  SELECT EXISTS(
    SELECT 1 FROM public.event_participants 
    WHERE event_id = event_id_param AND user_id = user_id_var
  ), COALESCE(
    (SELECT status FROM public.event_participants 
     WHERE event_id = event_id_param AND user_id = user_id_var LIMIT 1), 
    ''
  ) INTO is_participating, user_status;

  -- Get event max participants
  SELECT max_participants INTO max_participants_var
  FROM public.events 
  WHERE id = event_id_param;

  IF is_participating THEN
    -- User is participating, remove them
    DELETE FROM public.event_participants 
    WHERE event_id = event_id_param AND user_id = user_id_var;
    
    RETURN jsonb_build_object(
      'success', true, 
      'message', CASE 
        WHEN user_status = 'waitlist' THEN 'Ti sei rimosso dalla lista d''attesa'
        ELSE 'Ti sei ritirato dall''evento'
      END,
      'is_participating', false
    );
  ELSE
    -- User is not participating, add them
    SELECT COUNT(*) INTO current_participants
    FROM public.event_participants 
    WHERE event_id = event_id_param AND status = 'confirmed';
    
    IF max_participants_var IS NOT NULL AND current_participants >= max_participants_var THEN
      -- Event is full, add to waitlist
      INSERT INTO public.event_participants (event_id, user_id, status)
      VALUES (event_id_param, user_id_var, 'waitlist');
      
      RETURN jsonb_build_object(
        'success', true, 
        'message', 'Evento al completo! Sei stato aggiunto alla lista d''attesa',
        'is_participating', true,
        'is_waitlist', true
      );
    ELSE
      -- Space available, confirm participation
      INSERT INTO public.event_participants (event_id, user_id, status)
      VALUES (event_id_param, user_id_var, 'confirmed');
      
      RETURN jsonb_build_object(
        'success', true, 
        'message', 'Ti sei iscritto all''evento',
        'is_participating', true,
        'is_waitlist', false
      );
    END IF;
  END IF;
END;
$function$;

-- Update the get_events_with_participants function to only count confirmed participants
CREATE OR REPLACE FUNCTION public.get_events_with_participants()
RETURNS TABLE(id uuid, user_id uuid, title text, description text, start_date timestamp with time zone, end_date timestamp with time zone, location_name text, location_address text, event_type event_type, cover_image_url text, max_participants integer, is_paid boolean, ticket_price numeric, payment_method text, payment_instructions text, created_at timestamp with time zone, updated_at timestamp with time zone, participant_count bigint, creator_name text, creator_avatar text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT 
    e.id,
    e.user_id,
    e.title,
    e.description,
    e.start_date,
    e.end_date,
    e.location_name,
    e.location_address,
    e.event_type,
    e.cover_image_url,
    e.max_participants,
    e.is_paid,
    e.ticket_price,
    e.payment_method,
    e.payment_instructions,
    e.created_at,
    e.updated_at,
    COALESCE(COUNT(CASE WHEN ep.status = 'confirmed' THEN ep.user_id END), 0) as participant_count,
    p.display_name as creator_name,
    p.avatar_url as creator_avatar
  FROM public.events e
  LEFT JOIN public.event_participants ep ON e.id = ep.event_id
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  GROUP BY e.id, p.display_name, p.avatar_url
  ORDER BY e.start_date ASC;
$function$;

-- Create function to get event participants with their profiles
CREATE OR REPLACE FUNCTION public.get_event_participants(event_id_param uuid)
RETURNS TABLE(
  user_id uuid, 
  nickname text, 
  display_name text, 
  avatar_url text, 
  status text, 
  joined_at timestamp with time zone
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT 
    ep.user_id,
    p.nickname,
    p.display_name,
    p.avatar_url,
    ep.status,
    ep.joined_at
  FROM public.event_participants ep
  LEFT JOIN public.profiles p ON ep.user_id = p.user_id
  WHERE ep.event_id = event_id_param
  ORDER BY 
    CASE WHEN ep.status = 'confirmed' THEN 1 ELSE 2 END,
    ep.joined_at ASC;
$function$;

-- Create function to check user participation status
CREATE OR REPLACE FUNCTION public.get_user_event_status(event_id_param uuid)
RETURNS TABLE(is_participating boolean, status text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT 
    EXISTS(
      SELECT 1 FROM public.event_participants 
      WHERE event_id = event_id_param AND user_id = auth.uid()
    ) as is_participating,
    COALESCE(
      (SELECT ep.status FROM public.event_participants ep 
       WHERE ep.event_id = event_id_param AND ep.user_id = auth.uid() LIMIT 1), 
      'not_participating'
    ) as status;
$function$;