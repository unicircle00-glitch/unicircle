import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EventNotificationRequest {
  type: 'new_request' | 'approved' | 'rejected' | 'promoted_and_approved';
  organizer_email?: string;
  organizer_name?: string;
  participant_email?: string;
  participant_name?: string;
  event_title: string;
  event_date: string;
  event_location: string;
  is_paid?: boolean;
  ticket_price?: number;
}

const handler = async (req: Request): Promise<Response> => {
  console.log('🔔 Event notification function called');
  
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const requestData: EventNotificationRequest = await req.json();
    console.log('📧 Processing email notification:', requestData);

    const {
      type,
      organizer_email,
      organizer_name,
      participant_email,
      participant_name,
      event_title,
      event_date,
      event_location,
      is_paid,
      ticket_price
    } = requestData;

    const eventDateFormatted = new Date(event_date).toLocaleDateString('it-IT', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    let emailResponse;

    switch (type) {
      case 'new_request':
        // Email all'organizzatore per nuova richiesta
        emailResponse = await resend.emails.send({
          from: "UniCircle <noreply@unicircle.it>",
          to: [organizer_email!],
          subject: `🎯 Nuova richiesta per "${event_title}"`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #6366f1; margin: 0;">UniCircle</h1>
                <p style="color: #6b7280; margin: 5px 0;">Gestisci il tuo evento</p>
              </div>
              
              <div style="background: #f8fafc; padding: 25px; border-radius: 10px; margin-bottom: 20px;">
                <h2 style="color: #1f2937; margin-top: 0;">👤 Nuova Richiesta di Iscrizione</h2>
                <p style="color: #374151; line-height: 1.6;">
                  <strong>${participant_name}</strong> ha inviato una richiesta di iscrizione per il tuo evento:
                </p>
              </div>

              <div style="background: #ffffff; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px; margin-bottom: 25px;">
                <h3 style="color: #6366f1; margin-top: 0;">📅 ${event_title}</h3>
                <p style="color: #6b7280; margin: 5px 0;"><strong>📍 Dove:</strong> ${event_location}</p>
                <p style="color: #6b7280; margin: 5px 0;"><strong>🕐 Quando:</strong> ${eventDateFormatted}</p>
                ${is_paid ? `<p style="color: #6b7280; margin: 5px 0;"><strong>💰 Prezzo:</strong> €${ticket_price}</p>` : ''}
              </div>

              <div style="text-align: center; margin: 30px 0;">
                <p style="color: #374151; margin-bottom: 15px;">Accedi alla dashboard per approvare o rifiutare:</p>
                <a href="https://unicircle.it/evento/${event_date}" 
                   style="background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 500;">
                  🎯 Gestisci Richieste
                </a>
              </div>

              <div style="background: #fef3cd; border-left: 4px solid #f59e0b; padding: 15px; margin-top: 20px;">
                <p style="color: #92400e; margin: 0; font-size: 14px;">
                  💡 <strong>Suggerimento:</strong> Rispondi rapidamente alle richieste per offrire la migliore esperienza agli utenti!
                </p>
              </div>
            </div>
          `,
        });
        break;

      case 'approved':
        // Email al partecipante per approvazione
        emailResponse = await resend.emails.send({
          from: "UniCircle <noreply@unicircle.it>",
          to: [participant_email!],
          subject: `✅ Richiesta approvata per "${event_title}"`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #10b981; margin: 0;">🎉 Richiesta Approvata!</h1>
              </div>
              
              <div style="background: #ecfdf5; border: 1px solid #10b981; padding: 25px; border-radius: 10px; margin-bottom: 20px;">
                <p style="color: #065f46; line-height: 1.6; font-size: 16px;">
                  Ciao <strong>${participant_name}</strong>! 🎊
                </p>
                <p style="color: #065f46; line-height: 1.6;">
                  La tua richiesta di iscrizione per <strong>"${event_title}"</strong> è stata approvata da <strong>${organizer_name}</strong>!
                </p>
              </div>

              <div style="background: #ffffff; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px; margin-bottom: 25px;">
                <h3 style="color: #6366f1; margin-top: 0;">📅 Dettagli Evento</h3>
                <p style="color: #6b7280; margin: 5px 0;"><strong>📍 Dove:</strong> ${event_location}</p>
                <p style="color: #6b7280; margin: 5px 0;"><strong>🕐 Quando:</strong> ${eventDateFormatted}</p>
                ${is_paid ? `<p style="color: #6b7280; margin: 5px 0;"><strong>💰 Prezzo:</strong> €${ticket_price}</p>` : ''}
              </div>

              ${is_paid ? `
              <div style="background: #fef3cd; border-left: 4px solid #f59e0b; padding: 15px; margin-bottom: 20px;">
                <p style="color: #92400e; margin: 0;">
                  💰 <strong>Pagamento:</strong> Contatta l'organizzatore per accordare le modalità di pagamento.
                </p>
              </div>
              ` : ''}

              <div style="text-align: center; margin: 30px 0;">
                <a href="https://unicircle.it/i-miei-eventi" 
                   style="background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 500;">
                  🎊 Vedi I Miei Eventi
                </a>
              </div>

              <p style="color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px;">
                Ci vediamo all'evento! 🚀<br>
                Il team di UniCircle
              </p>
            </div>
          `,
        });
        break;

      case 'rejected':
        // Email al partecipante per rifiuto
        emailResponse = await resend.emails.send({
          from: "UniCircle <noreply@unicircle.it>",
          to: [participant_email!],
          subject: `ℹ️ Aggiornamento richiesta per "${event_title}"`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #6b7280; margin: 0;">UniCircle</h1>
              </div>
              
              <div style="background: #fef2f2; border: 1px solid #fca5a5; padding: 25px; border-radius: 10px; margin-bottom: 20px;">
                <h2 style="color: #dc2626; margin-top: 0;">📋 Aggiornamento Richiesta</h2>
                <p style="color: #7f1d1d; line-height: 1.6;">
                  Ciao <strong>${participant_name}</strong>,
                </p>
                <p style="color: #7f1d1d; line-height: 1.6;">
                  La tua richiesta per <strong>"${event_title}"</strong> non è stata approvata dall'organizzatore.
                </p>
              </div>

              <div style="background: #f0f9ff; border-left: 4px solid #3b82f6; padding: 15px; margin-bottom: 20px;">
                <p style="color: #1e40af; margin: 0;">
                  💡 <strong>Non preoccuparti!</strong> Ci sono tantissimi altri eventi fantastici su UniCircle.
                </p>
              </div>

              <div style="text-align: center; margin: 30px 0;">
                <a href="https://unicircle.it/eventi" 
                   style="background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 500;">
                  🔍 Scopri Altri Eventi
                </a>
              </div>

              <p style="color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px;">
                Continua a esplorare UniCircle!<br>
                Il team di UniCircle
              </p>
            </div>
          `,
        });
        break;

      case 'promoted_and_approved':
        // Email al partecipante per promozione dalla lista d'attesa + approvazione
        emailResponse = await resend.emails.send({
          from: "UniCircle <noreply@unicircle.it>",
          to: [participant_email!],
          subject: `🎉 Promosso e approvato per "${event_title}"`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #10b981; margin: 0;">🎉 Fantastico!</h1>
              </div>
              
              <div style="background: #ecfdf5; border: 1px solid #10b981; padding: 25px; border-radius: 10px; margin-bottom: 20px;">
                <p style="color: #065f46; line-height: 1.6; font-size: 16px;">
                  Ciao <strong>${participant_name}</strong>! 🚀
                </p>
                <p style="color: #065f46; line-height: 1.6;">
                  Sei stato promosso dalla lista d'attesa per <strong>"${event_title}"</strong> e la tua partecipazione è stata approvata!
                </p>
              </div>

              <div style="background: #ffffff; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px; margin-bottom: 25px;">
                <h3 style="color: #6366f1; margin-top: 0;">📅 Dettagli Evento</h3>
                <p style="color: #6b7280; margin: 5px 0;"><strong>📍 Dove:</strong> ${event_location}</p>
                <p style="color: #6b7280; margin: 5px 0;"><strong>🕐 Quando:</strong> ${eventDateFormatted}</p>
                ${is_paid ? `<p style="color: #6b7280; margin: 5px 0;"><strong>💰 Prezzo:</strong> €${ticket_price}</p>` : ''}
              </div>

              ${is_paid ? `
              <div style="background: #fef3cd; border-left: 4px solid #f59e0b; padding: 15px; margin-bottom: 20px;">
                <p style="color: #92400e; margin: 0;">
                  💰 <strong>Pagamento:</strong> Contatta l'organizzatore per accordare le modalità di pagamento.
                </p>
              </div>
              ` : ''}

              <div style="text-align: center; margin: 30px 0;">
                <a href="https://unicircle.it/i-miei-eventi" 
                   style="background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 500;">
                  🎊 Vedi I Miei Eventi
                </a>
              </div>

              <p style="color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px;">
                Ci vediamo all'evento! 🎉<br>
                Il team di UniCircle
              </p>
            </div>
          `,
        });
        break;

      case 'rejected':
        // Email al partecipante per rifiuto
        emailResponse = await resend.emails.send({
          from: "UniCircle <noreply@unicircle.it>",
          to: [participant_email!],
          subject: `ℹ️ Aggiornamento richiesta per "${event_title}"`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #6b7280; margin: 0;">UniCircle</h1>
              </div>
              
              <div style="background: #fef2f2; border: 1px solid #fca5a5; padding: 25px; border-radius: 10px; margin-bottom: 20px;">
                <h2 style="color: #dc2626; margin-top: 0;">📋 Aggiornamento Richiesta</h2>
                <p style="color: #7f1d1d; line-height: 1.6;">
                  Ciao <strong>${participant_name}</strong>,
                </p>
                <p style="color: #7f1d1d; line-height: 1.6;">
                  La tua richiesta per <strong>"${event_title}"</strong> non è stata approvata dall'organizzatore.
                </p>
              </div>

              <div style="background: #f0f9ff; border-left: 4px solid #3b82f6; padding: 15px; margin-bottom: 20px;">
                <p style="color: #1e40af; margin: 0;">
                  💡 <strong>Non preoccuparti!</strong> Ci sono tantissimi altri eventi fantastici su UniCircle.
                </p>
              </div>

              <div style="text-align: center; margin: 30px 0;">
                <a href="https://unicircle.it/eventi" 
                   style="background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 500;">
                  🔍 Scopri Altri Eventi
                </a>
              </div>

              <p style="color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px;">
                Continua a esplorare UniCircle!<br>
                Il team di UniCircle
              </p>
            </div>
          `,
        });
        break;

      case 'promoted_and_approved':
        // Email al partecipante per promozione dalla lista d'attesa + approvazione
        emailResponse = await resend.emails.send({
          from: "UniCircle <noreply@unicircle.it>",
          to: [participant_email!],
          subject: `🎉 Promosso e approvato per "${event_title}"`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #10b981; margin: 0;">🎉 Fantastico!</h1>
              </div>
              
              <div style="background: #ecfdf5; border: 1px solid #10b981; padding: 25px; border-radius: 10px; margin-bottom: 20px;">
                <p style="color: #065f46; line-height: 1.6; font-size: 16px;">
                  Ciao <strong>${participant_name}</strong>! 🚀
                </p>
                <p style="color: #065f46; line-height: 1.6;">
                  Sei stato promosso dalla lista d'attesa per <strong>"${event_title}"</strong> e la tua partecipazione è stata approvata!
                </p>
              </div>

              <div style="background: #ffffff; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px; margin-bottom: 25px;">
                <h3 style="color: #6366f1; margin-top: 0;">📅 Dettagli Evento</h3>
                <p style="color: #6b7280; margin: 5px 0;"><strong>📍 Dove:</strong> ${event_location}</p>
                <p style="color: #6b7280; margin: 5px 0;"><strong>🕐 Quando:</strong> ${eventDateFormatted}</p>
                ${is_paid ? `<p style="color: #6b7280; margin: 5px 0;"><strong>💰 Prezzo:</strong> €${ticket_price}</p>` : ''}
              </div>

              ${is_paid ? `
              <div style="background: #fef3cd; border-left: 4px solid #f59e0b; padding: 15px; margin-bottom: 20px;">
                <p style="color: #92400e; margin: 0;">
                  💰 <strong>Pagamento:</strong> Contatta l'organizzatore per accordare le modalità di pagamento.
                </p>
              </div>
              ` : ''}

              <div style="text-align: center; margin: 30px 0;">
                <a href="https://unicircle.it/i-miei-eventi" 
                   style="background: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: 500;">
                  🎊 Vedi I Miei Eventi
                </a>
              </div>

              <p style="color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px;">
                Ci vediamo all'evento! 🎉<br>
                Il team di UniCircle
              </p>
            </div>
          `,
        });
        break;

      default:
        throw new Error(`Tipo di notifica non supportato: ${type}`);
    }

    console.log("✅ Email inviata con successo:", emailResponse);

    return new Response(JSON.stringify({ success: true, emailResponse }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("❌ Errore nell'invio email:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);