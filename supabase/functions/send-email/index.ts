import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  to: string;
  subject: string;
  html?: string;
  template_name?: string;
  template_data?: Record<string, any>;
  email_type?: string;
  user_id?: string;
  notification_id?: string;
  from?: string;
}

interface EmailTemplateData {
  user_name?: string;
  event_title?: string;
  event_id?: string;
  organizer_name?: string;
  activity_name?: string;
  action_url?: string;
  message?: string;
  title?: string;
}

// Create Supabase client with service role
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Email template generator
function generateEmailTemplate(template_name: string, data: EmailTemplateData): string {
  const base_url = 'https://unicircle.it';
  
  const baseTemplate = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center;">
        <h1 style="margin: 0; font-size: 28px; font-weight: 600;">UniCircle</h1>
        <p style="margin: 10px 0 0 0; opacity: 0.9; font-size: 16px;">La tua community universitaria</p>
      </div>
      
      <!-- Content -->
      <div style="padding: 40px 30px; background: #f8f9fa;">
        <div style="background: white; padding: 30px; border-radius: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h2 style="color: #333; margin: 0 0 20px 0; font-size: 24px; font-weight: 600;">{TITLE}</h2>
          
          <p style="color: #666; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">Ciao {USER_NAME},</p>
          
          <div style="background: #f0f7ff; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea; margin: 20px 0;">
            <p style="color: #333; margin: 0; font-size: 16px; line-height: 1.6;">{MESSAGE}</p>
          </div>
          
          {CTA_SECTION}
        </div>
      </div>
      
      <!-- Footer -->
      <div style="background: #333; color: #999; padding: 30px 20px; text-align: center;">
        <p style="margin: 0 0 10px 0; font-size: 14px;">Hai ricevuto questa email perché sei iscritto alle notifiche di UniCircle.</p>
        <p style="margin: 0; font-size: 12px;">
          <a href="${base_url}/profilo" style="color: #667eea; text-decoration: none;">Gestisci le tue preferenze</a>
        </p>
      </div>
    </div>
  `;

  let ctaSection = '';
  if (data.action_url) {
    ctaSection = `
      <div style="text-align: center; margin: 30px 0;">
        <a href="${data.action_url}" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; padding: 15px 30px; border-radius: 8px; font-weight: 600; font-size: 16px;">
          Vai su UniCircle
        </a>
      </div>
    `;
  }

  return baseTemplate
    .replace('{TITLE}', data.title || 'Notifica UniCircle')
    .replace('{USER_NAME}', data.user_name || 'Utente')
    .replace('{MESSAGE}', data.message || '')
    .replace('{CTA_SECTION}', ctaSection);
}

async function checkEmailSuppression(email: string): Promise<boolean> {
  const { data } = await supabase
    .from('email_suppressions')
    .select('id')
    .eq('email_address', email.toLowerCase())
    .limit(1);
  
  return data && data.length > 0;
}

async function logEmailEvent(emailData: {
  user_id?: string;
  email_address: string;
  subject: string;
  email_type: string;
  template_name?: string;
  notification_id?: string;
  template_data?: Record<string, any>;
  resend_message_id?: string;
  status: string;
  failure_reason?: string;
}): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('email_events')
      .insert([{
        user_id: emailData.user_id,
        email_address: emailData.email_address,
        subject: emailData.subject,
        email_type: emailData.email_type,
        template_name: emailData.template_name,
        notification_id: emailData.notification_id,
        resend_message_id: emailData.resend_message_id,
        status: emailData.status,
        failure_reason: emailData.failure_reason,
        template_data: emailData.template_data || {},
        sent_at: emailData.status === 'sent' ? new Date().toISOString() : null
      }])
      .select('id')
      .single();

    if (error) {
      console.error('Error logging email event:', error);
      return null;
    }

    return data?.id || null;
  } catch (error) {
    console.error('Exception logging email event:', error);
    return null;
  }
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const emailRequest: EmailRequest = await req.json();
    const { 
      to, 
      subject, 
      html, 
      template_name, 
      template_data = {}, 
      email_type = 'notification',
      user_id,
      notification_id,
      from 
    } = emailRequest;

    console.log(`📧 Processing email request to: ${to}, subject: ${subject}, type: ${email_type}`);

    // Validate required fields
    if (!to || !subject) {
      console.error('❌ Missing required fields: to or subject');
      return new Response(
        JSON.stringify({ error: 'Missing required fields: to and subject are required' }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check if email is suppressed
    const isSuppressed = await checkEmailSuppression(to);
    if (isSuppressed) {
      console.log(`🚫 Email suppressed for: ${to}`);
      
      await logEmailEvent({
        user_id,
        email_address: to,
        subject,
        email_type,
        template_name,
        notification_id,
        template_data,
        status: 'suppressed',
        failure_reason: 'Email address is suppressed due to previous bounces or complaints'
      });

      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Email address is suppressed',
          message_id: null
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Generate HTML if template is specified
    let emailHtml = html;
    if (template_name && !html) {
      emailHtml = generateEmailTemplate(template_name, template_data as EmailTemplateData);
    }

    if (!emailHtml) {
      console.error('❌ No HTML content provided and no template specified');
      await logEmailEvent({
        user_id,
        email_address: to,
        subject,
        email_type,
        template_name,
        notification_id,
        template_data,
        status: 'failed',
        failure_reason: 'No HTML content or template provided'
      });

      return new Response(
        JSON.stringify({ error: 'Either html content or template_name must be provided' }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Send email via Resend
    console.log('📤 Sending email via Resend...');
    const emailResponse = await resend.emails.send({
      from: from || "UniCircle <noreply@unicircle.it>",
      to: [to],
      subject: subject,
      html: emailHtml,
    });

    if (emailResponse.error) {
      console.error('❌ Resend API error:', emailResponse.error);
      
      await logEmailEvent({
        user_id,
        email_address: to,
        subject,
        email_type,
        template_name,
        notification_id,
        template_data,
        status: 'failed',
        failure_reason: `Resend API error: ${emailResponse.error.message || 'Unknown error'}`
      });

      return new Response(
        JSON.stringify({ 
          error: 'Failed to send email',
          details: emailResponse.error
        }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log('✅ Email sent successfully:', emailResponse.data);

    // Log successful email event
    const eventId = await logEmailEvent({
      user_id,
      email_address: to,
      subject,
      email_type,
      template_name,
      notification_id,
      template_data,
      resend_message_id: emailResponse.data?.id,
      status: 'sent'
    });

    return new Response(
      JSON.stringify({ 
        success: true,
        message_id: emailResponse.data?.id,
        event_id: eventId
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      }
    );

  } catch (error: any) {
    console.error("❌ Error in send-email function:", error);
    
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