import React, { useMemo } from 'react';
import { EventCard } from './EventCard';
import { MyEvent } from '@/hooks/useMyEvents';
import { useNavigate } from 'react-router-dom';
import { History, Calendar } from 'lucide-react';

interface ArchivedEventsTabProps {
  createdEvents: MyEvent[];
  participatingEvents: MyEvent[];
  hostingRequests: MyEvent[];
  loading: boolean;
  onRefetch?: () => void;
}

export const ArchivedEventsTab: React.FC<ArchivedEventsTabProps> = ({
  createdEvents,
  participatingEvents,
  hostingRequests,
  loading,
  onRefetch
}) => {
  const navigate = useNavigate();

  // Filter archived events from all categories
  const archivedEvents = useMemo(() => {
    const allEvents = [
      ...createdEvents.map(e => ({ ...e, source: 'created' as const })),
      ...participatingEvents.map(e => ({ ...e, source: 'participating' as const })),
      ...hostingRequests.map(e => ({ ...e, source: 'hosting' as const }))
    ];

    // Filter only archived events and sort by end date (most recent first)
    return allEvents
      .filter(event => event.computed_status === 'archived')
      .sort((a, b) => new Date(b.end_date || b.start_date).getTime() - new Date(a.end_date || a.start_date).getTime());
  }, [createdEvents, participatingEvents, hostingRequests]);

  const handleEventClick = (eventId: string) => {
    navigate(`/evento/${eventId}`);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (archivedEvents.length === 0) {
    return (
      <div className="text-center py-12 space-y-4">
        <div className="flex justify-center">
          <div className="bg-muted/30 rounded-full p-6">
            <History className="w-12 h-12 text-muted-foreground" />
          </div>
        </div>
        <h3 className="text-xl font-semibold text-muted-foreground">
          Nessun evento concluso
        </h3>
        <p className="text-muted-foreground max-w-md mx-auto">
          I tuoi eventi conclusi appariranno qui automaticamente non appena terminano.
          Inizia creando o partecipando ad eventi!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with count */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {archivedEvents.length} eventi conclusi
          </span>
        </div>
        <div className="text-xs text-muted-foreground">
          Aggiornato automaticamente in tempo reale
        </div>
      </div>

      {/* Events grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {archivedEvents.map((event) => (
          <div key={`${event.source}-${event.id}`} className="relative">
            <EventCard
              event={event}
              onClick={() => handleEventClick(event.id)}
              showActions={false}
              className="h-full"
            />
            
            {/* Source indicator */}
            <div className="absolute top-2 left-2">
              <div className="bg-background/80 backdrop-blur-sm rounded-md px-2 py-1 text-xs text-muted-foreground border">
                {event.source === 'created' && '📝 Creato'}
                {event.source === 'participating' && '👥 Partecipato'}  
                {event.source === 'hosting' && '🏢 Hosting'}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Auto-update notice */}
      <div className="bg-muted/30 rounded-lg p-4 border border-dashed border-muted-foreground/30">
        <div className="flex items-start gap-3">
          <Calendar className="w-5 h-5 text-primary mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-medium text-sm">
              ⚡ Aggiornamento automatico attivo
            </h4>
            <p className="text-xs text-muted-foreground">
              Gli eventi vengono spostati qui automaticamente non appena si concludono, 
              senza bisogno di aggiornare la pagina. La sincronizzazione avviene in tempo reale.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};