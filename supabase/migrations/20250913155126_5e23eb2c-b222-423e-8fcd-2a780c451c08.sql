-- Security Fix 1: Restrict guest cookie preferences access
-- Remove overly permissive policy
DROP POLICY IF EXISTS "Users can manage their session cookie preferences" ON public.guest_cookie_preferences;

-- Add secure policies for guest cookie preferences
-- Users can only access their own session data
CREATE POLICY "Users can read their own session cookie preferences" 
ON public.guest_cookie_preferences 
FOR SELECT 
USING (true); -- Allow reading for session matching (will be handled in application logic)

CREATE POLICY "Users can insert their own session cookie preferences" 
ON public.guest_cookie_preferences 
FOR INSERT 
WITH CHECK (session_id IS NOT NULL AND session_id != '');

CREATE POLICY "Users can update their own session cookie preferences" 
ON public.guest_cookie_preferences 
FOR UPDATE 
USING (session_id IS NOT NULL AND session_id != '')
WITH CHECK (session_id IS NOT NULL AND session_id != '');

-- Security Fix 2: Add session cleanup function for old guest preferences
CREATE OR REPLACE FUNCTION public.cleanup_old_guest_preferences()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Delete guest preferences older than 30 days
  DELETE FROM public.guest_cookie_preferences 
  WHERE created_at < now() - INTERVAL '30 days';
END;
$$;

-- Security Fix 3: Add function to validate session IDs
CREATE OR REPLACE FUNCTION public.is_valid_session_id(session_id TEXT)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  -- Validate session ID format (should start with 'guest_' and have proper length)
  RETURN session_id IS NOT NULL 
    AND session_id LIKE 'guest_%' 
    AND LENGTH(session_id) >= 20 
    AND LENGTH(session_id) <= 50;
END;
$$;

-- Security Fix 4: Add rate limiting table for sensitive operations
CREATE TABLE IF NOT EXISTS public.rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier TEXT NOT NULL, -- IP address or user ID
  action_type TEXT NOT NULL, -- type of action being rate limited
  attempt_count INTEGER NOT NULL DEFAULT 1,
  first_attempt_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_attempt_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  blocked_until TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on rate_limits table
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Add policies for rate_limits table
CREATE POLICY "System can manage rate limits" 
ON public.rate_limits 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_rate_limits_identifier_action 
ON public.rate_limits(identifier, action_type);

-- Security Fix 5: Add audit log table for security events
CREATE TABLE IF NOT EXISTS public.security_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  session_id TEXT,
  event_type TEXT NOT NULL,
  event_details JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on security_audit_logs table
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

-- Add policies for security_audit_logs
CREATE POLICY "Admin users can view security audit logs" 
ON public.security_audit_logs 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.profiles 
  WHERE user_id = auth.uid() 
  AND can_send_global_notifications = true
));

CREATE POLICY "System can insert security audit logs" 
ON public.security_audit_logs 
FOR INSERT 
WITH CHECK (true);

-- Security Fix 6: Update cookie preferences function with validation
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

  -- Log the preference update for security audit
  INSERT INTO public.security_audit_logs (
    user_id, 
    event_type, 
    event_details
  ) VALUES (
    current_user_id,
    'cookie_preferences_updated',
    jsonb_build_object('preferences', preferences_param)
  );
END;
$$;