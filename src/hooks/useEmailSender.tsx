import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface EmailData {
  to: string;
  subject: string;
  html?: string;
  template_name?: string;
  template_data?: Record<string, any>;
  email_type?: string;
  notification_id?: string;
  from?: string;
}

interface EmailResponse {
  success: boolean;
  message_id?: string;
  event_id?: string;
  error?: any;
}

export const useEmailSender = () => {
  const sendEmail = async (emailData: EmailData): Promise<EmailResponse> => {
    try {
      console.log('📧 Sending email:', emailData.subject);
      
      const { data, error } = await supabase.functions.invoke('send-email', {
        body: emailData
      });

      if (error) {
        console.error('❌ Error sending email:', error);
        
        toast({
          title: "Errore invio email",
          description: "Si è verificato un errore nell'invio dell'email",
          variant: "destructive",
        });
        
        return { success: false, error };
      }

      console.log('✅ Email sent successfully:', data);
      
      if (data?.success === false) {
        toast({
          title: "Email non inviata",
          description: data.error || "L'indirizzo email potrebbe essere soppresso",
          variant: "destructive",
        });
        
        return { success: false, error: data.error };
      }

      toast({
        title: "Email inviata",
        description: "L'email è stata inviata con successo",
      });

      return { 
        success: true, 
        message_id: data?.message_id,
        event_id: data?.event_id
      };
    } catch (error) {
      console.error('❌ Exception in sendEmail:', error);
      
      toast({
        title: "Errore invio email",
        description: "Si è verificato un errore nell'invio dell'email",
        variant: "destructive",
      });
      
      return { success: false, error };
    }
  };

  const sendTemplateEmail = async (
    to: string,
    subject: string,
    template_name: string,
    template_data: Record<string, any>,
    email_type: string = 'notification'
  ): Promise<EmailResponse> => {
    return sendEmail({
      to,
      subject,
      template_name,
      template_data,
      email_type
    });
  };

  const resendFailedEmail = async (eventId: string): Promise<EmailResponse> => {
    try {
      // Get the failed email event
      const { data: emailEvent, error } = await supabase
        .from('email_events')
        .select('*')
        .eq('id', eventId)
        .single();

      if (error || !emailEvent) {
        throw new Error('Email event not found');
      }

      if (emailEvent.status !== 'failed') {
        throw new Error('Email is not in failed status');
      }

      // Retry sending the email
      return sendEmail({
        to: emailEvent.email_address,
        subject: emailEvent.subject,
        template_name: emailEvent.template_name || undefined,
        template_data: (emailEvent.template_data as Record<string, any>) || {},
        email_type: emailEvent.email_type,
        notification_id: emailEvent.notification_id || undefined
      });
    } catch (error) {
      console.error('❌ Error resending email:', error);
      
      toast({
        title: "Errore reinvio email",
        description: "Si è verificato un errore nel reinvio dell'email",
        variant: "destructive",
      });
      
      return { success: false, error };
    }
  };

  return {
    sendEmail,
    sendTemplateEmail,
    resendFailedEmail
  };
};