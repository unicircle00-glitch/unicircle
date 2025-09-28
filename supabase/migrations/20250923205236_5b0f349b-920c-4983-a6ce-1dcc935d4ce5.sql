-- Clean up redundant profiles policies and create a clear policy for activity profiles
DROP POLICY IF EXISTS "profiles_public_safe_access" ON profiles;
DROP POLICY IF EXISTS "profiles_public_safe_access_only" ON profiles;
DROP POLICY IF EXISTS "profiles_select_public_safe_fields" ON profiles;

-- Create a clear policy for publicly accessible profiles (activities, officials, active tutors)
CREATE POLICY "profiles_public_viewable" 
ON profiles 
FOR SELECT 
USING (
  user_type = 'activity'::user_type OR 
  user_type = 'official'::user_type OR 
  (user_type = 'tutor'::user_type AND is_tutor_active = true)
);