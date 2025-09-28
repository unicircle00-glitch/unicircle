-- Improve feedback table security with security definer function to prevent RLS recursion
-- This creates a more robust admin check that cannot cause infinite recursion issues

-- 1. Create a security definer function for admin check
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN AS $$
  SELECT COALESCE(
    (SELECT can_send_global_notifications 
     FROM public.profiles 
     WHERE user_id = auth.uid()), 
    false
  );
$$ LANGUAGE SQL SECURITY DEFINER STABLE SET search_path = public;

-- 2. Drop existing policies that directly reference profiles table
DROP POLICY IF EXISTS "Only admin users can view feedback data" ON public.feedback;
DROP POLICY IF EXISTS "Admin users can update feedback" ON public.feedback;

-- 3. Create improved policies using the security definer function
CREATE POLICY "Only admin users can view feedback data" 
ON public.feedback 
FOR SELECT 
TO authenticated
USING (public.is_current_user_admin());

CREATE POLICY "Admin users can update feedback" 
ON public.feedback 
FOR UPDATE 
TO authenticated
USING (public.is_current_user_admin())
WITH CHECK (public.is_current_user_admin());

-- 4. Ensure the INSERT policy remains accessible for feedback submission
-- (This policy is already correctly configured)