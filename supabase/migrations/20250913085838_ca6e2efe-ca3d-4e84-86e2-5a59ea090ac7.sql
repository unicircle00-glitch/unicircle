-- SECURITY: Harden bookings table payment data protection

-- 1) Create security definer function to validate booking access
CREATE OR REPLACE FUNCTION public.user_can_access_booking(booking_id_param uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid := auth.uid();
  booking_student_id uuid;
  booking_tutor_id uuid;
BEGIN
  IF current_user_id IS NULL THEN
    RETURN false;
  END IF;

  -- Get booking ownership info
  SELECT student_id, tutor_id 
  INTO booking_student_id, booking_tutor_id
  FROM public.bookings 
  WHERE id = booking_id_param;

  -- Allow access only to student or tutor involved in the booking
  RETURN current_user_id = booking_student_id OR current_user_id = booking_tutor_id;
END;
$$;

-- 2) Drop existing policies and create stronger ones
DROP POLICY IF EXISTS "Authenticated users can create bookings" ON public.bookings;
DROP POLICY IF EXISTS "Users can update their bookings" ON public.bookings;
DROP POLICY IF EXISTS "Users can view their bookings as student or tutor" ON public.bookings;

-- 3) Create hardened RLS policies

-- Students can create bookings for themselves only
CREATE POLICY "bookings_insert_student_only" 
ON public.bookings
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = student_id);

-- Users can view only their own bookings (as student or tutor)
CREATE POLICY "bookings_select_own_only" 
ON public.bookings
FOR SELECT TO authenticated
USING (auth.uid() = student_id OR auth.uid() = tutor_id);

-- Restrict UPDATE operations - only allow specific status updates
-- Students can cancel their bookings
CREATE POLICY "bookings_update_student_cancel" 
ON public.bookings
FOR UPDATE TO authenticated
USING (
  auth.uid() = student_id 
  AND status IN ('pending', 'confirmed')
)
WITH CHECK (
  auth.uid() = student_id
  AND status = 'cancelled'
  AND cancelled_at IS NOT NULL
  AND cancellation_reason IS NOT NULL
);

-- Tutors can confirm/cancel their bookings
CREATE POLICY "bookings_update_tutor_status" 
ON public.bookings
FOR UPDATE TO authenticated
USING (
  auth.uid() = tutor_id 
  AND status IN ('pending', 'confirmed')
)
WITH CHECK (
  auth.uid() = tutor_id
  AND status IN ('confirmed', 'cancelled')
);

-- 4) Create secure function for booking summary (without sensitive payment details)
CREATE OR REPLACE FUNCTION public.get_booking_summary(user_id_param uuid)
RETURNS TABLE(
  id uuid,
  subject text,
  duration_minutes integer,
  session_date timestamp with time zone,
  session_end timestamp with time zone,
  status text,
  amount_euros numeric,
  currency text,
  is_student boolean,
  other_user_name text,
  created_at timestamp with time zone
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    b.id,
    b.subject,
    b.duration_minutes,
    b.session_date,
    b.session_end,
    b.status,
    ROUND(b.amount_cents::numeric / 100, 2) as amount_euros,
    b.currency,
    (b.student_id = user_id_param) as is_student,
    CASE 
      WHEN b.student_id = user_id_param THEN 
        COALESCE(tp.display_name, tp.nickname, 'Tutor')
      ELSE 
        COALESCE(sp.display_name, sp.nickname, 'Student')
    END as other_user_name,
    b.created_at
  FROM public.bookings b
  LEFT JOIN public.profiles tp ON b.tutor_id = tp.user_id
  LEFT JOIN public.profiles sp ON b.student_id = sp.user_id
  WHERE (b.student_id = user_id_param OR b.tutor_id = user_id_param)
  AND (b.student_id = auth.uid() OR b.tutor_id = auth.uid())
  ORDER BY b.session_date DESC;
END;
$$;

-- 5) Add audit trigger for sensitive changes
CREATE OR REPLACE FUNCTION public.audit_booking_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Log any changes to payment-related fields
  IF (TG_OP = 'UPDATE' AND (
    OLD.status != NEW.status OR
    OLD.amount_cents != NEW.amount_cents OR
    OLD.stripe_payment_intent_id != NEW.stripe_payment_intent_id OR
    OLD.stripe_checkout_session_id != NEW.stripe_checkout_session_id
  )) THEN
    INSERT INTO public.moderation_logs (
      user_id,
      content_type,
      content_context,
      content,
      moderation_result,
      is_blocked
    ) VALUES (
      auth.uid(),
      'booking_update',
      'payment_security_audit',
      format('Booking %s: status %s->%s, amount %s->%s', 
        NEW.id, OLD.status, NEW.status, OLD.amount_cents, NEW.amount_cents),
      jsonb_build_object(
        'old_status', OLD.status,
        'new_status', NEW.status,
        'user_role', CASE WHEN auth.uid() = NEW.student_id THEN 'student' ELSE 'tutor' END
      ),
      false
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create audit trigger
DROP TRIGGER IF EXISTS audit_booking_changes_trigger ON public.bookings;
CREATE TRIGGER audit_booking_changes_trigger
  AFTER UPDATE ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_booking_changes();

-- 6) Add comments for security documentation
COMMENT ON FUNCTION public.user_can_access_booking(uuid) IS 'SECURITY: Validates that only students or tutors involved in a booking can access it.';
COMMENT ON FUNCTION public.get_booking_summary(uuid) IS 'SECURITY: Returns booking information without exposing sensitive Stripe payment IDs.';
COMMENT ON TABLE public.bookings IS 'SECURITY CRITICAL: Contains sensitive payment data. Access strictly controlled by RLS policies.';

-- 7) Ensure no public access to sensitive payment fields
-- Create a view for safe booking data access
CREATE OR REPLACE VIEW public.safe_bookings AS
SELECT 
  id,
  tutor_id,
  student_id,
  subject,
  duration_minutes,
  session_date,
  session_end,
  ROUND(amount_cents::numeric / 100, 2) as amount_euros,
  currency,
  status,
  created_at,
  cancelled_at,
  cancellation_reason
FROM public.bookings
WHERE auth.uid() = student_id OR auth.uid() = tutor_id;

COMMENT ON VIEW public.safe_bookings IS 'SECURITY: Safe view of bookings without Stripe payment IDs or internal financial data.';