import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useEventStateMachine } from '@/hooks/useEventStateMachine';
import { CheckCircle, XCircle, Clock, TestTube } from 'lucide-react';

export const EventFlowTest: React.FC = () => {
  const [testLog, setTestLog] = useState<string[]>([]);
  const [testing, setTesting] = useState(false);
  const { user } = useAuth();
  const { createEvent, approveEvent } = useEventStateMachine();

  const log = (message: string, type: 'info' | 'success' | 'error' | 'warning' = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = `[${timestamp}] ${type.toUpperCase()}: ${message}`;
    console.log(logEntry);
    setTestLog(prev => [...prev, logEntry]);
  };

  const runCompleteTest = async () => {
    if (!user) {
      log('Utente non autenticato', 'error');
      return;
    }

    setTesting(true);
    setTestLog([]);
    
    try {
      log('🧪 Inizio test completo del flusso eventi', 'info');
      
      // Step 1: Verifica stato iniziale
      log('Step 1: Verifica stato database iniziale', 'info');
      
      const { data: initialEvents, error: eventsError } = await supabase
        .from('events')
        .select('id, title, publish_status')
        .order('created_at', { ascending: false })
        .limit(5);
      
      if (eventsError) {
        log(`Errore query eventi: ${eventsError.message}`, 'error');
      } else {
        log(`Eventi esistenti: ${initialEvents.length}`, 'info');
        initialEvents.forEach(event => {
          log(`- ${event.title}: ${event.publish_status}`, 'info');
        });
      }

      const { data: initialRequests, error: requestsError } = await supabase
        .from('event_activity_requests')
        .select('id, status, event_id')
        .order('created_at', { ascending: false })
        .limit(5);
      
      if (requestsError) {
        log(`Errore query richieste: ${requestsError.message}`, 'error');
      } else {
        log(`Richieste esistenti: ${initialRequests.length}`, 'info');
      }

      // Step 2: Trova un'attività per il test
      log('Step 2: Ricerca attività per test', 'info');
      
      const { data: activities, error: activitiesError } = await supabase
        .from('profiles')
        .select('user_id, display_name, activity_name')
        .eq('user_type', 'activity')
        .limit(3);
      
      if (activitiesError || !activities || activities.length === 0) {
        log('Nessuna attività trovata per il test', 'error');
        return;
      }
      
      const testActivity = activities[0];
      log(`Attività test: ${testActivity.activity_name || testActivity.display_name}`, 'info');

      // Step 3: Crea evento di test
      log('Step 3: Creazione evento di test', 'info');
      
      const testEventData = {
        title: `Test Event ${Date.now()}`,
        description: 'Evento creato per test del flusso di approvazione',
        event_type: 'altro' as const,
        price_type: 'free' as const,
        start_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        venue_mode: 'activity' as const,
        activity_id: testActivity.user_id,
        activity_name: testActivity.activity_name || testActivity.display_name,
        activity_address: 'Indirizzo Test',
        location_name: 'Location Test',
        location_city: 'Milano'
      };

      const createResult = await createEvent(testEventData);
      
      if (!createResult.success) {
        log('Creazione evento fallita', 'error');
        return;
      }
      
      log(`Evento creato con ID: ${createResult.eventId}`, 'success');
      log(`Stato iniziale: ${createResult.status}`, 'info');

      // Step 4: Verifica richiesta di hosting
      log('Step 4: Verifica richiesta di hosting creata', 'info');
      
      await new Promise(resolve => setTimeout(resolve, 2000)); // Attesa per sincronizzazione
      
      const { data: hostingRequests, error: hostingError } = await supabase
        .from('event_activity_requests')
        .select('*')
        .eq('event_id', createResult.eventId!);
      
      if (hostingError) {
        log(`Errore verifica richieste: ${hostingError.message}`, 'error');
      } else {
        log(`Richieste trovate: ${hostingRequests.length}`, hostingRequests.length > 1 ? 'warning' : 'success');
        if (hostingRequests.length > 1) {
          log('⚠️ RILEVATE RICHIESTE DUPLICATE!', 'warning');
        }
      }

      // Step 5: Verifica notifiche
      log('Step 5: Verifica notifiche create', 'info');
      
      const { data: notifications, error: notificationError } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', testActivity.user_id)
        .eq('type', 'hosting_request')
        .contains('data', { event_id: createResult.eventId });
      
      if (notificationError) {
        log(`Errore verifica notifiche: ${notificationError.message}`, 'error');
      } else {
        log(`Notifiche trovate: ${notifications.length}`, notifications.length > 1 ? 'warning' : 'success');
        if (notifications.length > 1) {
          log('⚠️ RILEVATE NOTIFICHE DUPLICATE!', 'warning');
        }
      }

      // Step 6: Simula approvazione (se siamo l'attività)
      if (user.id === testActivity.user_id) {
        log('Step 6: Simulazione approvazione evento', 'info');
        
        const approveResult = await approveEvent(createResult.eventId!, user.id);
        
        if (approveResult) {
          log('Approvazione completata', 'success');
          
          // Verifica stato finale
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          const { data: finalEvent, error: finalError } = await supabase
            .from('events')
            .select('publish_status, approved_at, approved_by')
            .eq('id', createResult.eventId!)
            .single();
          
          if (finalError) {
            log(`Errore verifica stato finale: ${finalError.message}`, 'error');
          } else {
            log(`Stato finale evento: ${finalEvent.publish_status}`, 'info');
            log(`Approvato da: ${finalEvent.approved_by}`, 'info');
            log(`Approvato il: ${finalEvent.approved_at}`, 'info');
            
            if (finalEvent.publish_status === 'PUBLIC') {
              log('✅ EVENTO PUBBLICATO CORRETTAMENTE!', 'success');
            } else {
              log(`❌ EVENTO NON PUBBLICATO! Stato: ${finalEvent.publish_status}`, 'error');
            }
          }
        } else {
          log('Approvazione fallita', 'error');
        }
      } else {
        log('Step 6: Saltato (non siamo l\'attività di test)', 'warning');
      }

      log('🏁 Test completato', 'info');

    } catch (error: any) {
      log(`Errore durante il test: ${error.message}`, 'error');
    } finally {
      setTesting(false);
    }
  };

  const clearLog = () => {
    setTestLog([]);
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TestTube className="h-5 w-5" />
          Test Flusso Eventi - Diagnostica Completa
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button 
            onClick={runCompleteTest} 
            disabled={testing || !user}
            className="flex items-center gap-2"
          >
            {testing ? (
              <>
                <Clock className="h-4 w-4 animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <TestTube className="h-4 w-4" />
                Esegui Test Completo
              </>
            )}
          </Button>
          <Button variant="outline" onClick={clearLog}>
            Pulisci Log
          </Button>
        </div>

        {!user && (
          <div className="p-4 bg-yellow-100 rounded-lg">
            <p className="text-yellow-800">Devi essere autenticato per eseguire il test.</p>
          </div>
        )}

        <div className="bg-gray-100 rounded-lg p-4 max-h-96 overflow-y-auto font-mono text-sm">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline">Log Test</Badge>
            <span className="text-xs text-gray-500">{testLog.length} voci</span>
          </div>
          
          {testLog.length === 0 ? (
            <p className="text-gray-500 italic">Nessun log disponibile. Esegui il test per vedere i dettagli.</p>
          ) : (
            <div className="space-y-1">
              {testLog.map((entry, index) => {
                const isError = entry.includes('ERROR');
                const isSuccess = entry.includes('SUCCESS');
                const isWarning = entry.includes('WARNING');
                
                return (
                  <div 
                    key={index} 
                    className={`p-2 rounded text-xs ${
                      isError ? 'bg-red-100 text-red-800' :
                      isSuccess ? 'bg-green-100 text-green-800' :
                      isWarning ? 'bg-yellow-100 text-yellow-800' :
                      'bg-white'
                    }`}
                  >
                    {entry}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default EventFlowTest;