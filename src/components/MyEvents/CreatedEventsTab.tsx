import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { EventCard } from "./EventCard";
import { MyEvent } from "@/hooks/useMyEvents";
import { CalendarDays, Edit, Trash2, XCircle, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { usePaginatedCreatedEvents } from "@/hooks/usePaginatedCreatedEvents";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
interface CreatedEventsTabProps {}
export const CreatedEventsTab: React.FC<CreatedEventsTabProps> = () => {
  const {
    events,
    loading,
    hasMore,
    totalCount,
    loadMore,
    refetch
  } = usePaginatedCreatedEvents({
    pageSize: 10
  });
  const {
    sentinelRef
  } = useInfiniteScroll({
    hasMore,
    loading,
    onLoadMore: loadMore
  });
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState<string | null>(null);
  const handleDeleteEvent = async (eventId: string, eventTitle: string) => {
    setIsDeleting(eventId);
    try {
      const {
        error
      } = await supabase.from('events').delete().eq('id', eventId);
      if (error) throw error;
      toast.success(`✅ Evento "${eventTitle}" eliminato con successo`);
      refetch();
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
      const {
        error
      } = await supabase.from('events').update({
        event_status: 'cancelled',
        cancellation_reason: 'Annullato dall\'organizzatore',
        cancelled_at: new Date().toISOString()
      }).eq('id', eventId);
      if (error) throw error;
      toast.success(`✅ Evento "${eventTitle}" annullato con successo`);
      refetch();
    } catch (error) {
      console.error('Error cancelling event:', error);
      toast.error('⚠️ Errore nell\'annullamento dell\'evento');
    } finally {
      setIsCancelling(null);
    }
  };

  // Separate events by status for better organization
  const activeEvents = events.filter(event => event.computed_status !== 'archived' && event.computed_status !== 'cancelled');
  const archivedEvents = events.filter(event => event.computed_status === 'archived' || event.computed_status === 'cancelled');
  if (loading) {
    return <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => <Card key={i} className="animate-pulse">
            <div className="h-48 bg-muted rounded-t-lg"></div>
            <CardHeader>
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-3 bg-muted rounded w-1/2"></div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="h-3 bg-muted rounded"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </div>
            </CardContent>
          </Card>)}
      </div>;
  }
  if (events.length === 0) {
    return <Card>
        <CardContent className="text-center py-12">
          <CalendarDays className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">Non hai ancora creato eventi</h3>
          <p className="text-muted-foreground mb-4">
            Inizia creando il tuo primo evento e condividilo con la community
          </p>
          <Button asChild>
            <Link to="/crea-evento">
              <Plus className="w-4 h-4 mr-2" />
              Crea il tuo primo evento
            </Link>
          </Button>
        </CardContent>
      </Card>;
  }
  return <div className="space-y-8">
      {/* Active Events */}
      {activeEvents.length > 0 && <div>
            <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-semibold">Eventi Attivi</h3>
              <p className="text-sm text-muted-foreground">
                {activeEvents.length} di {totalCount} eventi totali
              </p>
            </div>
            <Button asChild variant="outline">
              <Link to="/crea-evento">
                <Plus className="w-4 h-4 mr-2" />
                Nuovo evento
              </Link>
            </Button>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeEvents.map(event => <EventCard key={event.id} event={event} showActions actions={<div className="flex gap-1">
                    <Button asChild variant="ghost" size="sm" onClick={(e: any) => e.stopPropagation()}>
                      <Link to={`/evento/${event.id}/modifica`}>
                        <Edit className="h-4 w-4" />
                      </Link>
                    </Button>
                    
                    {event.event_status !== 'cancelled' && <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-orange-600 hover:text-orange-700" onClick={(e: any) => e.stopPropagation()}>
                            <XCircle className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Annullare l'evento?</AlertDialogTitle>
                            <AlertDialogDescription>
                              L'evento "{event.title}" verrà annullato ma rimarrà visibile. Tutti i partecipanti riceveranno una notifica.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Indietro</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleCancelEvent(event.id, event.title)} disabled={isCancelling === event.id} className="bg-orange-600 text-white hover:bg-orange-700">
                              {isCancelling === event.id ? 'Annullamento...' : 'Annulla evento'}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>}
                    
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={(e: any) => e.stopPropagation()}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Eliminare definitivamente?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Questa azione eliminerà definitivamente l'evento "{event.title}" e tutti i dati associati. Questa azione non può essere annullata.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annulla</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteEvent(event.id, event.title)} disabled={isDeleting === event.id} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            {isDeleting === event.id ? 'Eliminazione...' : 'Elimina Evento'}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>} />)}
          </div>
          
          {/* Infinite scroll sentinel */}
          {hasMore && <div ref={sentinelRef} className="py-4 text-center">
              {loading && <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>}
            </div>}
        </div>}

      {/* Archived Events - Show only archived ones from current data */}
      {archivedEvents.length > 0 && <div>
          <div className="mb-6">
            
            
          </div>
          
          
        </div>}
    </div>;
};