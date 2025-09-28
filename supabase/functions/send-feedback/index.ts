import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.50.0";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface FeedbackRequest {
  name: string;
  email: string;
  message: string;
}

const handler = async (req: Request): Promise<Response> => {
  console.log('🚀 Send feedback function called');
  
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { name, email, message }: FeedbackRequest = await req.json();
    
    console.log('📝 Feedback received:', { name, email: email ? 'provided' : 'not provided', messageLength: message.length });

    // Validate required fields
    if (!message || message.trim() === '') {
      console.error('❌ Message is required');
      return new Response(
        JSON.stringify({ error: 'Il messaggio è obbligatorio' }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Store feedback securely in database (admin-only access)
    console.log('💾 Storing feedback in database');
    const { data, error: dbError } = await supabase
      .from('feedback')
      .insert({
        name: name || 'Anonimo',
        email: email || 'Non fornita',
        message: message.trim(),
        category: 'altro'
      })
      .select('id')
      .single();

    if (dbError) {
      console.error('❌ Database error:', dbError);
      return new Response(
        JSON.stringify({ error: 'Errore durante il salvataggio del feedback' }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    console.log('✅ Feedback stored with ID:', data.id);

    // Prepare email content
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Nuovo Feedback da UniCircle</h1>
        </div>
        
        <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
          <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-top: 0;">Dettagli del feedback:</h3>
            
            <div style="margin-bottom: 15px;">
              <strong style="color: #555;">Feedback ID:</strong>
              <span style="margin-left: 10px; color: #333;">${data.id}</span>
            </div>
            
            <div style="margin-bottom: 15px;">
              <strong style="color: #555;">Contatto:</strong>
              <span style="margin-left: 10px; color: #333;">${email ? 'Email fornita' : 'Nessun contatto'}</span>
            </div>
            
            <div style="margin-bottom: 15px;">
              <strong style="color: #555;">Data e ora:</strong>
              <span style="margin-left: 10px; color: #333;">${new Date().toLocaleString('it-IT')}</span>
            </div>
          </div>
          
          <div style="background: white; padding: 20px; border-radius: 8px;">
            <h3 style="color: #333; margin-top: 0;">Messaggio:</h3>
            <div style="background: #f8f8f8; padding: 15px; border-radius: 5px; border-left: 4px solid #667eea;">
              <p style="margin: 0; color: #333; line-height: 1.6; white-space: pre-wrap;">${message.length > 200 ? message.substring(0, 200) + '...' : message}</p>
            </div>
            <p style="margin: 10px 0 0 0; color: #666; font-size: 12px;">
              💡 Visualizza il feedback completo nel pannello admin
            </p>
          </div>
          
          <div style="margin-top: 20px; padding: 15px; background: #e3f2fd; border-radius: 5px; text-align: center;">
            <p style="margin: 0; color: #1976d2; font-size: 14px;">
              💡 Questo feedback è stato inviato automaticamente dalla piattaforma UniCircle
            </p>
          </div>
        </div>
      </div>
    `;

    console.log('📧 Sending email to unicircle00@gmail.com');

    const emailResponse = await resend.emails.send({
      from: "UniCircle Feedback <onboarding@resend.dev>",
      to: ["unicircle00@gmail.com"],
      subject: "Nuovo Feedback da UniCircle",
      html: emailHtml,
    });

    console.log("✅ Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ 
      success: true, 
      message: "Feedback inviato con successo" 
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });

  } catch (error: any) {
    console.error("❌ Error in send-feedback function:", error);
    
    return new Response(
      JSON.stringify({ 
        error: "Errore interno del server", 
        details: error.message 
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);