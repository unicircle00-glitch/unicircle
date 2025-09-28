-- First, let's check the current user_type enum
SELECT enumlabel FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_type');

-- Add a roles array field to support multiple user types
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS roles text[] DEFAULT ARRAY['student'];

-- Update existing records to populate roles based on current user_type and is_tutor_active
UPDATE public.profiles SET roles = 
  CASE 
    WHEN is_tutor_active = true AND user_type = 'student' THEN ARRAY['student', 'tutor']
    WHEN user_type = 'student' THEN ARRAY['student']
    WHEN user_type = 'tutor' THEN ARRAY['tutor']
    WHEN user_type = 'activity' THEN ARRAY['activity']
    WHEN user_type = 'official' THEN ARRAY['official']
    ELSE ARRAY[user_type::text]
  END;

-- Create a function to update roles when tutor mode is activated/deactivated
CREATE OR REPLACE FUNCTION public.update_user_roles()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update roles
DROP TRIGGER IF EXISTS update_user_roles_trigger ON public.profiles;
CREATE TRIGGER update_user_roles_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_user_roles();

-- Update the get_public_tutors function to use roles array
CREATE OR REPLACE FUNCTION public.get_public_tutors()
RETURNS TABLE(
  user_id uuid, 
  display_name text, 
  avatar_url text, 
  subjects_taught text[], 
  tutor_university text, 
  tutor_degree text, 
  tutor_bio text, 
  price_range text, 
  address_city text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT 
    p.user_id,
    COALESCE(p.display_name, p.nickname, 'Tutor') as display_name,
    p.avatar_url,
    p.subjects_taught,
    p.tutor_university,
    p.tutor_degree,
    p.tutor_bio,
    p.price_range,
    p.address_city
  FROM public.profiles p
  WHERE p.is_tutor_active = true
  AND 'tutor' = ANY(p.roles) -- Use roles array instead of user_type
  ORDER BY p.display_name;
$function$;