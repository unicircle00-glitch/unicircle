-- Add activity_type column to distinguish between physical and online activities
ALTER TABLE public.profiles 
ADD COLUMN activity_type text DEFAULT 'physical';