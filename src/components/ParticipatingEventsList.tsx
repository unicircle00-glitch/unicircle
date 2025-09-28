import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { CalendarDays, MapPin, Euro, MessageCircle, User, X, CheckCircle, Clock, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useParticipatingEvents, ParticipatingEvent } from '@/hooks/useParticipatingEvents';
import { useAuth } from '@/hooks/useAuth';
import { useEventRealtime } from '@/hooks/useEventRealtime';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const ParticipatingEventsList = () => {
  const { events, loading, cancelParticipation } = useParticipatingEvents();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [statusChanging, setStatusChanging] = useState<Set<string>>(new Set());

  // Setup realtime updates for event deletions/cancellations
  useEventRealtime({
    onEventDeleted: (eventId, eventTitle) => {
      console.log('Event deleted notification received:', eventId, eventTitle);
      // The useParticipatingEvents hook will handle removing from list via its own realtime listener
    },
    onEventCancelled: (eventId, eventTitle) => {
      console.log('Event cancelled notification received:', eventId, eventTitle);
      // Additional handling if needed - the main hook will handle status updates
    }
  });

  // Monitor status changes for visual feedback
  useEffect(() => {
    const currentIds = events.map(e => e.id);
    const previousIds = new Set(statusChanging);
    
    // Clear status changing for events no longer in list or with stable status
    const newStatusChanging = new Set<string>();
    currentIds.forEach(id => {
      const event = events.find(e => e.id === id);
      if (event && event.participation_status === 'pending_confirm') {
        newStatusChanging.add(id);
      }
    });
    
    if (newStatusChanging.size !== statusChanging.size || 
        [...newStatusChanging].some(id => !statusChanging.has(id))) {
      setStatusChanging(newStatusChanging);
    }
  }, [events]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('it-IT', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
      case 'confirmed_paid':
        return (
          <Badge className="bg-green-500 text-white animate-pulse-subtle">
            <CheckCircle className="h-3 w-3 mr-1" />
            Iscritto
          </Badge>
        );
      case 'pending_confirm':
        return (
          <Badge className="bg-purple-500 text-white animate-pulse">
            <Clock className="h-3 w-3 mr-1" />
            In attesa di conferma
          </Badge>
        );
      case 'waitlist':
        return (
          <Badge className="bg-orange-500 text-white">
            <Users className="h-3 w-3 mr-1" />
            In lista d'attesa
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getEventStatusBadge = (eventStatus?: string) => {
    if (eventStatus === 'cancelled') {
      return (
        <Badge variant="destructive">
          ⚠️ Evento Annullato
        </Badge>
      );
    }
    return null;
  };

  const getActionText = (status: string) => {
    switch (status) {
      case 'confirmed':
      case 'confirmed_paid':
        return 'Annulla iscrizione';
      case 'pending_confirm':
        return 'Annulla richiesta';
      case 'waitlist':
        return 'Rinuncia';
      default:
        return 'Annulla';
    }
  };

  const handleCancelParticipation = async (event: ParticipatingEvent) => {
    setActionLoading(event.id);
    try {
      const result = await cancelParticipation(event.id);
      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.message || 'Errore durante la cancellazione');
      }
    } catch (error) {
      toast.error('Errore durante la cancellazione');
    } finally {
      setActionLoading(null);
    }
  };

  const handleContactOrganizer = async (organizerId: string) => {
    if (!user) return;

    try {
      const { data: conversationId, error } = await supabase.rpc('get_or_create_conversation', {
        other_user_id: organizerId
      });

      if (error) throw error;

      navigate(`/chat/${conversationId}`);
    } catch (error) {
      console.error('Error creating conversation:', error);
      toast.error('Errore durante la creazione della chat');
    }
  };

  const handleGroupChat = async (eventId: string) => {
    try {
      // Find group conversation for this event
      const { data: conversation, error } = await supabase
        .from('conversations')
        .select('id')
        .eq('event_id', eventId)
        .eq('conversation_type', 'group')
        .maybeSingle();

      if (error) {
        console.error('Error fetching group conversation:', error);
      }

      if (!conversation?.id) {
        toast.error('Chat di gruppo non disponibile');
        return;
      }

      navigate(`/chat/group/${conversation.id}`);
    } catch (error) {
      console.error('Error accessing group chat:', error);
      toast.error('Errore durante l\'accesso alla chat');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-3 bg-muted rounded w-1/2"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <CalendarDays className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">Non sei ancora iscritto ad alcun evento</h3>
          <p className="text-muted-foreground mb-4">
            Scopri eventi interessanti nella tua zona
          </p>
          <Button asChild>
            <Link to="/eventi">Scopri eventi</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {events.map((event) => {
        const isStatusChanging = statusChanging.has(event.id);
        
        return (
          <Card 
            key={event.id} 
            className={`hover:shadow-lg transition-all duration-300 ${
              isStatusChanging ? 'ring-2 ring-primary ring-opacity-50 shadow-lg' : ''
            }`}
          >
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <CardTitle className="text-lg mb-1">{event.title}</CardTitle>
                  <div className="flex items-center space-x-2 flex-wrap">
                    {getStatusBadge(event.participation_status)}
                    {getEventStatusBadge(event.event_status)}
                    {event.is_paid && (
                      <Badge variant="outline" className="text-xs">
                        <Euro className="h-3 w-3 mr-1" />
                        €{event.ticket_price}
                      </Badge>
                    )}
                    {isStatusChanging && (
                      <Badge variant="outline" className="text-xs animate-pulse">
                        Aggiornamento in corso...
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
          
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center text-sm text-muted-foreground">
                <CalendarDays className="h-4 w-4 mr-2" />
                {formatDate(event.start_date)}
              </div>
              
              <div className="flex items-center text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 mr-2" />
                {event.location_name}
              </div>
            </div>
            
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to={`/evento/${event.id}`}>Dettagli evento</Link>
              </Button>
              
              {event.participation_status === 'confirmed' && event.enable_group_chat && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleGroupChat(event.id)}
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Chat di gruppo
                </Button>
              )}
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleContactOrganizer(event.organizer_id)}
              >
                <User className="h-4 w-4 mr-2" />
                Contatta organizzatore
              </Button>
              
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={actionLoading === event.id}
                    className="text-destructive hover:text-destructive"
                  >
                    <X className="h-4 w-4 mr-2" />
                    {getActionText(event.participation_status)}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Conferma azione</AlertDialogTitle>
                    <AlertDialogDescription>
                      Sei sicuro di voler {getActionText(event.participation_status).toLowerCase()} per l'evento "{event.title}"?
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annulla</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => handleCancelParticipation(event)}
                      disabled={actionLoading === event.id}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {actionLoading === event.id ? 'Elaborazione...' : 'Conferma'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>
      );
      })}
    </div>
  );
};

export default ParticipatingEventsList;