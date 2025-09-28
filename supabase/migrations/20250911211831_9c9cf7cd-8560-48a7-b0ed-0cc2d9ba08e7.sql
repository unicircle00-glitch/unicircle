-- Part 1: Add enum value and basic fields
ALTER TYPE user_type ADD VALUE 'official';

-- Add verification and official fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN is_verified boolean DEFAULT false,
ADD COLUMN is_official boolean DEFAULT false,
ADD COLUMN can_send_global_notifications boolean DEFAULT false;

-- Create indexes for performance
CREATE INDEX idx_profiles_verified ON public.profiles(is_verified) WHERE is_verified = true;
CREATE INDEX idx_profiles_official ON public.profiles(is_official) WHERE is_official = true;

-- Rename activity_followers to user_followers to support both activities and official profiles
ALTER TABLE public.activity_followers RENAME TO user_followers;

-- Create global notifications table
CREATE TABLE public.global_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  notification_type text DEFAULT 'announcement',
  data jsonb DEFAULT '{}',
  target_audience jsonb DEFAULT '{"all": true}',
  is_active boolean DEFAULT true,
  scheduled_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on global_notifications
ALTER TABLE public.global_notifications ENABLE ROW LEVEL SECURITY;