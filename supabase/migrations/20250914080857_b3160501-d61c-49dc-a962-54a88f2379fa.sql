-- Fix critical security vulnerability in feedback table
-- Remove public SELECT access and ensure only authenticated admin users can read feedback

-- First, revoke the direct table privilege that's bypassing RLS
REVOKE SELECT ON public.feedback FROM anon;
REVOKE SELECT ON public.feedback FROM authenticated;

-- Grant back SELECT only to authenticated users (RLS will still apply)
GRANT SELECT ON public.feedback TO authenticated;

-- Ensure the admin-only SELECT policy is restrictive
DROP POLICY IF EXISTS "Admin users can view all feedback" ON public.feedback;

-- Create a more explicit admin-only SELECT policy
CREATE POLICY "Only admin users can view feedback data" 
ON public.feedback 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.can_send_global_notifications = true
  )
);

-- Ensure INSERT policy allows feedback submission but doesn't expose existing data
DROP POLICY IF EXISTS "Anyone can submit feedback" ON public.feedback;

CREATE POLICY "Anyone can submit feedback" 
ON public.feedback 
FOR INSERT 
TO anon, authenticated
WITH CHECK (true);

-- Ensure UPDATE policy is also admin-only
DROP POLICY IF EXISTS "Admin users can update feedback" ON public.feedback;

CREATE POLICY "Admin users can update feedback" 
ON public.feedback 
FOR UPDATE 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.can_send_global_notifications = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.can_send_global_notifications = true
  )
);