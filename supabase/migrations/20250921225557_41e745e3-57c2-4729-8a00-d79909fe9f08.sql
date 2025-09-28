-- Create profile-logos storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-logos', 'profile-logos', true)
ON CONFLICT (id) DO NOTHING;

-- Create RLS policies for profile-logos bucket
-- Allow users to upload their own profile images
CREATE POLICY "Users can upload their own profile images"
  ON storage.objects 
  FOR INSERT 
  WITH CHECK (
    bucket_id = 'profile-logos' 
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND auth.uid() IS NOT NULL
  );

-- Allow users to view their own profile images
CREATE POLICY "Users can view their own profile images"
  ON storage.objects 
  FOR SELECT 
  USING (
    bucket_id = 'profile-logos' 
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND auth.uid() IS NOT NULL
  );

-- Allow users to update their own profile images
CREATE POLICY "Users can update their own profile images"
  ON storage.objects 
  FOR UPDATE 
  USING (
    bucket_id = 'profile-logos' 
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND auth.uid() IS NOT NULL
  );

-- Allow users to delete their own profile images
CREATE POLICY "Users can delete their own profile images"
  ON storage.objects 
  FOR DELETE 
  USING (
    bucket_id = 'profile-logos' 
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND auth.uid() IS NOT NULL
  );

-- Allow public access to view profile images (for display purposes)
CREATE POLICY "Anyone can view profile images"
  ON storage.objects 
  FOR SELECT 
  USING (bucket_id = 'profile-logos');