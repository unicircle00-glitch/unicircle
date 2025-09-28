import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Create Supabase client with service role
const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface EmailQueueItem {
  id: string;
  email_event_id: string;
  scheduled_for: string;
  email_events: {
    id: string;
    user_id: string | null;
    email_address: string;
    subject: string;
    email_type: string;
    template_name: string | null;
    notification_id: string | null;
    status: string;
    retry_count: number;
    max_retries: number;
    template_data: Record<string, any>;
    failure_reason: string | null;
  };
}

async function processQueueItem(item: EmailQueueItem): Promise<boolean> {
  const { email_events: emailEvent } = item;
  
  console.log(`📧 Processing queued email: ${emailEvent.id} (attempt ${emailEvent.retry_count + 1}/${emailEvent.max_retries})`);

  try {
    // Call send-email function
    const response = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseServiceKey}`,
      },
      body: JSON.stringify({
        to: emailEvent.email_address,
        subject: emailEvent.subject,
        template_name: emailEvent.template_name || 'default',
        template_data: emailEvent.template_data,
        email_type: emailEvent.email_type,
        user_id: emailEvent.user_id,
        notification_id: emailEvent.notification_id,
      }),
    });

    const result = await response.json();

    if (response.ok && result.success) {
      console.log(`✅ Email sent successfully: ${emailEvent.id}`);
      
      // Remove from queue
      await supabase
        .from('email_queue')
        .delete()
        .eq('id', item.id);

      return true;
    } else {
      throw new Error(result.error || 'Unknown error sending email');
    }

  } catch (error: any) {
    console.error(`❌ Failed to send email ${emailEvent.id}:`, error.message);

    const newRetryCount = emailEvent.retry_count + 1;
    const maxRetries = emailEvent.max_retries;

    if (newRetryCount >= maxRetries) {
      // Max retries reached, mark as failed and remove from queue
      console.log(`💀 Max retries reached for email ${emailEvent.id}, marking as failed`);
      
      await supabase
        .from('email_events')
        .update({
          status: 'failed',
          failure_reason: `Max retries (${maxRetries}) reached. Last error: ${error.message}`
        })
        .eq('id', emailEvent.id);

      await supabase
        .from('email_queue')
        .delete()
        .eq('id', item.id);

      return false;
    } else {
      // Schedule retry with exponential backoff
      const backoffDelays = [5, 15, 60, 300]; // 5s, 15s, 1m, 5m
      const delayMinutes = backoffDelays[Math.min(newRetryCount - 1, backoffDelays.length - 1)] || 300;
      const nextRetry = new Date(Date.now() + delayMinutes * 1000);

      console.log(`🔄 Scheduling retry ${newRetryCount}/${maxRetries} for email ${emailEvent.id} in ${delayMinutes}s`);

      // Update retry count and failure reason
      await supabase
        .from('email_events')
        .update({
          retry_count: newRetryCount,
          next_retry_at: nextRetry.toISOString(),
          failure_reason: `Retry ${newRetryCount}/${maxRetries}: ${error.message}`
        })
        .eq('id', emailEvent.id);

      // Update queue item
      await supabase
        .from('email_queue')
        .update({
          scheduled_for: nextRetry.toISOString(),
          processing: false
        })
        .eq('id', item.id);

      return false;
    }
  }
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🔄 Starting email queue processing...');

    // Get emails ready for processing
    const { data: queueItems, error: queueError } = await supabase
      .from('email_queue')
      .select(`
        id,
        email_event_id,
        scheduled_for,
        email_events!inner(
          id,
          user_id,
          email_address,
          subject,
          email_type,
          template_name,
          notification_id,
          status,
          retry_count,
          max_retries,
          template_data,
          failure_reason
        )
      `)
      .eq('processing', false)
      .lte('scheduled_for', new Date().toISOString())
      .eq('email_events.status', 'pending')
      .limit(10);

    if (queueError) {
      console.error('Error fetching queue items:', queueError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch queue items' }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (!queueItems || queueItems.length === 0) {
      console.log('📭 No emails in queue to process');
      return new Response(
        JSON.stringify({ message: 'No emails to process', processed: 0 }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log(`📬 Found ${queueItems.length} emails to process`);

    // Mark items as processing
    const itemIds = queueItems.map(item => item.id);
    await supabase
      .from('email_queue')
      .update({ processing: true })
      .in('id', itemIds);

    // Process each item
    let successCount = 0;
    let failureCount = 0;

    for (const item of queueItems as EmailQueueItem[]) {
      try {
        const success = await processQueueItem(item);
        if (success) {
          successCount++;
        } else {
          failureCount++;
        }
      } catch (error) {
        console.error(`❌ Error processing queue item ${item.id}:`, error);
        failureCount++;
        
        // Reset processing flag on error
        await supabase
          .from('email_queue')
          .update({ processing: false })
          .eq('id', item.id);
      }
    }

    console.log(`✅ Queue processing complete: ${successCount} sent, ${failureCount} failed/retried`);

    return new Response(
      JSON.stringify({ 
        message: 'Queue processing complete',
        processed: queueItems.length,
        successful: successCount,
        failed: failureCount
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );

  } catch (error: any) {
    console.error("❌ Error in process-email-queue function:", error);
    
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