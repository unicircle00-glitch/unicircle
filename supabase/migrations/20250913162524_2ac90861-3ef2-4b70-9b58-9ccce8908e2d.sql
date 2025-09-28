-- Add RLS policies for event cover uploads to avatars bucket

-- Policy to allow users to upload their own event covers
CREATE POLICY "Users can upload event covers" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'avatars' 
  AND (storage.foldername(name))[1] = 'event-covers'
  AND auth.uid()::text = (storage.foldername(name))[2]
);

-- Policy to allow users to update their own event covers  
CREATE POLICY "Users can update their own event covers" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'avatars' 
  AND (storage.foldername(name))[1] = 'event-covers'
  AND auth.uid()::text = (storage.foldername(name))[2]
)
WITH CHECK (
  bucket_id = 'avatars' 
  AND (storage.foldername(name))[1] = 'event-covers'
  AND auth.uid()::text = (storage.foldername(name))[2]
);

-- Policy to allow users to delete their own event covers
CREATE POLICY "Users can delete their own event covers" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'avatars' 
  AND (storage.foldername(name))[1] = 'event-covers'
  AND auth.uid()::text = (storage.foldername(name))[2]
);

-- Policy to allow public viewing of event covers
CREATE POLICY "Event covers are publicly viewable" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'avatars' 
  AND (storage.foldername(name))[1] = 'event-covers'
);