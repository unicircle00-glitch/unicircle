-- Create dedicated profile-logos bucket and fix storage policies

-- Create profile-logos bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('profile-logos', 'profile-logos', true)
ON CONFLICT (id) DO NOTHING;

-- Drop existing avatar upload policies to recreate them properly
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;

-- Create comprehensive policies for profile-logos bucket
-- Public access for reading (for public avatars)
CREATE POLICY "Profile logos are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'profile-logos');

-- Users can upload their own profile logos
CREATE POLICY "Users can upload their own profile logo" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'profile-logos' 
  AND auth.uid() IS NOT NULL 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Users can update their own profile logos
CREATE POLICY "Users can update their own profile logo" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'profile-logos' 
  AND auth.uid() IS NOT NULL 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Users can delete their own profile logos
CREATE POLICY "Users can delete their own profile logo" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'profile-logos' 
  AND auth.uid() IS NOT NULL 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Admin users can manage all profile logos
CREATE POLICY "Admins can manage all profile logos" 
ON storage.objects 
FOR ALL 
USING (
  bucket_id = 'profile-logos' 
  AND auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() 
    AND can_send_global_notifications = true
  )
);

-- Keep existing avatars bucket policies for backward compatibility (event images, etc.)
-- Recreate essential avatar policies
CREATE POLICY "Avatar images are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'avatars' 
  AND auth.uid() IS NOT NULL 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can update their own avatar" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'avatars' 
  AND auth.uid() IS NOT NULL 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can delete their own avatar" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'avatars' 
  AND auth.uid() IS NOT NULL 
  AND (storage.foldername(name))[1] = auth.uid()::text
);