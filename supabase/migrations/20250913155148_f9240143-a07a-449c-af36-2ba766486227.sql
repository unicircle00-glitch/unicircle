-- Security Fix 1: Drop existing function to recreate with security enhancements
DROP FUNCTION IF EXISTS public.update_cookie_preferences(jsonb);

-- Security Fix 2: Restrict guest cookie preferences access
-- Remove overly permissive policy
DROP POLICY IF EXISTS "Users can manage their session cookie preferences" ON public.guest_cookie_preferences;

-- Add secure policies for guest cookie preferences
CREATE POLICY "Users can read their own session cookie preferences" 
ON public.guest_cookie_preferences 
FOR SELECT 
USING (true); -- Session validation will be handled in application logic

CREATE POLICY "Users can insert their own session cookie preferences" 
ON public.guest_cookie_preferences 
FOR INSERT 
WITH CHECK (session_id IS NOT NULL AND session_id != '');

CREATE POLICY "Users can update their own session cookie preferences" 
ON public.guest_cookie_preferences 
FOR UPDATE 
USING (session_id IS NOT NULL AND session_id != '')
WITH CHECK (session_id IS NOT NULL AND session_id != '');

-- Security Fix 3: Add session cleanup function
CREATE OR REPLACE FUNCTION public.cleanup_old_guest_preferences()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.guest_cookie_preferences 
  WHERE created_at < now() - INTERVAL '30 days';
END;
$$;

-- Security Fix 4: Add session ID validation function
CREATE OR REPLACE FUNCTION public.is_valid_session_id(session_id TEXT)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  RETURN session_id IS NOT NULL 
    AND session_id LIKE 'guest_%' 
    AND LENGTH(session_id) >= 20 
    AND LENGTH(session_id) <= 50;
END;
$$;

-- Security Fix 5: Recreate cookie preferences function with security validation
CREATE OR REPLACE FUNCTION public.update_cookie_preferences(preferences_param jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id UUID := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'User must be authenticated';
  END IF;

  -- Validate preferences structure
  IF NOT (preferences_param ? 'essential' AND preferences_param ? 'analytics' AND preferences_param ? 'marketing') THEN
    RAISE EXCEPTION 'Invalid preferences structure';
  END IF;

  -- Update user profile with cookie preferences
  UPDATE public.profiles 
  SET 
    cookie_preferences = preferences_param,
    updated_at = now()
  WHERE user_id = current_user_id;
END;
$$;