-- Create the profile_pictures bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('profile_pictures', 'profile_pictures', true)
ON CONFLICT (id) DO NOTHING;

-- Add profile_image column to profiles table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'profiles' 
                   AND column_name = 'profile_image' 
                   AND table_schema = 'public') THEN
        ALTER TABLE public.profiles ADD COLUMN profile_image text;
    END IF;
END $$;

-- Clean up any existing policies for profile_pictures bucket
DROP POLICY IF EXISTS "Users can upload profile pictures" ON storage.objects;
DROP POLICY IF EXISTS "Users can update profile pictures" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete profile pictures" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view profile pictures" ON storage.objects;

-- Create RLS policies for profile_pictures bucket
CREATE POLICY "Authenticated users can upload their profile picture"
ON storage.objects FOR INSERT 
TO public
WITH CHECK (
  bucket_id = 'profile_pictures' 
  AND auth.uid() IS NOT NULL
  AND name = auth.uid()::text || '.jpg'
);

CREATE POLICY "Users can update their own profile picture"
ON storage.objects FOR UPDATE
TO public
USING (
  bucket_id = 'profile_pictures' 
  AND auth.uid() IS NOT NULL
  AND name = auth.uid()::text || '.jpg'
);

CREATE POLICY "Users can delete their own profile picture"
ON storage.objects FOR DELETE
TO public
USING (
  bucket_id = 'profile_pictures' 
  AND auth.uid() IS NOT NULL
  AND name = auth.uid()::text || '.jpg'
);

CREATE POLICY "Anyone can view profile pictures"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'profile_pictures');