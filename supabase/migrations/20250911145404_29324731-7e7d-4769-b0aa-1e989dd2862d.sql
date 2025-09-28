-- Create friendships table for connection requests and friendships
CREATE TABLE public.friendships (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  requester_id uuid NOT NULL,
  addressee_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'blocked')),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  accepted_at timestamp with time zone,
  
  -- Ensure no duplicate friendship requests between same users
  CONSTRAINT unique_friendship UNIQUE (requester_id, addressee_id),
  -- Prevent self-friendships
  CONSTRAINT no_self_friendship CHECK (requester_id != addressee_id)
);

-- Enable RLS
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;

-- RLS Policies for friendships
CREATE POLICY "Users can view their own friendships" 
ON public.friendships 
FOR SELECT 
USING (auth.uid() = requester_id OR auth.uid() = addressee_id);

CREATE POLICY "Users can create friendship requests" 
ON public.friendships 
FOR INSERT 
WITH CHECK (auth.uid() = requester_id);

CREATE POLICY "Users can update friendships they're involved in" 
ON public.friendships 
FOR UPDATE 
USING (auth.uid() = requester_id OR auth.uid() = addressee_id);

CREATE POLICY "Users can delete their own friendship requests" 
ON public.friendships 
FOR DELETE 
USING (auth.uid() = requester_id OR auth.uid() = addressee_id);

