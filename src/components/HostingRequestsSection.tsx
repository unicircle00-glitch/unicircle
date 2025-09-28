import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Calendar, MapPin, Users, Euro, X, Check, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { useEventHostingRequests } from '@/hooks/useEventHostingRequests';

// Interface for hosting request data (updated to match hook)
interface HostingRequest {
  id: string;
  event_id: string;
  activity_id: string;
  requested_by: string;
  request_message: string | null;
  status: string;
  created_at: string;
  event?: {
    id: string;
    title: string;
    description: string;
    start_date: string;
    end_date: string | null;
    location_name: string;
    location_address: string;
    event_type: string;
    max_participants: number | null;
    is_paid: boolean;
    ticket_price: number | null;
    cover_image_url: string | null;
  };
  requester?: {
    user_id: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

// Format date for display
const formatDate = (dateString: string): string => {
  return format(new Date(dateString), 'dd MMMM yyyy', {
    locale: it
  });
};

// Get event type label
const getEventTypeLabel = (type: string): string => {
  const eventTypeLabels: Record<string, string> = {
    'social': 'Sociale',
    'cultural': 'Culturale',
    'study_group': 'Gruppo di Studio',
    'party': 'Festa',
    'sports': 'Sport',
    'networking': 'Networking',
    'workshop': 'Workshop',
    'volunteering': 'Volontariato',
    'food_drink': 'Cibo & Bevande',
    'nightlife': 'Vita Notturna',
    'arts_crafts': 'Arte & Artigianato',
    'outdoor': 'Attività all\'aperto',
    'music': 'Musica',
    'technology': 'Tecnologia',
    'business': 'Business',
    'health_wellness': 'Salute & Benessere',
    'gaming': 'Giochi',
    'travel': 'Viaggio',
    'photography': 'Fotografia',
    'fashion': 'Moda',
    'film': 'Cinema',
    'literature': 'Letteratura',
    'comedy': 'Commedia',
    'dance': 'Danza',
    'theatre': 'Teatro',
    'conference': 'Conferenza',
    'exhibition': 'Mostra',
    'charity': 'Beneficenza',
    'religious': 'Religioso',
    'family': 'Famiglia',
    'lgbtq': 'LGBTQ+',
    'senior': 'Senior',
    'other': 'Altro'
  };
  return eventTypeLabels[type] || type;
};
export function HostingRequestsSection(): JSX.Element | null {
  const {
    user
  } = useAuth();
  const {
    requests,
    loading,
    respondToRequest
  } = useEventHostingRequests();
  const [responding, setResponding] = useState<Set<string>>(new Set());
  const [responseMessages, setResponseMessages] = useState<Record<string, string>>({});

  // Handle approve/reject request with better feedback
  const handleResponse = async (eventId: string, response: 'approved' | 'rejected') => {
    if (!user) return;
    setResponding(prev => new Set(prev).add(eventId));
    try {
      const responseMessage = responseMessages[eventId] || '';
      const request = requests.find(r => r.event_id === eventId);
      if (!request) {
        toast({
          title: "Errore",
          description: "Richiesta non trovata",
          variant: "destructive"
        });
        return;
      }

      // Use the hook function for consistency
      const success = await respondToRequest(request.id, eventId, response, responseMessage);
      if (success) {
        // Show enhanced toast notification
        toast({
          title: response === 'approved' ? "✅ Evento Approvato e Pubblicato!" : "❌ Richiesta Rifiutata",
          description: response === 'approved' ? `L'evento "${request.event?.title}" è ora pubblico e visibile a tutti gli utenti!` : `La richiesta per "${request.event?.title}" è stata rifiutata.`,
          duration: 6000 // Show for 6 seconds for better visibility
        });

        // Clear response message
        setResponseMessages(prev => {
          const newMessages = {
            ...prev
          };
          delete newMessages[eventId];
          return newMessages;
        });
      }
    } catch (error) {
      console.error('Error responding to request:', error);
      toast({
        title: "Errore",
        description: "Impossibile rispondere alla richiesta",
        variant: "destructive"
      });
    } finally {
      setResponding(prev => {
        const newSet = new Set(prev);
        newSet.delete(eventId);
        return newSet;
      });
    }
  };
  if (loading) {
    return <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <span>Richieste di Hosting</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            <span>Caricamento richieste...</span>
          </div>
        </CardContent>
      </Card>;
  }
  if (requests.length === 0) {
    return null;
  }
  return <Card>
      <CardHeader>
        <CardTitle>Richieste di Hosting ({requests.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {requests.map(request => (
          <Card key={request.id} className="border border-border">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">{request.event?.title}</h3>
                  <p className="text-muted-foreground">
                    Richiesta da: {request.requester?.display_name || 'Utente'}
                  </p>
                </div>
                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                  <Clock className="w-3 h-3 mr-1" />
                  In attesa
                </Badge>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex items-center text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4 mr-2" />
                  {formatDate(request.event?.start_date || request.created_at)}
                </div>
                <div className="flex items-center text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4 mr-2" />
                  {request.event?.location_name}
                </div>
                <div className="flex items-center text-sm text-muted-foreground">
                  <Users className="w-4 h-4 mr-2" />
                  Max {request.event?.max_participants || 'N/A'} partecipanti
                </div>
                {request.event?.is_paid && (
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Euro className="w-4 h-4 mr-2" />
                    €{request.event?.ticket_price}
                  </div>
                )}
                {request.event?.event_type && (
                  <Badge variant="secondary">
                    {getEventTypeLabel(request.event.event_type)}
                  </Badge>
                )}
              </div>

              {request.request_message && (
                <div className="mb-4 p-3 bg-muted rounded-md">
                  <p className="text-sm font-medium mb-1">Messaggio del richiedente:</p>
                  <p className="text-sm">{request.request_message}</p>
                </div>
              )}

              <div className="mb-4">
                <Textarea
                  placeholder="Aggiungi un messaggio di risposta (opzionale)..."
                  value={responseMessages[request.event_id] || ''}
                  onChange={(e) => setResponseMessages(prev => ({
                    ...prev,
                    [request.event_id]: e.target.value
                  }))}
                  className="min-h-[80px]"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => handleResponse(request.event_id, 'approved')}
                  disabled={responding.has(request.event_id)}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  {responding.has(request.event_id) ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Check className="w-4 h-4 mr-2" />
                  )}
                  Approva
                </Button>
                <Button
                  onClick={() => handleResponse(request.event_id, 'rejected')}
                  disabled={responding.has(request.event_id)}
                  variant="destructive"
                  className="flex-1"
                >
                  {responding.has(request.event_id) ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <X className="w-4 h-4 mr-2" />
                  )}
                  Rifiuta
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </CardContent>
    </Card>
}

// Export both named and default for compatibility
export default HostingRequestsSection;