-- Fix the search path security issue for update_user_roles function
CREATE OR REPLACE FUNCTION public.update_user_roles()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update roles array based on user_type and is_tutor_active
  IF NEW.is_tutor_active = true AND NEW.user_type = 'student' THEN
    NEW.roles := ARRAY['student', 'tutor'];
  ELSIF NEW.is_tutor_active = false AND NEW.user_type = 'student' THEN
    NEW.roles := ARRAY['student'];
  ELSIF NEW.user_type = 'tutor' THEN
    NEW.roles := ARRAY['tutor'];
  ELSIF NEW.user_type = 'activity' THEN
    NEW.roles := ARRAY['activity'];
  ELSIF NEW.user_type = 'official' THEN
    NEW.roles := ARRAY['official'];
  ELSE
    NEW.roles := ARRAY[NEW.user_type::text];
  END IF;
  
  RETURN NEW;
END;
$$;