-- Create notifications table for friendship and other notifications
CREATE TABLE public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  type text NOT NULL, -- 'friendship_request', 'friendship_accepted', 'friendship_rejected', 'message', etc.
  title text NOT NULL,
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  data jsonb, -- Additional data like friendship_id, conversation_id, etc.
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS for notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for notifications
CREATE POLICY "Users can view their own notifications" 
ON public.notifications 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" 
ON public.notifications 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Add updated_at trigger for friendships
CREATE TRIGGER update_friendships_updated_at
  BEFORE UPDATE ON public.friendships
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to send friendship request
CREATE OR REPLACE FUNCTION public.send_friendship_request(addressee_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid;
  existing_friendship uuid;
  friendship_id uuid;
  addressee_profile RECORD;
  requester_profile RECORD;
BEGIN
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
  END IF;
  
  IF current_user_id = addressee_user_id THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non puoi inviare una richiesta a te stesso');
  END IF;
  
  -- Check if friendship already exists in either direction
  SELECT id INTO existing_friendship
  FROM public.friendships
  WHERE (requester_id = current_user_id AND addressee_id = addressee_user_id)
     OR (requester_id = addressee_user_id AND addressee_id = current_user_id);
  
  IF existing_friendship IS NOT NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Esiste già una connessione con questo utente');
  END IF;
  
  -- Create friendship request
  INSERT INTO public.friendships (requester_id, addressee_id, status)
  VALUES (current_user_id, addressee_user_id, 'pending')
  RETURNING id INTO friendship_id;
  
  -- Get user profiles for notification
  SELECT display_name, avatar_url INTO requester_profile
  FROM public.profiles WHERE user_id = current_user_id;
  
  SELECT display_name INTO addressee_profile
  FROM public.profiles WHERE user_id = addressee_user_id;
  
  -- Create notification for addressee
  INSERT INTO public.notifications (user_id, type, title, message, data)
  VALUES (
    addressee_user_id,
    'friendship_request',
    'Nuova richiesta di connessione',
    format('%s ti ha inviato una richiesta di connessione', COALESCE(requester_profile.display_name, 'Un utente')),
    jsonb_build_object('friendship_id', friendship_id, 'requester_id', current_user_id)
  );
  
  RETURN jsonb_build_object('success', true, 'message', 'Richiesta di connessione inviata', 'friendship_id', friendship_id);
END;
$$;

-- Function to respond to friendship request (accept/reject)
CREATE OR REPLACE FUNCTION public.respond_to_friendship_request(friendship_id_param uuid, response text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid;
  friendship_record RECORD;
  requester_profile RECORD;
  addressee_profile RECORD;
BEGIN
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
  END IF;
  
  IF response NOT IN ('accepted', 'rejected') THEN
    RETURN jsonb_build_object('success', false, 'message', 'Risposta non valida');
  END IF;
  
  -- Get friendship record
  SELECT * INTO friendship_record
  FROM public.friendships
  WHERE id = friendship_id_param AND addressee_id = current_user_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Richiesta di amicizia non trovata');
  END IF;
  
  -- Update friendship status
  UPDATE public.friendships
  SET status = response, 
      updated_at = now(),
      accepted_at = CASE WHEN response = 'accepted' THEN now() ELSE NULL END
  WHERE id = friendship_id_param;
  
  -- Get user profiles for notification
  SELECT display_name INTO addressee_profile
  FROM public.profiles WHERE user_id = current_user_id;
  
  -- Create notification for requester
  INSERT INTO public.notifications (user_id, type, title, message, data)
  VALUES (
    friendship_record.requester_id,
    CASE WHEN response = 'accepted' THEN 'friendship_accepted' ELSE 'friendship_rejected' END,
    CASE WHEN response = 'accepted' THEN 'Richiesta accettata!' ELSE 'Richiesta non accettata' END,
    CASE 
      WHEN response = 'accepted' THEN
        format('%s ha accettato la tua richiesta. Ora siete connessi!', COALESCE(addressee_profile.display_name, 'L''utente'))
      ELSE
        format('La tua richiesta a %s non è stata accettata.', COALESCE(addressee_profile.display_name, 'questo utente'))
    END,
    jsonb_build_object('friendship_id', friendship_id_param, 'addressee_id', current_user_id)
  );
  
  RETURN jsonb_build_object(
    'success', true, 
    'message', 
    CASE WHEN response = 'accepted' THEN 'Richiesta accettata!' ELSE 'Richiesta rifiutata' END
  );
END;
$$;

-- Function to remove friendship
CREATE OR REPLACE FUNCTION public.remove_friendship(friendship_id_param uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid;
  friendship_record RECORD;
  other_user_id uuid;
  other_user_profile RECORD;
  current_user_profile RECORD;
BEGIN
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Non autenticato');
  END IF;
  
  -- Get friendship record
  SELECT * INTO friendship_record
  FROM public.friendships
  WHERE id = friendship_id_param 
    AND (requester_id = current_user_id OR addressee_id = current_user_id);
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Connessione non trovata');
  END IF;
  
  -- Determine other user
  other_user_id := CASE 
    WHEN friendship_record.requester_id = current_user_id THEN friendship_record.addressee_id
    ELSE friendship_record.requester_id
  END;
  
  -- Get profiles for notification
  SELECT display_name INTO current_user_profile
  FROM public.profiles WHERE user_id = current_user_id;
  
  -- Delete friendship
  DELETE FROM public.friendships WHERE id = friendship_id_param;
  
  -- Notify other user (optional)
  INSERT INTO public.notifications (user_id, type, title, message, data)
  VALUES (
    other_user_id,
    'friendship_removed',
    'Connessione rimossa',
    format('%s ha rimosso la vostra connessione.', COALESCE(current_user_profile.display_name, 'Un utente')),
    jsonb_build_object('removed_by', current_user_id)
  );
  
  RETURN jsonb_build_object('success', true, 'message', 'Connessione rimossa');
END;
$$;

-- Function to get friendship status between two users
CREATE OR REPLACE FUNCTION public.get_friendship_status(other_user_id uuid)
RETURNS TABLE(status text, friendship_id uuid, is_requester boolean)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    f.status,
    f.id as friendship_id,
    f.requester_id = auth.uid() as is_requester
  FROM public.friendships f
  WHERE (f.requester_id = auth.uid() AND f.addressee_id = other_user_id)
     OR (f.requester_id = other_user_id AND f.addressee_id = auth.uid())
  LIMIT 1;
$$;