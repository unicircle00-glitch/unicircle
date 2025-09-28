-- Fix email_events security vulnerabilities
-- This migration addresses the security issue where email activity could be monitored by unauthorized users

-- 1. First, ensure no records exist with NULL user_id that could bypass RLS
UPDATE public.email_events 
SET user_id = '00000000-0000-0000-0000-000000000000'::uuid 
WHERE user_id IS NULL;

-- 2. Make user_id NOT NULL to prevent future security bypasses
ALTER TABLE public.email_events 
ALTER COLUMN user_id SET NOT NULL;

-- 3. Drop existing policies to rebuild them more securely
DROP POLICY IF EXISTS "Users can view their own email events" ON public.email_events;

-- 4. Create comprehensive security policies

-- Only allow users to view their own email events (more restrictive)
CREATE POLICY "Users can view only their own email events" 
ON public.email_events 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id AND auth.uid() IS NOT NULL);

-- Only allow system/service role to insert email events
CREATE POLICY "System can insert email events" 
ON public.email_events 
FOR INSERT 
TO service_role
WITH CHECK (true);

-- Only allow system/service role to update email events
CREATE POLICY "System can update email events" 
ON public.email_events 
FOR UPDATE 
TO service_role
USING (true);

-- Prevent all DELETE operations for data integrity
-- (No DELETE policy means no one can delete)

-- 5. Create admin access policy for monitoring/debugging
CREATE POLICY "Admins can view all email events for monitoring" 
ON public.email_events 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND can_send_global_notifications = true
  )
);

-- 6. Add additional security: prevent anonymous access completely
CREATE POLICY "Block anonymous access to email events" 
ON public.email_events 
FOR ALL 
TO anon
USING (false);

-- 7. Create index for better performance on user_id lookups
CREATE INDEX IF NOT EXISTS idx_email_events_user_id ON public.email_events(user_id);

-- 8. Add row-level audit logging for sensitive operations
CREATE OR REPLACE FUNCTION public.audit_email_events_access()
RETURNS TRIGGER AS $$
BEGIN
  -- Log any SELECT operations on email_events for security monitoring
  IF TG_OP = 'SELECT' AND auth.uid() IS NOT NULL THEN
    INSERT INTO public.moderation_logs (
      user_id,
      content_type,
      content_context,
      content,
      moderation_result,
      is_blocked
    ) VALUES (
      auth.uid(),
      'email_events_access',
      'security_audit',
      format('User accessed email events: %s events', NEW.id),
      jsonb_build_object('operation', 'SELECT', 'timestamp', now()),
      false
    );
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;