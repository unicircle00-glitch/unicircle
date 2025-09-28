import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

const resendApiKey = Deno.env.get("RESEND_API_KEY");
console.log("RESEND_API_KEY configured:", !!resendApiKey);

if (!resendApiKey) {
  console.error("RESEND_API_KEY is not configured");
}

const resend = new Resend(resendApiKey);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface AuthEmailRequest {
  user: {
    id: string;
    email: string;
    user_metadata?: any;
  };
  email_data: {
    token: string;
    token_hash: string;
    redirect_to?: string;
    email_action_type: string;
    site_url: string;
  };
}

const getEmailTemplate = (type: string, data: any) => {
  const { user, email_data } = data;
  const userName = user.user_metadata?.display_name || user.user_metadata?.full_name || 'Utente';
  
  const baseTemplate = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center;">
        <h1 style="margin: 0; font-size: 24px;">UniCircle</h1>
      </div>
      <div style="padding: 30px 20px; background: #f8f9fa;">
        <h2 style="color: #333; margin-bottom: 20px;">{{TITLE}}</h2>
        <p style="color: #666; font-size: 16px; line-height: 1.6;">Ciao ${userName},</p>
        {{CONTENT}}
      </div>
      <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
        <p style="margin: 0;">Questa email è stata inviata da UniCircle.</p>
        <p style="margin: 5px 0 0 0;">Se non hai richiesto questa azione, puoi ignorare questa email.</p>
      </div>
    </div>
  `;

  switch (type) {
    case 'recovery':
      const recoveryUrl = `https://unicircle.it/reset-password?token_hash=${email_data.token_hash}&type=recovery`;
      return baseTemplate
        .replace('{{TITLE}}', 'Reimposta la tua password')
        .replace('{{CONTENT}}', `
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="color: #333; margin-bottom: 20px;">Hai richiesto di reimpostare la password del tuo account UniCircle.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${recoveryUrl}" 
                 style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
                Reimposta Password
              </a>
            </div>
            <p style="color: #666; font-size: 14px; margin-top: 20px;">
              Questo link scadrà tra 24 ore per motivi di sicurezza.
            </p>
          </div>
        `);

    case 'signup':
      const confirmUrl = `https://unicircle.it/verify?token_hash=${email_data.token_hash}&type=signup`;
      return baseTemplate
        .replace('{{TITLE}}', 'Benvenuto in UniCircle!')
        .replace('{{CONTENT}}', `
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="color: #333; margin-bottom: 20px;">Grazie per esserti registrato a UniCircle! Per completare la registrazione, conferma il tuo indirizzo email.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${confirmUrl}" 
                 style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
                Conferma Email
              </a>
            </div>
            <p style="color: #666; font-size: 14px; margin-top: 20px;">
              Una volta confermata, potrai accedere a tutte le funzionalità di UniCircle.
            </p>
          </div>
        `);

    case 'invite':
      const inviteUrl = `https://unicircle.it/verify?token_hash=${email_data.token_hash}&type=invite`;
      return baseTemplate
        .replace('{{TITLE}}', 'Sei stato invitato su UniCircle')
        .replace('{{CONTENT}}', `
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="color: #333; margin-bottom: 20px;">Sei stato invitato a unirti a UniCircle!</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${inviteUrl}" 
                 style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
                Accetta Invito
              </a>
            </div>
          </div>
        `);

    default:
      return baseTemplate
        .replace('{{TITLE}}', 'Azione richiesta')
        .replace('{{CONTENT}}', `
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="color: #333;">È stata richiesta un'azione sul tuo account UniCircle.</p>
          </div>
        `);
  }
};

const getEmailSubject = (type: string) => {
  switch (type) {
    case 'recovery':
      return 'Reimposta la password - UniCircle';
    case 'signup':
      return 'Conferma il tuo account - UniCircle';
    case 'invite':
      return 'Invito a UniCircle';
    default:
      return 'Notifica da UniCircle';
  }
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const requestData: AuthEmailRequest = await req.json();
    console.log('Auth email webhook called:', requestData.email_data.email_action_type);

    const emailType = requestData.email_data.email_action_type;
    const subject = getEmailSubject(emailType);
    const html = getEmailTemplate(emailType, requestData);

    const emailResponse = await resend.emails.send({
      from: "UniCircle <noreply@unicircle.it>",
      to: [requestData.user.email],
      subject: subject,
      html: html,
    });

    console.log("Auth email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, id: emailResponse.data?.id }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in auth-email-webhook:", error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        details: error
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);