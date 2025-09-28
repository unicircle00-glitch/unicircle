-- Clean up duplicate storage policies for profile-logos bucket
-- Remove all existing policies first
DROP POLICY IF EXISTS "Users can upload their own profile images" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own profile images" ON storage.objects;  
DROP POLICY IF EXISTS "Users can update their own profile images" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own profile images" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own profile logo" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own profile logo" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own profile logo" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view profile images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can manage all profile logos" ON storage.objects;

-- Create clean, non-conflicting policies for profile-logos bucket
CREATE POLICY "Allow authenticated users to upload their profile images"
ON storage.objects FOR INSERT 
TO public
WITH CHECK (
  bucket_id = 'profile-logos' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Allow users to view their own profile images"
ON storage.objects FOR SELECT
TO public
USING (
  bucket_id = 'profile-logos' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Allow public to view all profile images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'profile-logos');

CREATE POLICY "Allow users to update their own profile images"
ON storage.objects FOR UPDATE
TO public
USING (
  bucket_id = 'profile-logos' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Allow users to delete their own profile images" 
ON storage.objects FOR DELETE
TO public
USING (
  bucket_id = 'profile-logos' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1] = auth.uid()::text
);