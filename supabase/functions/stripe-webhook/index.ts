import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STRIPE-WEBHOOK] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Webhook received");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    if (!webhookSecret) throw new Error("STRIPE_WEBHOOK_SECRET is not set");

    const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });
    
    const body = await req.text();
    const signature = req.headers.get("stripe-signature");
    
    if (!signature) throw new Error("No Stripe signature found");

    // Verify webhook signature
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
      logStep("Webhook signature verified", { eventType: event.type });
    } catch (err) {
      logStep("Webhook signature verification failed", { error: err });
      throw new Error(`Webhook signature verification failed: ${err}`);
    }

    // Create Supabase client with service role key
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Handle the event
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        logStep("Processing checkout.session.completed", { 
          sessionId: session.id,
          paymentStatus: session.payment_status,
          metadata: session.metadata 
        });

        if (session.payment_status === "paid") {
          const eventId = session.metadata?.event_id;
          const bookingId = session.metadata?.booking_id;
          const userId = session.metadata?.user_id;

          // Handle event payments
          if (eventId && userId) {
            // Update participant status to confirmed_paid
            const { error: updateError } = await supabase
              .from("event_participants")
              .update({
                status: "confirmed_paid",
                payment_status: "completed",
                stripe_payment_intent_id: session.payment_intent as string
              })
              .eq("stripe_session_id", session.id)
              .eq("user_id", userId)
              .eq("event_id", eventId);

            if (updateError) {
              logStep("Error updating participant", updateError);
              throw new Error("Failed to update participant status");
            }

            logStep("Participant status updated to confirmed_paid", { 
              eventId, 
              userId,
              sessionId: session.id 
            });

            // Check if anyone is on waitlist and can be promoted
            const { data: waitlistUsers } = await supabase
              .from("event_participants")
              .select("user_id")
              .eq("event_id", eventId)
              .eq("status", "waitlist")
              .order("joined_at", { ascending: true })
              .limit(1);

            if (waitlistUsers && waitlistUsers.length > 0) {
              // Check current capacity
              const { data: event } = await supabase
                .from("events")
                .select("max_participants")
                .eq("id", eventId)
                .single();

              const { data: confirmedParticipants } = await supabase
                .from("event_participants")
                .select("user_id")
                .eq("event_id", eventId)
                .in("status", ["confirmed", "confirmed_paid"]);

              const currentCount = confirmedParticipants?.length || 0;
              
              if (!event?.max_participants || currentCount < event.max_participants) {
                // Promote first person from waitlist
                const { error: promoteError } = await supabase
                  .from("event_participants")
                  .update({ status: "confirmed" })
                  .eq("event_id", eventId)
                  .eq("user_id", waitlistUsers[0].user_id);

                if (!promoteError) {
                  logStep("User promoted from waitlist", { 
                    eventId, 
                    promotedUserId: waitlistUsers[0].user_id 
                  });
                }
              }
            }
          }
          // Handle tutor booking payments
          else if (bookingId) {
            // Update booking status to confirmed_paid
            const { error: updateError } = await supabase
              .from("bookings")
              .update({
                status: "confirmed_paid",
                stripe_payment_intent_id: session.payment_intent as string
              })
              .eq("stripe_checkout_session_id", session.id)
              .eq("id", bookingId);

            if (updateError) {
              logStep("Error updating booking", updateError);
              throw new Error("Failed to update booking status");
            }

            logStep("Booking status updated to confirmed_paid", { 
              bookingId,
              sessionId: session.id 
            });
          } else {
            throw new Error("Missing event_id/user_id or booking_id in session metadata");
          }
        }
        break;
      }

      case "checkout.session.async_payment_failed":
      case "payment_intent.payment_failed": {
        const session = event.data.object as Stripe.Checkout.Session;
        logStep("Processing payment failure", { 
          sessionId: session.id,
          metadata: session.metadata 
        });

        // Handle failed payments for both events and bookings
        if (session.metadata?.event_id) {
          // Remove the pending participant record
          const { error: deleteError } = await supabase
            .from("event_participants")
            .delete()
            .eq("stripe_session_id", session.id);

          if (deleteError) {
            logStep("Error removing failed payment participant", deleteError);
          } else {
            logStep("Failed payment participant removed", { sessionId: session.id });
          }
        } else if (session.metadata?.booking_id) {
          // Update booking status to failed
          const { error: updateError } = await supabase
            .from("bookings")
            .update({ status: "payment_failed" })
            .eq("stripe_checkout_session_id", session.id);

          if (updateError) {
            logStep("Error updating failed booking", updateError);
          } else {
            logStep("Failed booking updated", { sessionId: session.id });
          }
        }
        break;
      }

      default:
        logStep("Unhandled event type", { type: event.type });
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in stripe-webhook", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});