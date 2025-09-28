import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EventCard } from "./EventCard";
import { MyEvent } from "@/hooks/useMyEvents";
import { Users, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePaginatedParticipatingEvents } from "@/hooks/usePaginatedParticipatingEvents";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";

interface ParticipatingEventsTabProps {}

export const ParticipatingEventsTab: React.FC<ParticipatingEventsTabProps> = () => {
  const { events, loading, hasMore, totalCount, loadMore, refetch } = usePaginatedParticipatingEvents({ pageSize: 10 });
  const { sentinelRef } = useInfiniteScroll({ 
    hasMore, 
    loading, 
    onLoadMore: loadMore 
  });
  const [leavingEvent, setLeavingEvent] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleLeaveEvent = async (eventId: string, eventTitle: string) => {
    setLeavingEvent(eventId);
    try {
      const { data, error } = await supabase.rpc('toggle_event_participation', {
        event_id_param: eventId
      });

      if (error) throw error;

      const result = data as { success: boolean; message: string };
      
      if (result.success) {
        toast.success(`Ti sei ritirato dall'evento "${eventTitle}"`);
        refetch();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error leaving event:', error);
      toast.error('Errore nel ritirarsi dall\'evento');
    } finally {
      setLeavingEvent(null);
    }
  };

  // Separate events by status
  const activeParticipations = events.filter(event => 
    event.computed_status !== 'archived' && 
    event.computed_status !== 'cancelled' &&
    event.computed_status !== 'rejected'
  );
  
  const archivedParticipations = events.filter(event => 
    event.computed_status === 'archived' || 
    event.computed_status === 'cancelled' ||
    event.computed_status === 'rejected'
  );

  if (loading) {
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <div className="h-48 bg-muted rounded-t-lg"></div>
            <div className="p-6 space-y-4">
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-3 bg-muted rounded w-1/2"></div>
              <div className="space-y-2">
                <div className="h-3 bg-muted rounded"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">Non partecipi ancora a nessun evento</h3>
          <p className="text-muted-foreground mb-4">
            Inizia esplorando gli eventi della community e iscriviti a quelli che ti interessano
          </p>
          <Button onClick={() => navigate('/eventi')}>
            Esplora Eventi
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      {/* Active Participations */}
      {activeParticipations.length > 0 && (
        <div>
          <div className="mb-6">
            <h3 className="text-xl font-semibold">Eventi a cui partecipo</h3>
            <p className="text-sm text-muted-foreground">
              {activeParticipations.length} di {totalCount} partecipazioni totali
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeParticipations.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                showActions
                actions={
                  <div className="flex gap-1">
                    {event.computed_status === 'confirmed' && (
                      <>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={(e: any) => {
                            e.stopPropagation();
                            // TODO: Open chat or navigate to event chat
                          }}
                        >
                          <MessageCircle className="h-4 w-4" />
                        </Button>
                        
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="text-orange-600 hover:text-orange-700"
                          onClick={(e: any) => {
                            e.stopPropagation();
                            if (confirm(`Sei sicuro di volerti ritirare dall'evento "${event.title}"?`)) {
                              handleLeaveEvent(event.id, event.title);
                            }
                          }}
                          disabled={leavingEvent === event.id}
                        >
                          {leavingEvent === event.id ? '...' : 'Ritirati'}
                        </Button>
                      </>
                    )}
                    
                    {(event.computed_status === 'pending_confirm' || event.computed_status === 'waitlist') && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                        onClick={(e: any) => {
                          e.stopPropagation();
                          if (confirm(`Annullare la richiesta per "${event.title}"?`)) {
                            handleLeaveEvent(event.id, event.title);
                          }
                        }}
                        disabled={leavingEvent === event.id}
                      >
                        {leavingEvent === event.id ? '...' : 'Annulla'}
                      </Button>
                    )}
                  </div>
                }
              />
            ))}
          </div>
          
          {/* Infinite scroll sentinel */}
          {hasMore && (
            <div ref={sentinelRef} className="py-4 text-center">
              {loading && <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>}
            </div>
          )}
        </div>
      )}

      {/* Archived Participations */}
      {archivedParticipations.length > 0 && (
        <div>
          <div className="mb-6">
            <h3 className="text-xl font-semibold">Storico Partecipazioni</h3>
            <p className="text-sm text-muted-foreground">
              {archivedParticipations.length} partecipazion{archivedParticipations.length !== 1 ? 'i' : 'e'} passata{archivedParticipations.length !== 1 ? 'e' : ''}
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {archivedParticipations.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                className="opacity-75"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};