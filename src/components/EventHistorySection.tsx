import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useOrganizerEventHistory, HistoryEvent } from '@/hooks/useOrganizerEventHistory';
import { CalendarDays, Users, Copy, Trash2, Euro, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const EventHistorySection = () => {
  const { historyEvents, loading, duplicateEvent, deleteEventPermanently } = useOrganizerEventHistory();
  const [duplicating, setDuplicating] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const navigate = useNavigate();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('it-IT', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (event: HistoryEvent) => {
    if (event.event_status === 'cancelled') {
      return <Badge variant="destructive">Annullato</Badge>;
    }
    return <Badge className="bg-gray-500">Concluso</Badge>;
  };

  const handleDuplicateEvent = async (event: HistoryEvent) => {
    setDuplicating(event.id);
    try {
      const newEvent = await duplicateEvent(event);
      toast.success(`✅ Evento duplicato! Ricordati di impostare le nuove date.`);
      // Navigate to edit the new event
      navigate(`/evento/${newEvent.id}/modifica`);
    } catch (error) {
      console.error('Error duplicating event:', error);
      toast.error('⚠️ Errore durante la duplicazione dell\'evento');
    } finally {
      setDuplicating(null);
    }
  };

  const handleDeleteEvent = async (eventId: string, eventTitle: string) => {
    setDeleting(eventId);
    try {
      await deleteEventPermanently(eventId);
      toast.success(`✅ Evento "${eventTitle}" eliminato definitivamente`);
    } catch (error) {
      console.error('Error deleting event:', error);
      toast.error('⚠️ Errore nell\'eliminazione dell\'evento');
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (historyEvents.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <CalendarDays className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">Nessun evento nello storico</h3>
          <p className="text-muted-foreground">
            Gli eventi terminati appariranno qui automaticamente
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {historyEvents.map((event) => (
        <Card key={event.id} className="transition-all hover:shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <CardTitle className="text-lg">{event.title}</CardTitle>
                <div className="flex items-center space-x-2 mt-1">
                  {getStatusBadge(event)}
                  {event.is_paid && (
                    <Badge variant="outline" className="text-xs">
                      <Euro className="h-3 w-3 mr-1" />
                      €{event.ticket_price}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDuplicateEvent(event)}
                  disabled={duplicating === event.id}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Copy className="h-4 w-4" />
                </Button>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-destructive hover:text-destructive"
                      disabled={deleting === event.id}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Elimina definitivamente</AlertDialogTitle>
                      <AlertDialogDescription>
                        Sei sicuro di voler eliminare definitivamente l'evento "{event.title}" dallo storico? 
                        Questa azione non può essere annullata.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Annulla</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDeleteEvent(event.id, event.title)}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Elimina Definitivamente
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-3">
            {/* Date e Luogo */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center text-sm text-muted-foreground">
                  <CalendarDays className="h-4 w-4 mr-2" />
                  <div>
                    <p className="font-medium">Inizio: {formatDate(event.start_date)}</p>
                    {event.end_date && (
                      <p>Fine: {formatDate(event.end_date)}</p>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 mr-2" />
                {event.location_name}
              </div>
            </div>
            
            {/* Statistiche Partecipanti */}
            <div className="border-t pt-3">
              <h4 className="font-medium mb-2 text-sm">Riepilogo Partecipazioni</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="text-center p-2 bg-green-50 rounded-lg">
                  <div className="flex items-center justify-center mb-1">
                    <Users className="h-4 w-4 mr-1 text-green-500" />
                  </div>
                  <p className="font-semibold text-green-600">{event.confirmed_count}</p>
                  <p className="text-xs text-green-600">Confermati</p>
                </div>
                
                <div className="text-center p-2 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-center mb-1">
                    <Users className="h-4 w-4 mr-1 text-gray-500" />
                  </div>
                  <p className="font-semibold text-gray-600">{event.total_requests}</p>
                  <p className="text-xs text-gray-600">Totale Richieste</p>
                </div>
                
                {event.max_participants && (
                  <div className="text-center p-2 bg-blue-50 rounded-lg">
                    <div className="flex items-center justify-center mb-1">
                      <Users className="h-4 w-4 mr-1 text-blue-500" />
                    </div>
                    <p className="font-semibold text-blue-600">{event.max_participants}</p>
                    <p className="text-xs text-blue-600">Posti Totali</p>
                  </div>
                )}
                
                <div className="text-center p-2 bg-purple-50 rounded-lg">
                  <Badge variant="outline" className="text-xs">
                    {event.event_status === 'cancelled' ? 'Annullato' : 'Concluso'}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default EventHistorySection;