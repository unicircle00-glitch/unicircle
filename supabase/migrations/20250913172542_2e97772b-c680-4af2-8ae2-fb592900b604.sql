-- Fix storage policies for avatar uploads
-- Drop and recreate the avatar upload policy with proper conditions

DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;

-- Create proper avatar upload policy
CREATE POLICY "Users can upload their own avatar" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'avatars' 
  AND auth.uid() IS NOT NULL 
  AND (storage.foldername(name))[1] = auth.uid()::text
);