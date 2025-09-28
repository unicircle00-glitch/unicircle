-- SECURITY ANALYSIS: Review and strengthen bookings table security

-- 1) First, let's see the current policies on bookings table
SELECT 
  schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE tablename = 'bookings' 
ORDER BY policyname;

-- 2) Check if there are any functions that might expose booking data
SELECT 
  routine_name, 
  routine_definition
FROM information_schema.routines 
WHERE routine_definition ILIKE '%bookings%' 
AND routine_schema = 'public';

-- 3) Verify the table structure and constraints
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'bookings' 
AND table_schema = 'public'
ORDER BY ordinal_position;