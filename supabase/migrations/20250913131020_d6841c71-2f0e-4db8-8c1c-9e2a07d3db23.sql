-- Add GPS coordinates and full address fields for activity profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS address_coordinates jsonb,
ADD COLUMN IF NOT EXISTS full_address text;

-- Create index for address coordinates  
CREATE INDEX IF NOT EXISTS idx_profiles_address_coordinates ON public.profiles USING GIN(address_coordinates);

-- Create index for full address search
CREATE INDEX IF NOT EXISTS idx_profiles_full_address ON public.profiles (full_address);

COMMENT ON COLUMN public.profiles.address_coordinates IS 'GPS coordinates as JSON object with lat and lng properties for physical activities';
COMMENT ON COLUMN public.profiles.full_address IS 'Complete formatted address string for physical activities';