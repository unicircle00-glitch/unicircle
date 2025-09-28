import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STRIPE-CHECKOUT] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    logStep("Stripe key verified");

    // Create Supabase client using the anon key for user authentication
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    logStep("Authorization header found");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    const { eventId } = await req.json();
    if (!eventId) throw new Error("Event ID is required");
    logStep("Event ID received", { eventId });

    // Get event details with organizer payment info
    const { data: event, error: eventError } = await supabaseClient
      .from("events")
      .select(`
        *,
        organizer_payment:tutor_payments!inner(stripe_account_id, charges_enabled)
      `)
      .eq("id", eventId)
      .single();

    if (eventError || !event) throw new Error("Event not found");
    if (!event.is_paid) throw new Error("This is not a paid event");
    if (!event.ticket_price) throw new Error("Event price is not set");

    logStep("Event details retrieved", { 
      eventTitle: event.title, 
      price: event.ticket_price,
      isPaid: event.is_paid,
      connectRequired: event.connect_account_required,
      hasOrganizerPayment: !!event.organizer_payment
    });

    // Check if event is full
    const { data: participants, error: participantsError } = await supabaseClient
      .from("event_participants")
      .select("*")
      .eq("event_id", eventId)
      .in("status", ["confirmed", "confirmed_paid"]);

    if (participantsError) throw new Error("Failed to check event capacity");

    const currentParticipants = participants?.length || 0;
    if (event.max_participants && currentParticipants >= event.max_participants) {
      throw new Error("Event is full");
    }

    // Check if user is already participating
    const { data: existingParticipation } = await supabaseClient
      .from("event_participants")
      .select("*")
      .eq("event_id", eventId)
      .eq("user_id", user.id)
      .single();

    if (existingParticipation) {
      throw new Error("User is already registered for this event");
    }

    const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });

    // Check if customer exists
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      logStep("Existing customer found", { customerId });
    } else {
      logStep("No existing customer found, will create new one");
    }

    const origin = req.headers.get("origin") || "https://hxqzngwzjnfwvarjjtkx.supabase.co";
    
    // Check if Connect payment is required and available
    let useConnect = false;
    let organizerStripeAccount = null;
    
    if (event.connect_account_required) {
      if (!event.organizer_payment?.charges_enabled || !event.organizer_payment?.stripe_account_id) {
        throw new Error("Organizer payment account not configured properly");
      }
      useConnect = true;
      organizerStripeAccount = event.organizer_payment.stripe_account_id;
      logStep("Using Stripe Connect", { accountId: organizerStripeAccount });
    }
    
    // Base session configuration
    let sessionConfig: any = {
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: [
        {
          price_data: {
            currency: "eur",
            product_data: {
              name: event.title,
              description: `Biglietto per ${event.title}`,
            },
            unit_amount: Math.round(event.ticket_price * 100), // Convert to cents
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${origin}/evento/${eventId}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/evento/${eventId}?payment=cancelled`,
      billing_address_collection: "required",
      metadata: {
        event_id: eventId,
        user_id: user.id,
      },
    };

    // Add Connect configuration if needed
    if (useConnect && organizerStripeAccount) {
      const totalAmount = Math.round(event.ticket_price * 100);
      const platformFee = Math.round(totalAmount * 0.10); // 10% commission
      
      sessionConfig.payment_intent_data = {
        application_fee_amount: platformFee,
        transfer_data: {
          destination: organizerStripeAccount,
        },
      };
      
      logStep("Connect payment configured", { 
        totalAmount, 
        platformFee, 
        organizerPayout: totalAmount - platformFee 
      });
    }
    
    // Create checkout session
    const session = await stripe.checkout.sessions.create(sessionConfig);

    logStep("Stripe checkout session created", { 
      sessionId: session.id, 
      url: session.url 
    });

    // Create pending participant record
    const supabaseService = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const { error: insertError } = await supabaseService
      .from("event_participants")
      .insert({
        event_id: eventId,
        user_id: user.id,
        status: "pending_payment",
        payment_status: "pending",
        stripe_session_id: session.id,
        amount_paid: event.ticket_price,
        currency: "eur"
      });

    if (insertError) {
      logStep("Error creating participant record", insertError);
      throw new Error("Failed to create participant record");
    }

    logStep("Pending participant record created");

    return new Response(JSON.stringify({ 
      url: session.url,
      session_id: session.id 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in stripe-checkout", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});