import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';
import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const webhookSecret = Deno.env.get('RESEND_WEBHOOK_SECRET');

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, webhook-id, webhook-timestamp, webhook-signature",
};

// Create Supabase client with service role
const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface ResendEvent {
  type: string;
  created_at: string;
  data: {
    id: string;
    to: string[];
    from: string;
    subject: string;
    created_at: string;
    email_id?: string;
    message_id?: string;
  };
}

async function updateEmailStatus(messageId: string, status: string, timestamp?: string) {
  const updateData: any = { status };
  
  // Set appropriate timestamp based on status
  switch (status) {
    case 'delivered':
      updateData.delivered_at = timestamp || new Date().toISOString();
      break;
    case 'opened':
      updateData.opened_at = timestamp || new Date().toISOString();
      break;
    case 'clicked':
      updateData.clicked_at = timestamp || new Date().toISOString();
      break;
  }

  const { error } = await supabase
    .from('email_events')
    .update(updateData)
    .eq('resend_message_id', messageId);

  if (error) {
    console.error(`Error updating email status for ${messageId}:`, error);
  } else {
    console.log(`✅ Updated email ${messageId} status to: ${status}`);
  }
}

async function handleEmailSuppression(email: string, type: string, reason?: string) {
  console.log(`🚫 Adding email suppression for ${email}, type: ${type}`);
  
  const { error } = await supabase
    .from('email_suppressions')
    .upsert([{
      email_address: email.toLowerCase(),
      suppression_type: type,
      reason: reason || `Email ${type} received from Resend webhook`
    }]);

  if (error) {
    console.error('Error adding email suppression:', error);
  } else {
    // Update all pending email events for this address
    await supabase
      .from('email_events')
      .update({ 
        status: 'suppressed',
        failure_reason: `Email address suppressed due to ${type}`
      })
      .eq('email_address', email.toLowerCase())
      .eq('status', 'pending');
  }
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { 
      status: 405, 
      headers: corsHeaders 
    });
  }

  try {
    const payload = await req.text();
    const headers = Object.fromEntries(req.headers);

    console.log('📨 Received Resend webhook:', {
      headers: Object.keys(headers),
      payloadLength: payload.length
    });

    // Verify webhook signature if secret is configured
    if (webhookSecret) {
      try {
        const wh = new Webhook(webhookSecret);
        wh.verify(payload, headers);
        console.log('✅ Webhook signature verified');
      } catch (error) {
        console.error('❌ Webhook signature verification failed:', error);
        return new Response('Unauthorized', { 
          status: 401, 
          headers: corsHeaders 
        });
      }
    } else {
      console.warn('⚠️ No webhook secret configured, skipping signature verification');
    }

    const event: ResendEvent = JSON.parse(payload);
    console.log(`📧 Processing ${event.type} event for message:`, event.data.id);

    const messageId = event.data.id || event.data.message_id || event.data.email_id;
    if (!messageId) {
      console.error('❌ No message ID found in webhook payload');
      return new Response('No message ID found', { 
        status: 400, 
        headers: corsHeaders 
      });
    }

    // Handle different event types
    switch (event.type) {
      case 'email.sent':
        await updateEmailStatus(messageId, 'sent', event.created_at);
        break;
        
      case 'email.delivered':
        await updateEmailStatus(messageId, 'delivered', event.created_at);
        break;
        
      case 'email.opened':
        await updateEmailStatus(messageId, 'opened', event.created_at);
        break;
        
      case 'email.clicked':
        await updateEmailStatus(messageId, 'clicked', event.created_at);
        break;
        
      case 'email.bounced':
        await updateEmailStatus(messageId, 'bounced', event.created_at);
        if (event.data.to && event.data.to.length > 0) {
          await handleEmailSuppression(event.data.to[0], 'bounce', 'Email bounced');
        }
        break;
        
      case 'email.complained':
        await updateEmailStatus(messageId, 'complained', event.created_at);
        if (event.data.to && event.data.to.length > 0) {
          await handleEmailSuppression(event.data.to[0], 'complaint', 'Spam complaint received');
        }
        break;
        
      default:
        console.log(`ℹ️ Unhandled event type: ${event.type}`);
    }

    return new Response('OK', { 
      status: 200, 
      headers: corsHeaders 
    });

  } catch (error: any) {
    console.error("❌ Error in resend-webhook function:", error);
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      }
    );
  }
};

serve(handler);