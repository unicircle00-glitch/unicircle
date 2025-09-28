import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export const PaidEventNotificationTest = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const sendTestEmail = async (type: string) => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-event-email', {
        body: {
          to: 'test@example.com',
          event_type: type,
          event_data: {
            event_title: 'Test Event - Workshop React',
            event_date: new Date().toISOString(),
            event_location: 'Università Bocconi, Milano',
            participant_name: 'Marco Rossi',
            organizer_name: 'Activity Partner',
            payment_amount: 25.00,
            payment_instructions: 'Il pagamento può essere effettuato tramite bonifico bancario o contanti il giorno dell\'evento.',
            rejection_reason: 'L\'evento non è compatibile con la tipologia di attività della nostra sede.'
          },
          user_id: user.id
        }
      });

      if (error) throw error;

      toast({
        title: "✅ Email Test Inviata",
        description: `Email di tipo "${type}" inviata con successo`,
      });
    } catch (error) {
      console.error('Error sending test email:', error);
      toast({
        title: "❌ Errore",
        description: "Impossibile inviare l'email di test",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const testNotification = async (type: string) => {
    if (!user) return;
    
    try {
      const { error } = await supabase
        .from('notifications')
        .insert({
          user_id: user.id,
          type: type,
          title: 'Test Notification',
          message: `Test notifica di tipo ${type}`,
          data: {
            event_id: 'test-event-id',
            event_title: 'Test Event'
          }
        });

      if (error) throw error;
      
      toast({
        title: "✅ Notifica Test Creata",
        description: `Notifica di tipo "${type}" creata con successo`,
      });
    } catch (error) {
      console.error('Error creating test notification:', error);
      toast({
        title: "❌ Errore",
        description: "Impossibile creare la notifica di test",
        variant: "destructive"
      });
    }
  };

  if (!user) {
    return null;
  }

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle>🧪 Test Notifiche Eventi a Pagamento</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <h4 className="font-medium">Test Email:</h4>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => sendTestEmail('registration_request')}
              disabled={loading}
            >
              Richiesta Iscrizione
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => sendTestEmail('registration_approved')}
              disabled={loading}
            >
              Iscrizione Approvata
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => sendTestEmail('registration_rejected')}
              disabled={loading}
            >
              Iscrizione Rifiutata
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => sendTestEmail('payment_successful')}
              disabled={loading}
            >
              Pagamento Riuscito
            </Button>
          </div>
          
          <div className="space-y-2">
            <h4 className="font-medium">Test Notifiche:</h4>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => testNotification('paid_event_registration_request')}
            >
              Richiesta Iscrizione
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => testNotification('paid_event_registration_approved')}
            >
              Iscrizione Approvata
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => testNotification('payment_successful')}
            >
              Pagamento Riuscito
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => testNotification('payment_failed')}
            >
              Pagamento Fallito
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};