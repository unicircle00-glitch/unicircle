import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CHECK-EVENTS-STATUS] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");

    // Create Supabase client with service role key
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });

    // Step 1: Check and update event statuses
    logStep("Checking event minimum participants");
    await supabase.rpc('check_event_min_participants');

    // Step 2: Process cancelled events for refunds
    const { data: cancelledEvents, error: cancelledError } = await supabase
      .from("events")
      .select(`
        id, 
        title, 
        is_paid,
        cancelled_at,
        participants:event_participants(
          user_id,
          status,
          stripe_session_id,
          stripe_payment_intent_id,
          amount_paid
        )
      `)
      .eq("event_status", "cancelled")
      .is("cancelled_at", null)
      .neq("cancelled_at", null);

    if (cancelledError) {
      logStep("Error fetching cancelled events", cancelledError);
      throw cancelledError;
    }

    logStep("Found cancelled events", { count: cancelledEvents?.length || 0 });

    // Process refunds for cancelled paid events
    for (const event of cancelledEvents || []) {
      if (!event.is_paid) {
        logStep("Skipping refunds for free event", { eventId: event.id });
        continue;
      }

      logStep("Processing refunds for event", { 
        eventId: event.id, 
        title: event.title,
        participantCount: event.participants?.length || 0
      });

      // Get paid participants that need refunds
      const paidParticipants = event.participants?.filter(p => 
        p.status === "confirmed_paid" && 
        p.stripe_payment_intent_id
      ) || [];

      logStep("Found paid participants", { 
        eventId: event.id,
        paidCount: paidParticipants.length 
      });

      // Process refunds for each paid participant
      for (const participant of paidParticipants) {
        try {
          // Create refund via Stripe
          const refund = await stripe.refunds.create({
            payment_intent: participant.stripe_payment_intent_id,
            reason: "requested_by_customer",
            metadata: {
              event_id: event.id,
              user_id: participant.user_id,
              reason: "Event cancelled - minimum participants not reached"
            }
          });

          logStep("Refund created", {
            refundId: refund.id,
            amount: refund.amount,
            participantId: participant.user_id
          });

          // Update participant status to refunded
          await supabase
            .from("event_participants")
            .update({
              status: "refunded",
              payment_status: "refunded"
            })
            .eq("event_id", event.id)
            .eq("user_id", participant.user_id);

        } catch (refundError) {
          logStep("Error processing refund", {
            error: refundError,
            participantId: participant.user_id,
            paymentIntent: participant.stripe_payment_intent_id
          });
          
          // Continue processing other participants even if one fails
          continue;
        }
      }

      // Mark event as refunds processed
      await supabase
        .from("events")
        .update({ 
          cancellation_reason: "Numero minimo di partecipanti non raggiunto - Rimborsi processati" 
        })
        .eq("id", event.id);
    }

    // Step 3: Check for events that should be confirmed (reached minimum)
    const { data: pendingEvents, error: pendingError } = await supabase
      .from("events")
      .select(`
        id, 
        title,
        min_participants,
        start_date
      `)
      .eq("event_status", "pending")
      .not("min_participants", "is", null)
      .gte("start_date", new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString()) // At least 12 hours away
      .lte("start_date", new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()); // Within 24 hours

    if (!pendingError && pendingEvents) {
      for (const event of pendingEvents) {
        const { data: participantCount } = await supabase
          .from("event_participants")
          .select("user_id", { count: "exact" })
          .eq("event_id", event.id)
          .in("status", ["confirmed", "confirmed_paid"]);

        const currentCount = participantCount?.length || 0;
        
        if (currentCount >= event.min_participants) {
          await supabase
            .from("events")
            .update({ event_status: "confirmed" })
            .eq("id", event.id);
            
          logStep("Event confirmed", {
            eventId: event.id,
            title: event.title,
            participantCount: currentCount,
            minRequired: event.min_participants
          });
        }
      }
    }

    logStep("Event status check completed");

    return new Response(JSON.stringify({ 
      success: true,
      cancelledEventsProcessed: cancelledEvents?.length || 0,
      message: "Event status check completed successfully"
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in check-events-status", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});