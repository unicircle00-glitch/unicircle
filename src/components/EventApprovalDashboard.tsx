import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useRealtimeHostingRequests } from '@/hooks/useRealtimeHostingRequests';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Calendar, MapPin, Users, CheckCircle, XCircle, MessageSquare, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { toast } from 'sonner';

interface PendingEventRequest {
  id: string;
  event_id: string;
  requested_by: string;
  request_message?: string;
  created_at: string;
  event: {
    title: string;
    description: string;
    start_at: string;
    end_at?: string;
    event_type: string;
    venue_mode: string;
    max_participants?: number;
    price_type: string;
    price_amount?: number;
    location_city: string;
  };
  requester: {
    display_name: string;
    avatar_url?: string;
  };
}

export const EventApprovalDashboard: React.FC = () => {
  const { user } = useAuth();
  const { requests, loading: fetchLoading, error, refetch } = useRealtimeHostingRequests();
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);

  const handleApprove = async (request: any) => {
    console.log('🚀 Starting atomic approval process for request:', request.id);
    setProcessing(request.id);
    
    try {
      // Call the new atomic approval function
      const { data, error } = await supabase.rpc('approve_event_hosting_request', {
        p_request_id: request.id,
        p_event_id: request.event_id,
        p_approver_id: request.activity_id,
        p_response_message: 'Richiesta approvata'
      });

      if (error) {
        console.error('❌ Approval error:', error);
        throw error;
      }

      console.log('✅ Approval result:', data);
      const result = data as { success: boolean; error?: string; event_title?: string };
      
      if (!result?.success) {
        throw new Error(result?.error || 'Approval failed');
      }

      toast.success(`✅ Evento "${result.event_title || 'evento'}" approvato e pubblicato!`);
      
      // Force immediate refresh to remove from pending requests
      refetch();
    } catch (error) {
      console.error('❌ Error in approval process:', error);
      const errorMessage = error.message || 'Errore nell\'approvazione della richiesta';
      toast.error(`⚠️ ${errorMessage}`);
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest) return;
    
    console.log('🚀 Starting atomic rejection process for request:', selectedRequest.id);
    setProcessing(selectedRequest.id);
    
    try {
      // Call the new atomic rejection function
      const { data, error } = await supabase.rpc('reject_event_hosting_request', {
        p_request_id: selectedRequest.id,
        p_event_id: selectedRequest.event_id,
        p_approver_id: selectedRequest.activity_id,
        p_response_message: rejectReason || 'Richiesta rifiutata'
      });

      if (error) {
        console.error('❌ Rejection error:', error);
        throw error;
      }

      console.log('✅ Rejection result:', data);
      const result = data as { success: boolean; error?: string };
      
      if (!result?.success) {
        throw new Error(result?.error || 'Rejection failed');
      }

      toast.success(`❌ Richiesta rifiutata`);
      
      // Force immediate refresh
      refetch();
      
      setRejectDialogOpen(false);
      setRejectReason('');
      setSelectedRequest(null);
    } catch (error) {
      console.error('❌ Error in rejection process:', error);
      const errorMessage = error.message || 'Errore nel rifiuto della richiesta';
      toast.error(`⚠️ ${errorMessage}`);
    } finally {
      setProcessing(null);
    }
  };

  const openRejectDialog = (request: any) => {
    setSelectedRequest(request);
    setRejectDialogOpen(true);
  };

  const formatEventType = (type: string) => {
    const types: Record<string, string> = {
      'studio_gruppo': 'Studio di Gruppo',
      'aperitivo': 'Aperitivo',
      'gioco_tavolo': 'Gioco da Tavolo',
      'evento_sportivo': 'Evento Sportivo',
      'conferenza': 'Conferenza',
      'workshop': 'Workshop',
      'festa': 'Festa',
      'altro': 'Altro'
    };
    return types[type] || type;
  };

  if (fetchLoading) {
    return (
      <div className="space-y-4">
        <div className="h-6 bg-muted animate-pulse rounded"></div>
        <div className="h-32 bg-muted animate-pulse rounded"></div>
        <div className="h-32 bg-muted animate-pulse rounded"></div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-destructive" />
            Errore
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-destructive mb-4">{error}</p>
            <Button onClick={refetch} variant="outline">
              Riprova
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (requests.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            Richieste Eventi
          </CardTitle>
          <CardDescription>
            Gestisci le richieste di hosting degli eventi nella tua sede
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Nessuna richiesta di approvazione in attesa</p>
            <p className="text-sm mt-2">Quando qualcuno richiederà di ospitare un evento nella tua sede, apparirà qui</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Richieste Eventi</h2>
        <p className="text-muted-foreground">
          {requests.length} richiesta{requests.length !== 1 ? 'e' : ''} di approvazione in attesa
        </p>
      </div>

      <div className="grid gap-4">
        {requests.map((request) => (
          <Card key={request.id} className="relative">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1 flex-1">
                  <CardTitle className="text-lg">{request.event.title}</CardTitle>
                  <CardDescription className="flex items-center gap-4 text-sm">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {format(new Date(request.event.start_at), 'PPpp', { locale: it })}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {request.event.location_city}
                    </span>
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="ml-4">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  In attesa
                </Badge>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="font-medium">Tipo:</span>
                  <p className="text-muted-foreground">{formatEventType(request.event.event_type)}</p>
                </div>
                <div>
                  <span className="font-medium">Partecipanti:</span>
                  <p className="text-muted-foreground">
                    {request.event.max_participants ? `Max ${request.event.max_participants}` : 'Illimitati'}
                  </p>
                </div>
                <div>
                  <span className="font-medium">Prezzo:</span>
                  <p className="text-muted-foreground">
                    {request.event.price_type === 'paid' 
                      ? `€${request.event.price_amount}` 
                      : 'Gratuito'
                    }
                  </p>
                </div>
              </div>

              <div>
                <span className="font-medium text-sm">Organizzatore:</span>
                <div className="flex items-center gap-2 mt-1">
                  {request.requester?.avatar_url && (
                    <img 
                      src={request.requester.avatar_url} 
                      alt="Avatar" 
                      className="h-6 w-6 rounded-full"
                    />
                  )}
                  <span className="text-sm text-muted-foreground">
                    {request.requester?.display_name || 'Organizzatore'}
                  </span>
                </div>
              </div>

              <div>
                <span className="font-medium text-sm">Descrizione:</span>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                  {request.event.description}
                </p>
              </div>

              {request.request_message && (
                <div>
                  <span className="font-medium text-sm">Messaggio:</span>
                  <p className="text-sm text-muted-foreground mt-1 italic">
                    "{request.request_message}"
                  </p>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t">
                <Button 
                  onClick={() => handleApprove(request)}
                  disabled={processing === request.id}
                  className="flex-1"
                  size="sm"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  {processing === request.id ? 'Approvando...' : 'Approva'}
                </Button>
                
                <Button 
                  variant="destructive" 
                  onClick={() => openRejectDialog(request)}
                  disabled={processing === request.id}
                  className="flex-1"
                  size="sm"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Rifiuta
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dialog per rifiuto con motivo */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rifiuta Richiesta</DialogTitle>
            <DialogDescription>
              Stai per rifiutare la richiesta per "{selectedRequest?.event.title}". 
              Puoi fornire un motivo opzionale.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Motivo del rifiuto (opzionale)</label>
              <Textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Es: La sede non è disponibile in quella data, l'evento non è adatto al nostro spazio..."
                className="mt-1"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setRejectDialogOpen(false)}
              disabled={processing !== null}
            >
              Annulla
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleReject}
              disabled={processing !== null}
            >
              {processing !== null ? 'Rifiutando...' : 'Rifiuta Richiesta'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EventApprovalDashboard;