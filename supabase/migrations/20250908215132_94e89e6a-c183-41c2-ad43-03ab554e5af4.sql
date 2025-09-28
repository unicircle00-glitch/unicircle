-- Drop the overly permissive policy that allows any authenticated user to see all profiles
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;

-- Drop duplicate policy to clean up
DROP POLICY IF EXISTS "Users can view their own complete profile" ON public.profiles;

-- The remaining "Users can view own profile" policy is correct and secure
-- It only allows users to see their own profile: (auth.uid() = user_id)

-- Let's verify we have the right policies by checking what remains:
-- 1. "Users can view own profile" - allows authenticated users to see only their own profile
-- 2. "Restricted public discovery for tutors and activities" - blocks direct public access
-- 3. "Users can insert their own profile" - allows users to create their own profile 
-- 4. "Users can update their own profile" - allows users to update their own profile

-- All sensitive data (phone numbers, full names, etc.) is now properly protected