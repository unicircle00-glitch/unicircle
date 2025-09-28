import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

const SimpleRejectionTest = () => {
  const { user } = useAuth();
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const log = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const logMessage = `[${timestamp}] ${message}`;
    console.info(logMessage);
    setTestResults(prev => [...prev, logMessage]);
  };

  const testRejection = async () => {
    if (!user) {
      log('ERROR: User not authenticated');
      return;
    }

    setIsRunning(true);
    setTestResults([]);
    
    try {
      log('🧪 TEST: Verifica aggiornamento richieste di rifiuto');
      
      // Step 1: Trova richieste pending per l'utente corrente
      log('Step 1: Cerca richieste pending');
      const { data: pendingRequests } = await supabase
        .from('event_activity_requests')
        .select('*')
        .eq('activity_id', user.id)
        .eq('status', 'pending')
        .limit(1);

      if (!pendingRequests || pendingRequests.length === 0) {
        log('INFO: Nessuna richiesta pending trovata per il test');
        return;
      }

      const request = pendingRequests[0];
      log(`SUCCESS: Trovata richiesta: ${request.id}`);
      log(`INFO: Event ID: ${request.event_id}`);
      log(`INFO: Requested by: ${request.requested_by}`);

      // Step 2: Test con nuova funzione SECURITY DEFINER
      log('Step 2: Test con funzione update_hosting_request_status');
      const { data: functionResult, error: functionError } = await supabase
        .rpc('update_hosting_request_status', {
          request_event_id: request.event_id,
          request_activity_id: request.activity_id,
          new_status: 'rejected',
          response_msg: 'Test di rifiuto tramite funzione',
          responded_by_user_id: user.id
        });

      if (functionError) {
        log(`ERROR: Funzione fallita: ${functionError.message}`);
        
        // Fallback: Test aggiornamento diretto
        log('Step 3: Fallback - Test aggiornamento diretto');
        const { error: updateError } = await supabase
          .from('event_activity_requests')
          .update({
            status: 'rejected',
            response_message: 'Test di rifiuto diretto',
            responded_by: user.id,
            responded_at: new Date().toISOString()
          })
          .eq('id', request.id)
          .eq('activity_id', user.id)
          .eq('status', 'pending');

        if (updateError) {
          log(`ERROR: Aggiornamento diretto fallito: ${updateError.message}`);
          log(`ERROR: Code: ${updateError.code}`);
          
          // Step 4: Verifica RLS policy
          log('Step 4: Verifica condizioni RLS');
          log(`INFO: user.id = ${user.id}`);
          log(`INFO: activity_id = ${request.activity_id}`);
          log(`INFO: user.id === activity_id: ${user.id === request.activity_id}`);
          
          if (user.id !== request.activity_id) {
            log('ERROR: RLS Policy violata - user.id non corrisponde ad activity_id');
          }
        } else {
          log('SUCCESS: ✅ AGGIORNAMENTO DIRETTO RIUSCITO!');
        }
      } else {
        log(`SUCCESS: ✅ FUNZIONE RIUSCITA! Risultato: ${functionResult}`);
        
        // Verificare l'aggiornamento
        const { data: updatedRequest } = await supabase
          .from('event_activity_requests')
          .select('*')
          .eq('id', request.id)
          .single();

        if (updatedRequest) {
          log(`INFO: Nuovo status: ${updatedRequest.status}`);
          log(`INFO: Response message: ${updatedRequest.response_message}`);
          log(`INFO: Responded by: ${updatedRequest.responded_by}`);
        }
      }

      log('🏁 Test completato');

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
          <CardTitle>🧪 Test Funzione Sicura</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button 
              onClick={testRejection} 
              disabled={isRunning}
              variant="destructive"
            >
              {isRunning ? 'Test in corso...' : '🚫 Test Funzione Sicura'}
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

export default SimpleRejectionTest;