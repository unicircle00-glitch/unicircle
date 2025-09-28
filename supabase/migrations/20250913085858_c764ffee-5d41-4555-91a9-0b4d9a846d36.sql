-- SECURITY FIX: Remove security definer view and use RLS instead

-- Drop the problematic security definer view
DROP VIEW IF EXISTS public.safe_bookings;

-- Instead, frontend should use the secure RPC function or direct table access with RLS
-- The RLS policies we created are sufficient for security

-- Let's also add a function to get payment status without exposing sensitive Stripe data
CREATE OR REPLACE FUNCTION public.get_booking_payment_status(booking_id_param uuid)
RETURNS TABLE(
  id uuid,
  status text,
  amount_euros numeric,
  currency text,
  session_date timestamp with time zone,
  payment_completed boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  -- Verify user can access this booking
  IF NOT public.user_can_access_booking(booking_id_param) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT 
    b.id,
    b.status,
    ROUND(b.amount_cents::numeric / 100, 2) as amount_euros,
    b.currency,
    b.session_date,
    (b.stripe_payment_intent_id IS NOT NULL AND b.status = 'confirmed') as payment_completed
  FROM public.bookings b
  WHERE b.id = booking_id_param
  AND (b.student_id = current_user_id OR b.tutor_id = current_user_id);
END;
$$;

COMMENT ON FUNCTION public.get_booking_payment_status(uuid) IS 'SECURITY: Returns payment status without exposing sensitive Stripe IDs or internal fee structures.';