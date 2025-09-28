-- Update the toggle_tutor_status function to handle JSON strings properly
CREATE OR REPLACE FUNCTION public.toggle_tutor_status(
  enable_tutor boolean,
  tutor_data jsonb DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid := auth.uid();
  current_roles text[];
  subjects_array text[];
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'User not authenticated';
  END IF;

  -- Get current roles
  SELECT roles INTO current_roles
  FROM public.profiles 
  WHERE user_id = current_user_id;

  IF current_roles IS NULL THEN
    current_roles := ARRAY[]::text[];
  END IF;

  IF enable_tutor THEN
    -- Add tutor role if not present
    IF NOT ('tutor' = ANY(current_roles)) THEN
      current_roles := array_append(current_roles, 'tutor');
    END IF;
    
    -- Parse subjects_taught from JSON string if needed
    IF tutor_data ? 'subjects_taught' THEN
      BEGIN
        -- Try to parse as JSON array first
        subjects_array := ARRAY(SELECT jsonb_array_elements_text(tutor_data->'subjects_taught'));
      EXCEPTION WHEN OTHERS THEN
        -- If that fails, try to parse as JSON string
        BEGIN
          subjects_array := ARRAY(SELECT jsonb_array_elements_text((tutor_data->>'subjects_taught')::jsonb));
        EXCEPTION WHEN OTHERS THEN
          -- If all else fails, create array with single element
          subjects_array := ARRAY[tutor_data->>'subjects_taught'];
        END;
      END;
    END IF;
    
    -- Update profile with tutor data
    UPDATE public.profiles 
    SET 
      is_tutor_active = true,
      roles = current_roles,
      subjects_taught = COALESCE(subjects_array, subjects_taught),
      tutor_university = COALESCE(tutor_data->>'tutor_university', tutor_university),
      tutor_degree = COALESCE(tutor_data->>'tutor_degree', tutor_degree),
      tutor_bio = COALESCE(tutor_data->>'tutor_bio', tutor_bio),
      tutor_hourly_rate = COALESCE((tutor_data->>'tutor_hourly_rate')::numeric, tutor_hourly_rate),
      price_range = COALESCE(tutor_data->>'price_range', price_range),
      offers_online_lessons = COALESCE((tutor_data->>'offers_online_lessons')::boolean, offers_online_lessons, false),
      updated_at = now()
    WHERE user_id = current_user_id;
  ELSE
    -- Remove tutor role
    current_roles := array_remove(current_roles, 'tutor');
    
    -- Deactivate tutor status
    UPDATE public.profiles 
    SET 
      is_tutor_active = false,
      roles = current_roles,
      updated_at = now()
    WHERE user_id = current_user_id;
  END IF;
END;
$$;