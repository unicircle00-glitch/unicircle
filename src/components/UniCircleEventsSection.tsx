import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Euro, Users, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { useUniCircleEvents } from "@/hooks/useUniCircleEvents";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { toast } from "sonner";
import { useState, useEffect } from "react";

const getEventTypeColor = (eventType: string) => {
  switch(eventType) {
    case "aperitivo": return "bg-accent text-accent-foreground";
    case "studio": return "bg-primary text-primary-foreground"; 
    case "tour": return "bg-secondary text-secondary-foreground";
    case "festa": return "bg-destructive text-destructive-foreground";
    case "sport": return "bg-success text-success-foreground";
    default: return "bg-muted text-muted-foreground";
  }
};

const getEventTypeLabel = (eventType: string) => {
  switch(eventType) {
    case "aperitivo": return "Aperitivo";
    case "studio": return "Studio";
    case "tour": return "Tour";
    case "festa": return "Festa";
    case "sport": return "Sport";
    case "networking": return "Networking";
    case "cultura": return "Cultura";
    case "volontariato": return "Volontariato";
    default: return eventType.charAt(0).toUpperCase() + eventType.slice(1);
  }
};

const UniCircleEventsSection = () => {
  const { events, loading, error } = useUniCircleEvents();
  const { user } = useAuth();
  const [joiningEvents, setJoiningEvents] = useState<Set<string>>(new Set());
  const [userEventStatuses, setUserEventStatuses] = useState<Record<string, { is_participating: boolean; status: string }>>({});

  // Fetch user participation status for all events
  useEffect(() => {
    const fetchUserStatuses = async () => {
      if (!user || events.length === 0) return;

      const statusPromises = events.map(async (event) => {
        try {
          const { data, error } = await supabase.rpc('get_user_event_status', {
            event_id_param: event.id
          });
          
          if (error) throw error;
          
          return { eventId: event.id, status: data?.[0] || { is_participating: false, status: 'not_participating' } };
        } catch (error) {
          console.error(`Error fetching status for event ${event.id}:`, error);
          return { eventId: event.id, status: { is_participating: false, status: 'not_participating' } };
        }
      });

      const results = await Promise.all(statusPromises);
      const statusMap: Record<string, { is_participating: boolean; status: string }> = {};
      
      results.forEach(({ eventId, status }) => {
        statusMap[eventId] = status;
      });

      setUserEventStatuses(statusMap);
    };

    fetchUserStatuses();
  }, [user, events]);

  // Setup real-time subscription for user participation changes
  useEffect(() => {
    if (!user) return;

    const participationChannel = supabase
      .channel('user-event-participation')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'event_participants',
          filter: `user_id=eq.${user.id}`
        },
        async (payload) => {
          const eventId = payload.new.event_id;
          const status = payload.new.status;
          
          setUserEventStatuses(prev => ({
            ...prev,
            [eventId]: {
              is_participating: true,
              status: status
            }
          }));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'event_participants',
          filter: `user_id=eq.${user.id}`
        },
        async (payload) => {
          const eventId = payload.new.event_id;
          const status = payload.new.status;
          
          setUserEventStatuses(prev => ({
            ...prev,
            [eventId]: {
              is_participating: true,
              status: status
            }
          }));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'event_participants',
          filter: `user_id=eq.${user.id}`
        },
        async (payload) => {
          const eventId = payload.old.event_id;
          
          setUserEventStatuses(prev => ({
            ...prev,
            [eventId]: {
              is_participating: false,
              status: 'not_participating'
            }
          }));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(participationChannel);
    };
  }, [user]);

  const handleEventParticipation = async (event: any) => {
    if (!user) {
      toast.error("Devi essere autenticato per partecipare agli eventi");
      return;
    }

    if (!event) return;

    setJoiningEvents(prev => new Set(prev).add(event.id));

    try {
      const { data, error } = await supabase.rpc('toggle_event_participation', {
        event_id_param: event.id
      });

      if (error) throw error;

      const result = data as any; // Type assertion for RPC result
      
      if (result?.success) {
        toast.success(result.message);
        
        // Update local status
        setUserEventStatuses(prev => ({
          ...prev,
          [event.id]: {
            is_participating: result.is_participating || false,
            status: result.status || 'not_participating'
          }
        }));
      } else {
        toast.error(result?.message || "Errore nella partecipazione all'evento");
      }
    } catch (error: any) {
      console.error('Error toggling event participation:', error);
      toast.error(error.message || "Errore nella partecipazione all'evento");
    } finally {
      setJoiningEvents(prev => {
        const newSet = new Set(prev);
        newSet.delete(event.id);
        return newSet;
      });
    }
  };

  const getButtonText = (event: any) => {
    const userStatus = userEventStatuses[event.id];
    
    if (!user) {
      return event.is_paid ? 'Accedi per Prenotare' : 'Accedi per Partecipare';
    }

    if (!userStatus) {
      return event.is_paid ? 'Prenota Posto' : 'Partecipa Gratis';
    }

    switch (userStatus.status) {
      case 'confirmed':
      case 'confirmed_paid':
        return 'Annulla Partecipazione';
      case 'pending_confirm':
        return 'Annulla Richiesta';
      case 'waitlist':
        return 'Esci dalla Lista d\'Attesa';
      default:
        return event.is_paid ? 'Prenota Posto' : 'Partecipa Gratis';
    }
  };

  const getButtonVariant = (event: any) => {
    const userStatus = userEventStatuses[event.id];
    
    if (!user || !userStatus) {
      return "default";
    }

    switch (userStatus.status) {
      case 'confirmed':
      case 'confirmed_paid':
        return "destructive";
      case 'pending_confirm':
        return "secondary";
      case 'waitlist':
        return "outline";
      default:
        return "default";
    }
  };

  if (loading) {
    return (
      <section className="py-20 bg-muted/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="w-10 h-10 bg-muted rounded-lg animate-pulse flex-shrink-0"></div>
              <div className="h-8 bg-muted rounded w-64 animate-pulse"></div>
            </div>
            <div className="h-4 bg-muted rounded w-96 mx-auto animate-pulse"></div>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <Card className="h-96">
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
                </Card>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-20 bg-muted/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-destructive text-lg">{error}</p>
            <p className="text-muted-foreground mt-2">
              Non è possibile caricare gli eventi UniCircle al momento
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-20 bg-muted/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-4 mb-16">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-lg flex-shrink-0 bg-muted/30 flex items-center justify-center">
              <img 
                src="/lovable-uploads/aabaca77-234b-4bb3-8e6e-0d7ac98f2c12.png" 
                alt="UniCircle Logo" 
                className="w-10 h-10 rounded-lg"
                width="40"
                height="40"
                loading="lazy"
              />
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold whitespace-nowrap">
              Eventi UniCircle
            </h2>
          </div>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Partecipa agli eventi ufficiali di UniCircle. Networking, cultura e divertimento per la community universitaria.
          </p>
        </div>

        {events.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-muted-foreground mb-2">
              Nessun evento in programma
            </h3>
            <p className="text-muted-foreground">
              Gli eventi ufficiali UniCircle appariranno qui quando saranno programmati
            </p>
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
              {events.map((event) => (
                <Link key={event.id} to={`/evento/${event.id}`}>
                  <Card className="group hover:shadow-card transition-all duration-300 overflow-hidden cursor-pointer h-full">
                    {event.cover_image_url && (
                      <div className="relative h-48 overflow-hidden">
                        <img 
                          src={event.cover_image_url} 
                          alt={event.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          width="400"
                          height="192"
                          loading="lazy"
                        />
                        <div className="absolute top-3 left-3">
                          <Badge className={getEventTypeColor(event.event_type)}>
                            {getEventTypeLabel(event.event_type)}
                          </Badge>
                        </div>
                        <div className="absolute top-3 right-3">
                          {event.is_paid && event.ticket_price ? (
                            <Badge variant="outline" className="bg-white/90 text-foreground">
                              <Euro className="w-3 h-3 mr-1" />
                              {event.ticket_price}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-success/90 text-success-foreground">
                              Gratuito
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                    
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between mb-2">
                        <Badge variant="outline" className="text-xs">
                          🎟️ Evento Ufficiale
                        </Badge>
                        <Badge 
                          variant={event.event_status === 'confirmed' ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {event.event_status === 'confirmed' ? 'Confermato' : 'In attesa'}
                        </Badge>
                      </div>
                      <h3 className="font-semibold text-lg leading-tight group-hover:text-primary transition-colors">
                        {event.title}
                      </h3>
                    </CardHeader>
                    
                    <CardContent className="space-y-3">
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {event.description}
                      </p>
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center text-muted-foreground">
                          <Calendar className="w-4 h-4 mr-2" />
                          {format(new Date(event.start_date), 'dd MMM yyyy', { locale: it })}
                        </div>
                        <div className="flex items-center text-muted-foreground">
                          <Clock className="w-4 h-4 mr-2" />
                          {format(new Date(event.start_date), 'HH:mm', { locale: it })}
                          {event.end_date && (
                            <span> - {format(new Date(event.end_date), 'HH:mm', { locale: it })}</span>
                          )}
                        </div>
                        {event.location_name && (
                          <div className="flex items-center text-muted-foreground">
                            <MapPin className="w-4 h-4 mr-2" />
                            {event.location_name}
                          </div>
                        )}
                        {event.max_participants && (
                          <div className="flex items-center text-muted-foreground">
                            <Users className="w-4 h-4 mr-2" />
                            Max {event.max_participants} partecipanti
                          </div>
                        )}
                      </div>
                      
                      <div className="pt-2">
                        {!user ? (
                          <Link to="/auth">
                            <Button className="w-full bg-gradient-hero hover:shadow-elegant">
                              {getButtonText(event)}
                            </Button>
                          </Link>
                        ) : (
                          <Button 
                            className={getButtonVariant(event) === "default" ? "w-full bg-gradient-hero hover:shadow-elegant" : "w-full"}
                            variant={getButtonVariant(event)}
                            onClick={(e) => {
                              e.preventDefault();
                              handleEventParticipation(event);
                            }}
                            disabled={joiningEvents.has(event.id)}
                          >
                            {joiningEvents.has(event.id) ? 'Caricamento...' : getButtonText(event)}
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>

            <div className="text-center">
              <Button variant="outline" size="lg" asChild>
                <Link to="/eventi">
                  Vedi Tutti gli Eventi
                </Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default UniCircleEventsSection;