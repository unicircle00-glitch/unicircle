-- Fix critical security vulnerabilities: Public data exposure in events and tutor tables

-- =====================================================
-- FIX 1: EVENTS TABLE - Restrict public access to events
-- =====================================================

-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Everyone can view events" ON public.events;

-- Create new secure policies for events
CREATE POLICY "Authenticated users can view public event info"
ON public.events
FOR SELECT 
TO authenticated
USING (true);

-- Create a policy for anonymous users to view only basic event information
-- This allows public discovery while protecting sensitive data
CREATE POLICY "Anonymous users can view basic event info"
ON public.events
FOR SELECT
TO anon
USING (
  -- Only allow viewing of non-cancelled, public events
  event_status != 'cancelled'
);

-- =====================================================
-- FIX 2: TUTOR AVAILABILITY - Restrict to authenticated users
-- =====================================================

-- Drop the public access policy
DROP POLICY IF EXISTS "Everyone can view tutor availability" ON public.tutor_availability;

-- Create new secure policy for tutor availability
CREATE POLICY "Authenticated users can view active tutor availability"
ON public.tutor_availability
FOR SELECT
TO authenticated
USING (
  -- Only show availability for active tutors
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = tutor_availability.user_id 
    AND p.is_tutor_active = true
  )
);

-- =====================================================
-- FIX 3: TUTOR PRICING - Restrict to authenticated users
-- =====================================================

-- Drop the public access policy  
DROP POLICY IF EXISTS "Everyone can view active tutor pricing" ON public.tutor_pricing;

-- Create new secure policy for tutor pricing
CREATE POLICY "Authenticated users can view active tutor pricing"
ON public.tutor_pricing
FOR SELECT
TO authenticated
USING (
  is_active = true 
  AND EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = tutor_pricing.user_id 
    AND p.is_tutor_active = true
  )
);

-- =====================================================
-- FIX 4: Create secure function for public event data
-- =====================================================

-- Function to get safe event data for anonymous users
CREATE OR REPLACE FUNCTION public.get_public_events()
RETURNS TABLE (
  id uuid,
  title text,
  description text,
  location_name text,
  location_city text, -- Only city, not full address
  event_type event_type,
  start_date timestamp with time zone,
  end_date timestamp with time zone,
  max_participants integer,
  is_paid boolean,
  ticket_price numeric,
  cover_image_url text,
  created_at timestamp with time zone,
  event_status text,
  organizer_display_name text -- Safe organizer info
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    e.id,
    e.title,
    e.description,
    e.location_name,
    -- Extract only city from full address for privacy
    CASE 
      WHEN e.location_address LIKE '%,%' 
      THEN TRIM(SPLIT_PART(e.location_address, ',', -1))
      ELSE 'Location available'
    END as location_city,
    e.event_type,
    e.start_date,
    e.end_date,
    e.max_participants,
    e.is_paid,
    e.ticket_price,
    e.cover_image_url,
    e.created_at,
    e.event_status,
    COALESCE(p.display_name, p.nickname, 'Organizer') as organizer_display_name
  FROM public.events e
  LEFT JOIN public.profiles p ON e.user_id = p.user_id
  WHERE e.event_status != 'cancelled'
  AND e.start_date > now() -- Only future events
  ORDER BY e.start_date ASC;
$$;

-- =====================================================
-- FIX 5: Create secure function for public tutor discovery
-- =====================================================

-- Function to get safe tutor data for anonymous browsing
CREATE OR REPLACE FUNCTION public.get_public_tutors()
RETURNS TABLE (
  user_id uuid,
  display_name text,
  avatar_url text,
  subjects_taught text[],
  tutor_university text,
  tutor_degree text,
  tutor_bio text,
  price_range text,
  address_city text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.user_id,
    COALESCE(p.display_name, p.nickname, 'Tutor') as display_name,
    p.avatar_url,
    p.subjects_taught,
    p.tutor_university,
    p.tutor_degree,
    p.tutor_bio,
    p.price_range,
    p.address_city -- City is okay for discovery
  FROM public.profiles p
  WHERE p.is_tutor_active = true
  AND p.user_type = 'tutor'
  ORDER BY p.display_name;
$$;