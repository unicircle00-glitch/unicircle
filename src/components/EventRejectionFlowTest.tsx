import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useEventStateMachine } from '@/hooks/useEventStateMachine';

const EventRejectionFlowTest = () => {
  const { user } = useAuth();
  const { rejectEvent } = useEventStateMachine();
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const log = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const logMessage = `[${timestamp}] ${message}`;
    console.info(logMessage);
    setTestResults(prev => [...prev, logMessage]);
  };

  const runRejectionTest = async () => {
    if (!user) {
      log('ERROR: User not authenticated');
      return;
    }

    setIsRunning(true);
    setTestResults([]);
    
    try {
      log('🧪 INIZIO TEST FLUSSO RIFIUTO EVENTI');
      
      // Step 1: Controllare se l'utente corrente è un'attività
      log('Step 1: Verifica tipo utente');
      const { data: currentUserProfile } = await supabase
        .from('profiles')
        .select('user_type, activity_name')
        .eq('user_id', user.id)
        .single();

      if (!currentUserProfile || currentUserProfile.user_type !== 'activity') {
        log('ERROR: L\'utente corrente deve essere un\'attività per testare il rifiuto');
        return;
      }

      log(`INFO: Utente è attività: ${currentUserProfile.activity_name}`);

      // Step 2: Creare manualmente una richiesta di test nel database
      log('Step 2: Creazione richiesta di test nel database');
      
      // Prima creare un evento con un utente fittizio
      const testEventData = {
        title: `Test Rejection Event ${Date.now()}`,
        description: 'Evento creato per test del flusso di rifiuto',
        event_type: 'altro' as const,
        price_type: 'free' as const,
        start_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        start_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        venue_mode: 'activity' as const,
        publish_status: 'PENDING_APPROVAL' as const,
        user_id: '00000000-0000-0000-0000-000000000001', // ID fittizio per test
        activity_id: user.id, // L'attività corrente
        activity_name: currentUserProfile.activity_name,
        activity_address: 'Indirizzo Test',
        location_name: 'Location Test',
        location_city: 'Milano',
        location_address: 'Indirizzo Test',
        is_paid: false
      };

      // Inserire evento direttamente (bypassando RLS per il test)
      const { data: newEvent, error: eventError } = await supabase
        .from('events')
        .insert(testEventData)
        .select()
        .single();

      if (eventError || !newEvent) {
        log(`ERROR: Impossibile creare evento di test: ${eventError?.message}`);
        return;
      }

      log(`SUCCESS: Evento creato con ID: ${newEvent.id}`);

      // Step 3: Creare richiesta di hosting manualmente
      log('Step 3: Creazione richiesta di hosting');
      const { error: requestError } = await supabase
        .from('event_activity_requests')
        .insert({
          event_id: newEvent.id,
          activity_id: user.id, // L'attività corrente
          requested_by: '00000000-0000-0000-0000-000000000001', // ID fittizio
          status: 'pending',
          request_message: `Richiesta di hosting per l'evento "${newEvent.title}"`
        });

      if (requestError) {
        log(`ERROR: Impossibile creare richiesta: ${requestError.message}`);
        return;
      }

      log('SUCCESS: Richiesta di hosting creata');

      // Step 4: Verificare richiesta esistente
      log('Step 4: Verifica richiesta creata');
      const { data: hostingRequests } = await supabase
        .from('event_activity_requests')
        .select('*')
        .eq('event_id', newEvent.id)
        .eq('activity_id', user.id)
        .eq('status', 'pending');

      if (!hostingRequests || hostingRequests.length === 0) {
        log('ERROR: Richiesta di hosting non trovata');
        return;
      }

      log(`SUCCESS: Richiesta trovata: ${hostingRequests[0].id}`);

      // Step 5: Simulare rifiuto evento
      log('Step 5: Simulazione rifiuto evento');
      const rejectionReason = 'Test di rifiuto automatico';
      
      const rejectSuccess = await rejectEvent(
        newEvent.id, 
        user.id, // L'attività corrente può rifiutare
        rejectionReason
      );

      if (!rejectSuccess) {
        log('ERROR: Rifiuto evento fallito');
        return;
      }

      log('SUCCESS: Rifiuto completato');

      // Step 6: Verificare stato finale
      log('Step 6: Verifica stato finale');
      await new Promise(resolve => setTimeout(resolve, 1000));

      const { data: finalEvent } = await supabase
        .from('events')
        .select('*')
        .eq('id', newEvent.id)
        .single();

      if (finalEvent) {
        log(`INFO: Stato finale evento: ${finalEvent.publish_status}`);
        log(`INFO: Motivo rifiuto: ${finalEvent.rejected_reason}`);
        log(`INFO: Rifiutato il: ${finalEvent.rejected_at}`);
        
        if (finalEvent.publish_status === 'REJECTED') {
          log('SUCCESS: ✅ EVENTO RIFIUTATO CORRETTAMENTE!');
        } else {
          log(`ERROR: Stato evento non corretto. Atteso: REJECTED, Trovato: ${finalEvent.publish_status}`);
        }
      }

      // Step 7: Verificare che la richiesta sia stata aggiornata
      log('Step 7: Verifica aggiornamento richiesta');
      const { data: updatedRequest } = await supabase
        .from('event_activity_requests')
        .select('*')
        .eq('event_id', newEvent.id)
        .eq('activity_id', user.id);

      if (updatedRequest && updatedRequest.length > 0) {
        const request = updatedRequest[0];
        log(`INFO: Status richiesta: ${request.status}`);
        log(`INFO: Motivo risposta: ${request.response_message}`);
        log(`INFO: Risposto da: ${request.responded_by}`);
        
        if (request.status === 'rejected') {
          log('SUCCESS: ✅ RICHIESTA AGGIORNATA CORRETTAMENTE!');
        } else {
          log(`ERROR: Status richiesta non corretto. Atteso: rejected, Trovato: ${request.status}`);
        }
      } else {
        log('ERROR: Richiesta non trovata dopo aggiornamento');
      }

      // Step 8: Verificare che non ci siano più richieste pending per questo evento
      log('Step 8: Verifica rimozione dalle richieste pending');
      const { data: pendingRequests } = await supabase
        .from('event_activity_requests')
        .select('*')
        .eq('event_id', newEvent.id)
        .eq('status', 'pending');

      if (!pendingRequests || pendingRequests.length === 0) {
        log('SUCCESS: ✅ NESSUNA RICHIESTA PENDING RIMASTA!');
      } else {
        log(`ERROR: Trovate ancora ${pendingRequests.length} richieste pending`);
      }

      log('🏁 Test del flusso di rifiuto completato');

      // Cleanup: Rimuovere evento di test
      log('Cleanup: Rimozione evento di test');
      await supabase.from('events').delete().eq('id', newEvent.id);

    } catch (error: any) {
      log(`ERROR: ${error.message}`);
      console.error('Test error:', error);
    } finally {
      setIsRunning(false);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  if (!user) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            Devi essere autenticato per eseguire il test
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>🧪 Test Flusso Rifiuto Eventi</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button 
              onClick={runRejectionTest} 
              disabled={isRunning}
              variant="destructive"
            >
              {isRunning ? 'Test in corso...' : '🚫 Avvia Test Rifiuto'}
            </Button>
            
            <Button 
              onClick={clearResults} 
              variant="outline" 
              disabled={isRunning}
            >
              Pulisci Risultati
            </Button>
          </div>

          {testResults.length > 0 && (
            <div className="mt-4">
              <h3 className="font-semibold mb-2">Risultati Test:</h3>
              <div className="bg-black text-green-400 p-4 rounded-md max-h-96 overflow-y-auto font-mono text-sm">
                {testResults.map((result, index) => (
                  <div key={index} className="mb-1">
                    {result}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EventRejectionFlowTest;