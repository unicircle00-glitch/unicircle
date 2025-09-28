import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-TUTOR-CHECKOUT] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Checkout function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");

    // Create Supabase client with service role key
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Parse request body
    const { 
      tutor_id, 
      subject, 
      duration_minutes, 
      session_date, 
      hourly_rate_cents 
    } = await req.json();

    if (!tutor_id || !subject || !duration_minutes || !session_date || !hourly_rate_cents) {
      throw new Error("Missing required booking parameters");
    }

    // Check if tutor has valid Stripe Connect account
    const { data: tutorPayment } = await supabase
      .from("tutor_payments")
      .select("stripe_account_id, charges_enabled")
      .eq("user_id", tutor_id)
      .single();

    if (!tutorPayment?.stripe_account_id || !tutorPayment.charges_enabled) {
      throw new Error("Tutor payment account not set up or not enabled");
    }

    // Calculate amounts
    const totalAmount = Math.round((hourly_rate_cents * duration_minutes) / 60);
    const platformFee = Math.round(totalAmount * 0.10); // 10% platform fee
    const tutorPayout = totalAmount - platformFee;

    logStep("Amount calculation", { 
      totalAmount, 
      platformFee, 
      tutorPayout, 
      duration_minutes, 
      hourly_rate_cents 
    });

    // Create session end time
    const sessionStart = new Date(session_date);
    const sessionEnd = new Date(sessionStart.getTime() + duration_minutes * 60000);

    // Create pending booking record
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .insert({
        tutor_id,
        student_id: user.id,
        subject,
        duration_minutes,
        session_date: sessionStart.toISOString(),
        session_end: sessionEnd.toISOString(),
        amount_cents: totalAmount,
        platform_fee_cents: platformFee,
        tutor_payout_cents: tutorPayout,
        status: "pending_payment",
      })
      .select()
      .single();

    if (bookingError) {
      logStep("Error creating booking", bookingError);
      throw new Error("Failed to create booking record");
    }

    logStep("Booking created", { bookingId: booking.id });

    const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });
    
    // Check if customer exists
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
    }

    // Create checkout session with Connect
    const origin = req.headers.get("origin") || "http://localhost:3000";
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: [
        {
          price_data: {
            currency: "eur",
            product_data: { 
              name: `Lezione di ${subject}`,
              description: `${duration_minutes} minuti con tutor - ${new Date(session_date).toLocaleString('it-IT')}`,
            },
            unit_amount: totalAmount,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${origin}/bookings?session_id={CHECKOUT_SESSION_ID}&booking_success=true`,
      cancel_url: `${origin}/tutors?booking_cancelled=true`,
      metadata: {
        booking_id: booking.id,
        tutor_id,
        student_id: user.id,
      },
      payment_intent_data: {
        application_fee_amount: platformFee,
        transfer_data: {
          destination: tutorPayment.stripe_account_id,
        },
      },
    });

    // Update booking with session ID
    await supabase
      .from("bookings")
      .update({ stripe_checkout_session_id: session.id })
      .eq("id", booking.id);

    logStep("Checkout session created", { 
      sessionId: session.id, 
      url: session.url,
      bookingId: booking.id 
    });

    return new Response(JSON.stringify({ 
      url: session.url, 
      session_id: session.id,
      booking_id: booking.id 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in create-tutor-checkout", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});