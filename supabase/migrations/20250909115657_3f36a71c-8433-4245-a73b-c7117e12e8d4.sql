-- Create bookings table for tutor sessions
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id UUID NOT NULL,
  student_id UUID NOT NULL,
  subject TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  session_date TIMESTAMPTZ NOT NULL,
  session_end TIMESTAMPTZ NOT NULL,
  amount_cents INTEGER NOT NULL,
  platform_fee_cents INTEGER NOT NULL,
  tutor_payout_cents INTEGER NOT NULL,
  currency TEXT DEFAULT 'EUR',
  status TEXT NOT NULL DEFAULT 'pending',
  stripe_checkout_session_id TEXT UNIQUE,
  stripe_payment_intent_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT
);

-- Create tutor_payments table for Stripe Connect info
CREATE TABLE public.tutor_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  stripe_account_id TEXT UNIQUE,
  onboarding_status TEXT NOT NULL DEFAULT 'not_started',
  charges_enabled BOOLEAN DEFAULT false,
  payouts_enabled BOOLEAN DEFAULT false,
  details_submitted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create tutor_pricing table for pricing and availability
CREATE TABLE public.tutor_pricing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  subject TEXT NOT NULL,
  hourly_rate_cents INTEGER NOT NULL,
  session_duration_minutes INTEGER NOT NULL DEFAULT 60,
  currency TEXT DEFAULT 'EUR',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, subject)
);

-- Create tutor_availability table
CREATE TABLE public.tutor_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  day_of_week INTEGER NOT NULL, -- 0-6 (Sunday-Saturday)
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  timezone TEXT DEFAULT 'Europe/Rome',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, day_of_week, start_time, end_time)
);

-- Enable RLS on all tables
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutor_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutor_pricing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutor_availability ENABLE ROW LEVEL SECURITY;

-- RLS policies for bookings
CREATE POLICY "Users can view their bookings as student or tutor" 
ON public.bookings FOR SELECT 
USING (auth.uid() = student_id OR auth.uid() = tutor_id);

CREATE POLICY "Authenticated users can create bookings" 
ON public.bookings FOR INSERT 
WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Users can update their bookings" 
ON public.bookings FOR UPDATE 
USING (auth.uid() = student_id OR auth.uid() = tutor_id);

-- RLS policies for tutor_payments
CREATE POLICY "Tutors can view their payment info" 
ON public.tutor_payments FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Tutors can create their payment info" 
ON public.tutor_payments FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Tutors can update their payment info" 
ON public.tutor_payments FOR UPDATE 
USING (auth.uid() = user_id);

-- RLS policies for tutor_pricing
CREATE POLICY "Everyone can view active tutor pricing" 
ON public.tutor_pricing FOR SELECT 
USING (is_active = true);

CREATE POLICY "Tutors can manage their pricing" 
ON public.tutor_pricing FOR ALL 
USING (auth.uid() = user_id);

-- RLS policies for tutor_availability  
CREATE POLICY "Everyone can view tutor availability" 
ON public.tutor_availability FOR SELECT 
USING (true);

CREATE POLICY "Tutors can manage their availability" 
ON public.tutor_availability FOR ALL 
USING (auth.uid() = user_id);

-- Create function to update timestamps
CREATE TRIGGER update_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tutor_payments_updated_at
  BEFORE UPDATE ON public.tutor_payments
  FOR EACH ROW  
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tutor_pricing_updated_at
  BEFORE UPDATE ON public.tutor_pricing
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();