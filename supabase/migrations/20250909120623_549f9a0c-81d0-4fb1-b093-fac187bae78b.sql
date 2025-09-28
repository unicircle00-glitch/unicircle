-- Add connect_account_required flag to events table
ALTER TABLE public.events ADD COLUMN connect_account_required BOOLEAN DEFAULT false;

-- Add helper function to check if user has valid Stripe Connect account
CREATE OR REPLACE FUNCTION public.user_has_stripe_connect(user_id_param uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tutor_payments 
    WHERE user_id = user_id_param 
    AND charges_enabled = true 
    AND stripe_account_id IS NOT NULL
  );
$$;