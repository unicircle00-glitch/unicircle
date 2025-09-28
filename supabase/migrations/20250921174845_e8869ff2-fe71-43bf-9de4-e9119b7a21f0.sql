-- Fix security issue: Set search_path for functions that don't have it
-- This addresses the "Function Search Path Mutable" warning

-- Update existing functions to have search_path set
ALTER FUNCTION public.update_email_events_updated_at_column() SET search_path = public;
ALTER FUNCTION public.update_feedback_updated_at_column() SET search_path = public;