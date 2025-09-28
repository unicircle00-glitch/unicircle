import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Initialize Supabase client for database operations
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface EventEmailRequest {
  to: string;
  event_type: 'registration_request' | 'registration_approved' | 'registration_rejected' | 'payment_successful' | 'payment_failed' | 'promoted_from_waitlist';
  event_data: {
    event_title: string;
    event_date: string;
    event_location: string;
    organizer_name?: string;
    participant_name?: string;
    rejection_reason?: string;
    payment_amount?: number;
    payment_instructions?: string;
  };
  user_id?: string;
}

const generateEmailTemplate = (type: string, eventData: any): { subject: string; html: string } => {
  const { event_title, event_date, event_location, organizer_name, participant_name, rejection_reason, payment_amount, payment_instructions } = eventData;
  
  const formattedDate = new Date(event_date).toLocaleDateString('it-IT', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  switch (type) {
    case 'registration_request':
      return {
        subject: `📝 Nuova richiesta per "${event_title}"`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #2563eb;">📝 Nuova Richiesta di Iscrizione</h2>
            <p>Ciao!</p>
            <p><strong>${participant_name}</strong> ha richiesto di iscriversi al tuo evento a pagamento:</p>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <h3 style="color: #1e40af; margin: 0 0 8px 0;">${event_title}</h3>
              <p style="margin: 4px 0;"><strong>📅 Data:</strong> ${formattedDate}</p>
              <p style="margin: 4px 0;"><strong>📍 Luogo:</strong> ${event_location}</p>
              ${payment_amount ? `<p style="margin: 4px 0;"><strong>💰 Prezzo:</strong> €${payment_amount}</p>` : ''}
            </div>
            <p>Puoi approvare o rifiutare questa richiesta dalla dashboard del tuo evento.</p>
            <p style="color: #64748b; font-size: 14px; margin-top: 24px;">
              Ricevi questa email perché sei l'organizzatore dell'evento. Se non riconosci questa attività, contatta il supporto.
            </p>
          </div>
        `
      };

    case 'registration_approved':
      return {
        subject: `✅ Iscrizione approvata per "${event_title}"`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #16a34a;">✅ Iscrizione Approvata!</h2>
            <p>Ottima notizia! La tua richiesta di iscrizione è stata approvata:</p>
            <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <h3 style="color: #15803d; margin: 0 0 8px 0;">${event_title}</h3>
              <p style="margin: 4px 0;"><strong>📅 Data:</strong> ${formattedDate}</p>
              <p style="margin: 4px 0;"><strong>📍 Luogo:</strong> ${event_location}</p>
              ${payment_amount ? `<p style="margin: 4px 0;"><strong>💰 Prezzo:</strong> €${payment_amount}</p>` : ''}
            </div>
            ${payment_instructions ? `
              <div style="background: #fef3c7; border: 1px solid #fbbf24; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <h4 style="color: #92400e; margin: 0 0 8px 0;">💳 Istruzioni per il Pagamento:</h4>
                <p style="margin: 0; color: #92400e;">${payment_instructions}</p>
              </div>
            ` : ''}
            <p><strong>Prossimi passi:</strong></p>
            <ul>
              <li>Completa il pagamento seguendo le istruzioni sopra</li>
              <li>Riceverai una conferma una volta elaborato il pagamento</li>
              <li>Ti aspettiamo all'evento!</li>
            </ul>
            <p style="color: #64748b; font-size: 14px; margin-top: 24px;">
              Non riconosci questo evento? Contatta il supporto.
            </p>
          </div>
        `
      };

    case 'registration_rejected':
      return {
        subject: `❌ Richiesta non approvata per "${event_title}"`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #dc2626;">❌ Richiesta Non Approvata</h2>
            <p>Ci dispiace informarti che la tua richiesta di iscrizione non è stata approvata:</p>
            <div style="background: #fef2f2; border: 1px solid #fca5a5; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <h3 style="color: #dc2626; margin: 0 0 8px 0;">${event_title}</h3>
              <p style="margin: 4px 0;"><strong>📅 Data:</strong> ${formattedDate}</p>
              <p style="margin: 4px 0;"><strong>📍 Luogo:</strong> ${event_location}</p>
            </div>
            ${rejection_reason ? `
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <h4 style="color: #475569; margin: 0 0 8px 0;">Motivo:</h4>
                <p style="margin: 0; color: #475569;">${rejection_reason}</p>
              </div>
            ` : ''}
            <p>Puoi esplorare altri eventi simili sulla piattaforma.</p>
            <p style="color: #64748b; font-size: 14px; margin-top: 24px;">
              Non riconosci questo evento? Contatta il supporto.
            </p>
          </div>
        `
      };

    case 'payment_successful':
      return {
        subject: `💰 Pagamento confermato per "${event_title}"`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #16a34a;">💰 Pagamento Confermato!</h2>
            <p>Perfetto! Il tuo pagamento è stato elaborato con successo:</p>
            <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <h3 style="color: #15803d; margin: 0 0 8px 0;">${event_title}</h3>
              <p style="margin: 4px 0;"><strong>📅 Data:</strong> ${formattedDate}</p>
              <p style="margin: 4px 0;"><strong>📍 Luogo:</strong> ${event_location}</p>
              <p style="margin: 4px 0;"><strong>💰 Importo Pagato:</strong> €${payment_amount}</p>
            </div>
            <div style="background: #eff6ff; border: 1px solid #93c5fd; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <h4 style="color: #1d4ed8; margin: 0 0 8px 0;">🎉 Sei ufficialmente iscritto!</h4>
              <p style="margin: 0; color: #1d4ed8;">La tua partecipazione è confermata. Ti aspettiamo all'evento!</p>
            </div>
            <p><strong>Cosa fare ora:</strong></p>
            <ul>
              <li>Segna la data in calendario</li>
              <li>Riceverai promemoria prima dell'evento</li>
              <li>In caso di domande, contatta l'organizzatore</li>
            </ul>
            <p style="color: #64748b; font-size: 14px; margin-top: 24px;">
              Conserva questa email come ricevuta del pagamento.
            </p>
          </div>
        `
      };

    case 'payment_failed':
      return {
        subject: `💳 Problema con il pagamento per "${event_title}"`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #dc2626;">💳 Problema con il Pagamento</h2>
            <p>Si è verificato un problema con il pagamento per:</p>
            <div style="background: #fef2f2; border: 1px solid #fca5a5; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <h3 style="color: #dc2626; margin: 0 0 8px 0;">${event_title}</h3>
              <p style="margin: 4px 0;"><strong>📅 Data:</strong> ${formattedDate}</p>
              <p style="margin: 4px 0;"><strong>📍 Luogo:</strong> ${event_location}</p>
              <p style="margin: 4px 0;"><strong>💰 Importo:</strong> €${payment_amount}</p>
            </div>
            <div style="background: #fef3c7; border: 1px solid #fbbf24; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <h4 style="color: #92400e; margin: 0 0 8px 0;">⚠️ Cosa fare:</h4>
              <ul style="margin: 0; color: #92400e;">
                <li>Verifica i dati della carta di credito</li>
                <li>Controlla che ci siano fondi sufficienti</li>
                <li>Riprova il pagamento dalla dashboard</li>
                <li>Contatta la tua banca se il problema persiste</li>
              </ul>
            </div>
            <p>La tua richiesta di iscrizione è ancora valida. Completa il pagamento per confermare la partecipazione.</p>
            <p style="color: #64748b; font-size: 14px; margin-top: 24px;">
              Se hai bisogno di assistenza, contatta il supporto.
            </p>
          </div>
        `
      };

    case 'promoted_from_waitlist':
      return {
        subject: `🎉 Promosso da lista d'attesa per "${event_title}"`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #2563eb;">🎉 Buone Notizie!</h2>
            <p>Sei stato promosso dalla lista d'attesa:</p>
            <div style="background: #eff6ff; border: 1px solid #93c5fd; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <h3 style="color: #1d4ed8; margin: 0 0 8px 0;">${event_title}</h3>
              <p style="margin: 4px 0;"><strong>📅 Data:</strong> ${formattedDate}</p>
              <p style="margin: 4px 0;"><strong>📍 Luogo:</strong> ${event_location}</p>
              ${payment_amount ? `<p style="margin: 4px 0;"><strong>💰 Prezzo:</strong> €${payment_amount}</p>` : ''}
            </div>
            ${payment_instructions ? `
              <div style="background: #fef3c7; border: 1px solid #fbbf24; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <h4 style="color: #92400e; margin: 0 0 8px 0;">💳 Completa il Pagamento:</h4>
                <p style="margin: 0; color: #92400e;">${payment_instructions}</p>
                <p style="margin: 8px 0 0 0; color: #92400e; font-weight: bold;">⏰ Hai poco tempo per completare il pagamento!</p>
              </div>
            ` : `
              <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <h4 style="color: #15803d; margin: 0 0 8px 0;">✅ Sei ufficialmente iscritto!</h4>
                <p style="margin: 0; color: #15803d;">Evento gratuito - la tua partecipazione è confermata!</p>
              </div>
            `}
            <p>Congratulazioni! Ti aspettiamo all'evento.</p>
            <p style="color: #64748b; font-size: 14px; margin-top: 24px;">
              Non riconosci questo evento? Contatta il supporto.
            </p>
          </div>
        `
      };

    default:
      return {
        subject: "Notifica Evento",
        html: "<p>Hai ricevuto una notifica per un evento.</p>"
      };
  }
};

const logEmailEvent = async (emailData: any) => {
  try {
    const { data, error } = await supabase
      .from('email_events')
      .insert({
        user_id: emailData.user_id,
        email_address: emailData.to,
        email_type: `event_${emailData.event_type}`,
        subject: emailData.subject,
        status: 'pending',
        template_name: emailData.event_type,
        template_data: emailData.event_data
      })
      .select()
      .single();

    if (error) throw error;
    return data?.id;
  } catch (error) {
    console.error('Error logging email event:', error);
    return null;
  }
};

const updateEmailStatus = async (eventId: string, status: string, resendId?: string) => {
  try {
    const updates: any = {
      status,
      updated_at: new Date().toISOString()
    };

    if (status === 'sent') {
      updates.sent_at = new Date().toISOString();
      if (resendId) updates.resend_message_id = resendId;
    }

    await supabase
      .from('email_events')
      .update(updates)
      .eq('id', eventId);
  } catch (error) {
    console.error('Error updating email status:', error);
  }
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const emailRequest: EventEmailRequest = await req.json();
    console.log('📧 Processing event email:', emailRequest.event_type);

    // Validate required fields
    if (!emailRequest.to || !emailRequest.event_type || !emailRequest.event_data) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate email template
    const { subject, html } = generateEmailTemplate(emailRequest.event_type, emailRequest.event_data);

    // Log email event to database
    const emailEventId = await logEmailEvent({
      ...emailRequest,
      subject
    });

    try {
      // Send email using Resend
      const emailResponse = await resend.emails.send({
        from: "UniCircle <eventi@unicircle.it>",
        to: [emailRequest.to],
        subject: subject,
        html: html,
      });

      console.log("📧 Email sent successfully:", emailResponse);

      // Update email status
      if (emailEventId) {
        await updateEmailStatus(emailEventId, 'sent', emailResponse.data?.id);
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Email sent successfully',
          email_id: emailResponse.data?.id 
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } catch (emailError) {
      console.error("❌ Error sending email:", emailError);

      // Update email status to failed
      if (emailEventId) {
        await updateEmailStatus(emailEventId, 'failed');
      }

      throw emailError;
    }
  } catch (error: any) {
    console.error("❌ Error in send-event-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);