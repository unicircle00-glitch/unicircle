-- Function to sync event location data when activity profile is updated
CREATE OR REPLACE FUNCTION sync_event_locations_on_activity_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Check if location-related fields have changed
  IF (OLD.activity_name IS DISTINCT FROM NEW.activity_name) OR
     (OLD.full_address IS DISTINCT FROM NEW.full_address) OR
     (OLD.address_city IS DISTINCT FROM NEW.address_city) OR
     (OLD.address_coordinates IS DISTINCT FROM NEW.address_coordinates) THEN
    
    -- Update all events that are hosted by this activity
    UPDATE public.events
    SET 
      location_name = NEW.activity_name,
      location_address = NEW.full_address,
      location_city = NEW.address_city,
      location_coordinates = NEW.address_coordinates,
      updated_at = now()
    WHERE activity_id = NEW.user_id
    AND approval_status = 'approved'; -- Only update approved events
    
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to sync event locations when activity profile is updated
DROP TRIGGER IF EXISTS sync_event_locations_trigger ON public.profiles;
CREATE TRIGGER sync_event_locations_trigger
  AFTER UPDATE ON public.profiles
  FOR EACH ROW
  WHEN (NEW.user_type = 'activity')
  EXECUTE FUNCTION sync_event_locations_on_activity_update();