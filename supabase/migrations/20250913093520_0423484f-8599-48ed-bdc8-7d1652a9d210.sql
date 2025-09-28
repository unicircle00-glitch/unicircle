-- Add GDPR/Privacy compliance fields to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS privacy_accepted_at timestamp with time zone;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS terms_accepted_at timestamp with time zone;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS cookie_preferences jsonb DEFAULT '{"essential": true, "analytics": false, "marketing": false, "accepted_at": null}'::jsonb;

-- Create a table for guest cookie preferences (non-logged users)
CREATE TABLE IF NOT EXISTS public.guest_cookie_preferences (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id text NOT NULL UNIQUE,
  preferences jsonb NOT NULL DEFAULT '{"essential": true, "analytics": false, "marketing": false, "accepted_at": null}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on guest preferences
ALTER TABLE public.guest_cookie_preferences ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert/update their own session preferences
CREATE POLICY "Users can manage their session cookie preferences" 
ON public.guest_cookie_preferences 
FOR ALL 
USING (true) 
WITH CHECK (true);

-- Create function to update cookie preferences with realtime
CREATE OR REPLACE FUNCTION public.update_cookie_preferences(preferences_param jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid := auth.uid();
  result jsonb;
BEGIN
  IF current_user_id IS NOT NULL THEN
    -- Update logged user preferences
    UPDATE public.profiles 
    SET 
      cookie_preferences = preferences_param,
      updated_at = now()
    WHERE user_id = current_user_id
    RETURNING cookie_preferences INTO result;
  ELSE
    -- For non-logged users, they should manage via session
    result := preferences_param;
  END IF;
  
  RETURN result;
END;
$$;

-- Create function to accept privacy terms
CREATE OR REPLACE FUNCTION public.accept_privacy_terms()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid := auth.uid();
  acceptance_time timestamp with time zone := now();
BEGIN
  IF current_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'User not authenticated');
  END IF;

  UPDATE public.profiles 
  SET 
    privacy_accepted_at = acceptance_time,
    terms_accepted_at = acceptance_time,
    updated_at = now()
  WHERE user_id = current_user_id;
  
  RETURN jsonb_build_object(
    'success', true, 
    'privacy_accepted_at', acceptance_time,
    'terms_accepted_at', acceptance_time
  );
END;
$$;

COMMENT ON FUNCTION public.update_cookie_preferences(jsonb) IS 'Updates user cookie preferences with realtime sync';
COMMENT ON FUNCTION public.accept_privacy_terms() IS 'Records user acceptance of privacy policy and terms';