-- Fix function search path security issue
DROP FUNCTION IF EXISTS cleanup_moderation_cache();

CREATE OR REPLACE FUNCTION cleanup_moderation_cache()
RETURNS void 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.moderation_cache WHERE expires_at < now();
END;
$$;