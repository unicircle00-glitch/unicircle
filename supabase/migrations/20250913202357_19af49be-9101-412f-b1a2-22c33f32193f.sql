-- Fix RLS policies for notifications table to allow system notifications

-- First, drop the existing restrictive policy if it exists
DROP POLICY IF EXISTS "Users can create their own notifications" ON public.notifications;

-- Create a new policy that allows inserting notifications by authenticated users
-- This is needed for system notifications like hosting requests, approvals, etc.
CREATE POLICY "System can create notifications" 
ON public.notifications 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

-- Keep the existing policies for SELECT and UPDATE
-- Users can view their own notifications (this should already exist)
-- Users can update their own notifications (this should already exist)