import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface TestResult {
  step: string;
  status: 'success' | 'error' | 'info';
  data?: any;
  timestamp: string;
}

export const EventApprovalTest: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [results, setResults] = useState<TestResult[]>([]);
  const [testing, setTesting] = useState(false);

  const addResult = (step: string, status: 'success' | 'error' | 'info', data?: any) => {
    const result: TestResult = {
      step,
      status,
      data,
      timestamp: new Date().toISOString()
    };
    console.log(`🧪 TEST ${status.toUpperCase()}: ${step}`, data);
    setResults(prev => [...prev, result]);
  };

  const runApprovalTest = async () => {
    if (!user) return;
    
    setTesting(true);
    setResults([]);
    
    try {
      // Step 0: Create a test event and hosting request first
      addResult('Step 0: Crea evento di test e richiesta hosting', 'info');
      
      // Create a test event with current user as creator
      const testEventData = {
        title: `Test Approval Event ${Date.now()}`,
        description: 'Evento creato per test del flusso di approvazione completo',
        start_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        location_name: 'Location Test',
        location_address: 'Indirizzo Test',
        event_type: 'altro' as const,
        venue_mode: 'activity' as const,
        activity_id: user.id,
        publish_status: 'PENDING_APPROVAL' as const,
        user_id: user.id // Use current authenticated user
      };

      const { data: newEvent, error: eventError } = await supabase
        .from('events')
        .insert(testEventData)
        .select()
        .single();

      if (eventError) {
        addResult('ERROR: Failed to create test event', 'error', eventError);
        return;
      }

      addResult('SUCCESS: Evento di test creato', 'success', {
        id: newEvent.id,
        title: newEvent.title,
        status: newEvent.publish_status
      });

      // Create a hosting request
      const { data: newRequest, error: requestError } = await supabase
        .from('event_activity_requests')
        .insert({
          event_id: newEvent.id,
          activity_id: user.id,
          requested_by: newEvent.user_id,
          status: 'pending',
          request_message: `Richiesta di hosting per test: ${newEvent.title}`
        })
        .select()
        .single();

      if (requestError) {
        addResult('ERROR: Failed to create hosting request', 'error', requestError);
        return;
      }

      addResult('SUCCESS: Richiesta hosting creata', 'success', {
        id: newRequest.id,
        eventId: newRequest.event_id,
        status: newRequest.status
      });

      // Step 1: Check current status in public events (before)
      addResult('Step 1: Verifica presenza in get_secure_public_events (pre-approvazione)', 'info');
      
      const { data: publicEventsBefore, error: publicBeforeError } = await supabase
        .rpc('get_secure_public_events');

      if (publicBeforeError) {
        addResult('ERROR: Failed to fetch public events (before)', 'error', publicBeforeError);
      } else {
        const foundBefore = publicEventsBefore?.find((e: any) => e.id === newEvent.id);
        addResult('INFO: Evento in lista pubblica (prima)', foundBefore ? 'success' : 'info', {
          found: !!foundBefore,
          totalEvents: publicEventsBefore?.length,
          eventData: foundBefore
        });
      }

      // Step 2: Perform approval
      addResult('Step 2: Esegui approvazione tramite funzione', 'info');
      
      const { data: approvalResult, error: approvalError } = await supabase
        .rpc('update_hosting_request_status', {
          request_event_id: newEvent.id,
          request_activity_id: user.id,
          new_status: 'approved',
          response_msg: 'Test approvazione automatica',
          responded_by_user_id: user.id
        });

      if (approvalError) {
        addResult('ERROR: Approvazione fallita', 'error', approvalError);
        return;
      }

      addResult('SUCCESS: Funzione approvazione completata', 'success', approvalResult);

      // Step 3: Check event status after approval
      addResult('Step 3: Verifica status evento dopo approvazione', 'info');
      
      const { data: updatedEvent, error: statusError } = await supabase
        .from('events')
        .select('*')
        .eq('id', newEvent.id)
        .single();

      if (statusError) {
        addResult('ERROR: Failed to fetch updated event', 'error', statusError);
      } else {
        addResult('INFO: Status evento aggiornato', 'success', {
          id: updatedEvent.id,
          title: updatedEvent.title,
          oldStatus: newEvent.publish_status,
          newStatus: updatedEvent.publish_status,
          approved_by: updatedEvent.approved_by,
          approved_at: updatedEvent.approved_at
        });
      }

      // Step 4: Check if event appears in public events now
      addResult('Step 4: Verifica presenza in get_secure_public_events (post-approvazione)', 'info');
      
      // Wait a bit for any async operations to complete
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const { data: publicEventsAfter, error: publicAfterError } = await supabase
        .rpc('get_secure_public_events');

      if (publicAfterError) {
        addResult('ERROR: Failed to fetch public events (after)', 'error', publicAfterError);
      } else {
        const foundAfter = publicEventsAfter?.find((e: any) => e.id === newEvent.id);
        addResult('INFO: Evento in lista pubblica (dopo)', foundAfter ? 'success' : 'error', {
          found: !!foundAfter,
          totalEvents: publicEventsAfter?.length,
          eventData: foundAfter,
          allStatuses: publicEventsAfter?.map((e: any) => ({ id: e.id, status: e.publish_status, title: e.title }))
        });
      }

      // Step 5: Check the hosting request status
      addResult('Step 5: Verifica status richiesta hosting aggiornata', 'info');
      
      const { data: updatedRequest, error: requestUpdateError } = await supabase
        .from('event_activity_requests')
        .select('*')
        .eq('id', newRequest.id)
        .single();

      if (requestUpdateError) {
        addResult('ERROR: Failed to fetch updated request', 'error', requestUpdateError);
      } else {
        addResult('INFO: Status richiesta hosting aggiornata', 'success', {
          id: updatedRequest.id,
          oldStatus: newRequest.status,
          newStatus: updatedRequest.status,
          responded_by: updatedRequest.responded_by,
          responded_at: updatedRequest.responded_at,
          response_message: updatedRequest.response_message
        });
      }

      addResult('🏁 Test completato', 'success');

    } catch (error) {
      addResult('CRITICAL ERROR: Test failed', 'error', error);
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>🧪 Test Approvazione Eventi Completo</CardTitle>
        <p className="text-sm text-muted-foreground">
          Test che crea un evento+richiesta e testa il flusso completo di approvazione
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button 
          onClick={runApprovalTest}
          disabled={testing || !user}
          className="w-full"
        >
          {testing ? '🔄 Test in corso...' : '▶️ Avvia Test Approvazione Completo'}
        </Button>

        {results.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-semibold">Risultati Test:</h3>
            <div className="max-h-96 overflow-y-auto space-y-2">
              {results.map((result, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg text-sm ${
                    result.status === 'success' ? 'bg-green-50 border border-green-200' :
                    result.status === 'error' ? 'bg-red-50 border border-red-200' :
                    'bg-blue-50 border border-blue-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`font-medium ${
                      result.status === 'success' ? 'text-green-700' :
                      result.status === 'error' ? 'text-red-700' :
                      'text-blue-700'
                    }`}>
                      {result.status === 'success' ? '✅' : result.status === 'error' ? '❌' : 'ℹ️'}
                    </span>
                    <span className="font-medium">{result.step}</span>
                    <span className="text-xs text-gray-500 ml-auto">
                      {new Date(result.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  {result.data && (
                    <pre className="mt-2 text-xs bg-black/5 p-2 rounded overflow-x-auto">
                      {JSON.stringify(result.data, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};