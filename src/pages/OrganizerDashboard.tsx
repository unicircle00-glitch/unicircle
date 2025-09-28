import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import Navigation from '@/components/ui/navigation';
import { useOrganizerEvents, OrganizerEvent } from '@/hooks/useOrganizerEvents';
import { ParticipantManagement } from '@/components/ParticipantManagement';
import ParticipatingEventsList from '@/components/ParticipatingEventsList';
import { EventsWithApprovalDashboard } from '@/components/EventsWithApprovalDashboard';
import { useEventGroupChat } from '@/hooks/useEventGroupChat';
import { GroupChatManagement } from '@/components/GroupChatManagement';
import EventHistorySection from '@/components/EventHistorySection';
import EventFlowTest from '@/components/EventFlowTest';
import SimpleRejectionTest from '@/components/SimpleRejectionTest';
import { EventApprovalTest } from '@/components/EventApprovalTest';
import { CalendarDays, Users, Clock, MapPin, Euro, Settings, MessageCircle, MessageSquareOff, Trash2, XCircle, Edit, History } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const OrganizerDashboard = () => {
  const { events, loading, refetch } = useOrganizerEvents();
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const navigate = useNavigate();

  const getEventStatusBadge = (event: OrganizerEvent) => {
    if (event.event_status === 'confirmed') {
      return <Badge className="bg-green-500">Confermato</Badge>;
    } else if (event.event_status === 'cancelled') {
      return <Badge variant="destructive">Annullato</Badge>;
    } else {
      return <Badge variant="secondary">In Attesa</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('it-IT', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleDeleteEvent = async (eventId: string, eventTitle: string) => {
    setIsDeleting(eventId);
    try {
      console.log('Deleting event:', eventId, eventTitle);
      
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', eventId);

      if (error) throw error;

      toast.success(`✅ Evento "${eventTitle}" eliminato con successo`);
      refetch(); // Refresh the events list
    } catch (error) {
      console.error('Error deleting event:', error);
      toast.error('⚠️ Errore nell\'eliminazione dell\'evento');
    } finally {
      setIsDeleting(null);
    }
  };

  const handleCancelEvent = async (eventId: string, eventTitle: string) => {
    setIsCancelling(eventId);
    try {
      console.log('Cancelling event:', eventId, eventTitle, 'with reason:', cancelReason);
      
      const { error } = await supabase
        .from('events')
        .update({
          event_status: 'cancelled',
          cancellation_reason: (cancelReason?.trim?.() || 'Annullato dall\'organizzatore'),
          cancelled_at: new Date().toISOString()
        })
        .eq('id', eventId);

      if (error) throw error;

      toast.success(`✅ Evento "${eventTitle}" annullato con successo`);
      setCancelReason('');
      refetch(); // Refresh the events list
    } catch (error) {
      console.error('Error cancelling event:', error);
      toast.error('⚠️ Errore nell\'annullamento dell\'evento');
    } finally {
      setIsCancelling(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <div className="flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </div>
      </div>
    );
  }

  const OrganizedEventsTab = () => (
    events.length === 0 ? (
      <Card>
        <CardContent className="text-center py-12">
          <CalendarDays className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">Non hai ancora creato eventi</h3>
          <p className="text-muted-foreground mb-4">
            Inizia creando il tuo primo evento
          </p>
          <Button asChild>
            <Link to="/crea-evento">Crea evento</Link>
          </Button>
        </CardContent>
      </Card>
    ) : (
      <div className="grid lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          {events.map((event) => (
            <Card 
              key={event.id} 
              className={`cursor-pointer transition-all hover:shadow-lg ${
                selectedEvent === event.id ? 'ring-2 ring-primary' : ''
              }`}
              onClick={() => setSelectedEvent(selectedEvent === event.id ? null : event.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{event.title}</CardTitle>
                    <div className="flex items-center space-x-2 mt-1">
                      {getEventStatusBadge(event)}
                      {event.is_paid && (
                        <Badge variant="outline" className="text-xs">
                          <Euro className="h-3 w-3 mr-1" />
                          €{event.ticket_price}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button asChild variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
                      <Link to={`/evento/${event.id}/modifica`}>
                        <Edit className="h-4 w-4" />
                      </Link>
                    </Button>
                    
                    {event.event_status !== 'cancelled' && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-orange-600 hover:text-orange-700" onClick={(e) => e.stopPropagation()}>
                            <XCircle className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Annullare l'evento?</AlertDialogTitle>
                            <AlertDialogDescription>
                              L'evento resterà visibile come annullato. Tutti i partecipanti riceveranno una notifica.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Indietro</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleCancelEvent(event.id, event.title)}
                              disabled={isCancelling === event.id}
                              className="bg-orange-600 text-white hover:bg-orange-700"
                            >
                              {isCancelling === event.id ? 'Annullamento...' : 'Annulla evento'}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                    
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={(e) => e.stopPropagation()}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Sei sicuro?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Questa azione eliminerà definitivamente l'evento "{event.title}" e tutti i dati associati. 
                            Tutti i partecipanti riceveranno una notifica. Questa azione non può essere annullata.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annulla</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteEvent(event.id, event.title)}
                            disabled={isDeleting === event.id}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            {isDeleting === event.id ? 'Eliminazione...' : 'Elimina Evento'}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-3">
                <div className="flex items-center text-sm text-muted-foreground">
                  <CalendarDays className="h-4 w-4 mr-2" />
                  {formatDate(event.start_date)}
                </div>
                
                <div className="flex items-center text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 mr-2" />
                  {event.location_name}
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center text-sm">
                    <Users className="h-4 w-4 mr-2 text-green-500" />
                    <span className="text-green-600 font-medium">{event.confirmed_count} confermati</span>
                  </div>
                  
                  {event.pending_count > 0 && (
                    <div className="flex items-center text-sm">
                      <Clock className="h-4 w-4 mr-2 text-orange-500" />
                      <span className="text-orange-600">{event.pending_count} in attesa</span>
                    </div>
                  )}
                  
                  {event.waitlist_count > 0 && (
                    <div className="flex items-center text-sm">
                      <Users className="h-4 w-4 mr-2 text-blue-500" />
                      <span className="text-blue-600">{event.waitlist_count} in lista</span>
                    </div>
                  )}
                </div>
                
                {event.max_participants && (
                  <div className="text-xs text-muted-foreground">
                    Capacità: {event.confirmed_count}/{event.max_participants}
                    {event.confirmed_count >= event.max_participants && (
                      <Badge className="ml-2 bg-red-500 text-white text-xs">Pieno</Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="space-y-6">
          {selectedEvent ? (
            <>
              {/* Event Information */}
              {(() => {
                const event = events.find(e => e.id === selectedEvent);
                if (!event) return null;
                
                return (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <CalendarDays className="h-5 w-5 text-primary" />
                        Dettagli Evento
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h3 className="font-semibold text-lg mb-2">{event.title}</h3>
                        <p className="text-muted-foreground text-sm">{event.description}</p>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-3">
                          <div className="flex items-center text-sm">
                            <CalendarDays className="h-4 w-4 mr-2 text-primary" />
                            <div>
                              <p className="font-medium">Data inizio</p>
                              <p className="text-muted-foreground">{formatDate(event.start_date)}</p>
                            </div>
                          </div>
                          
                          {event.end_date && (
                            <div className="flex items-center text-sm">
                              <Clock className="h-4 w-4 mr-2 text-primary" />
                              <div>
                                <p className="font-medium">Data fine</p>
                                <p className="text-muted-foreground">{formatDate(event.end_date)}</p>
                              </div>
                            </div>
                          )}
                          
                          <div className="flex items-center text-sm">
                            <MapPin className="h-4 w-4 mr-2 text-primary" />
                            <div>
                              <p className="font-medium">Luogo</p>
                              <p className="text-muted-foreground">{event.location_name}</p>
                              {event.location_address && (
                                <p className="text-xs text-muted-foreground">{event.location_address}</p>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Stato:</span>
                            {getEventStatusBadge(event)}
                          </div>
                          
                          {event.is_paid && (
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">Prezzo:</span>
                              <Badge variant="outline" className="text-sm">
                                <Euro className="h-3 w-3 mr-1" />
                                €{event.ticket_price}
                              </Badge>
                            </div>
                          )}
                          
                          {event.max_participants && (
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">Capacità:</span>
                              <span className="text-sm">{event.confirmed_count}/{event.max_participants}</span>
                            </div>
                          )}
                          
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Tipo evento:</span>
                            <Badge variant="outline" className="text-xs">
                              {event.event_type === 'study_session' ? 'Sessione Studio' :
                               event.event_type === 'social' ? 'Sociale' :
                               event.event_type === 'workshop' ? 'Workshop' :
                               event.event_type === 'exam_prep' ? 'Preparazione Esame' : event.event_type}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      
                      {/* Participants Summary */}
                      <div className="border-t pt-4">
                        <h4 className="font-medium mb-2">Riepilogo Partecipanti</h4>
                        <div className="flex flex-wrap gap-4 text-sm">
                          <div className="flex items-center">
                            <Users className="h-4 w-4 mr-1 text-green-500" />
                            <span className="text-green-600 font-medium">{event.confirmed_count} Confermati</span>
                          </div>
                          
                          {event.pending_count > 0 && (
                            <div className="flex items-center">
                              <Clock className="h-4 w-4 mr-1 text-orange-500" />
                              <span className="text-orange-600">{event.pending_count} In Attesa</span>
                            </div>
                          )}
                          
                          {event.waitlist_count > 0 && (
                            <div className="flex items-center">
                              <Users className="h-4 w-4 mr-1 text-blue-500" />
                              <span className="text-blue-600">{event.waitlist_count} In Lista</span>
                            </div>
                          )}
                          
                          <div className="flex items-center">
                            <Users className="h-4 w-4 mr-1 text-muted-foreground" />
                            <span className="text-muted-foreground">{event.confirmed_count + event.pending_count + event.waitlist_count} Totali</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}
              
              {/* Group Chat Management */}
              {(() => {
                const event = events.find(e => e.id === selectedEvent);
                if (!event) return null;
                
                return (
                  <GroupChatManagement 
                    eventId={selectedEvent} 
                    eventTitle={event.title}
                    isOrganizer={true}
                    enableGroupChat={event.enable_group_chat || false}
                    userIsParticipating={true}
                    userStatus="confirmed"
                  />
                );
              })()}
              
              {/* Participant Management */}
              <ParticipantManagement 
                eventId={selectedEvent} 
                onUpdate={refetch}
              />
            </>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">Seleziona un evento</h3>
                <p className="text-muted-foreground">
                  Clicca su un evento per visualizzare i dettagli e gestire i partecipanti
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    )
  );

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">I miei eventi</h1>
          <p className="text-muted-foreground">Gestisci gli eventi che organizzi e quelli a cui partecipi</p>
        </div>

        <Tabs defaultValue="organized" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="organized">Organizzati da me</TabsTrigger>
            <TabsTrigger value="participating">A cui partecipo</TabsTrigger>
            <TabsTrigger value="hosting">Richieste Hosting</TabsTrigger>
            <TabsTrigger value="history">
              <History className="w-4 h-4 mr-1" />
              Storico
            </TabsTrigger>
            <TabsTrigger value="test">🧪 Test</TabsTrigger>
          </TabsList>
          
          <TabsContent value="organized" className="mt-6">
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : (
              <OrganizedEventsTab />
            )}
          </TabsContent>
          
          <TabsContent value="participating" className="mt-6">
            <ParticipatingEventsList />
          </TabsContent>
          
          <TabsContent value="hosting" className="mt-6">
            <EventsWithApprovalDashboard />
          </TabsContent>
          
          <TabsContent value="history" className="mt-6">
            <EventHistorySection />
          </TabsContent>
          
          <TabsContent value="test" className="mt-6">
            <div className="space-y-6">
              <EventApprovalTest />
              <EventFlowTest />
              <SimpleRejectionTest />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default OrganizerDashboard;