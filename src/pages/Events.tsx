import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, MapPin, Users, Euro, Map, List, Filter, Plus, Edit, Trash2, MessageCircle, Clock, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import HighPerformanceEventMap from '@/components/HighPerformanceEventMap';
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useConversations } from "@/hooks/useConversations";
import { useUniCircleEvents } from "@/hooks/useUniCircleEvents";
import { usePaginatedEvents } from "@/hooks/usePaginatedEvents";
import { useAllEvents } from "@/hooks/useAllEvents";
import { useInfiniteScroll, usePagination } from "@/hooks/useInfiniteScroll";
import { useRealtimeFilterValues } from "@/hooks/useRealtimeFilterValues";
import { useRealtimeEventNotifications } from "@/hooks/useRealtimeEventNotifications";
import ErrorBoundary from "@/components/ErrorBoundary";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import Navigation from "@/components/ui/navigation";
import BackButton from "@/components/BackButton";
import InteractiveButton from "@/components/InteractiveButton";
import { useCitiesAutocomplete, type City } from "@/hooks/useCitiesAutocomplete";
import { CityAutocomplete } from "@/components/CityAutocomplete";
import { useAuthRedirectHandler } from "@/hooks/useAuthGuard";
const eventTypeLabels = {
  'gruppo_studio': 'Gruppo Studio',
  'aperitivo': 'Aperitivo',
  'party': 'Party',
  'tour_visita': 'Tour / Visita culturale',
  'passeggiata': 'Passeggiata',
  'sport_allenamento': 'Sport / Allenamento',
  'workshop_laboratorio': 'Workshop / Laboratorio',
  'conferenza_talk': 'Conferenza / Talk',
  'proiezione_film': 'Proiezione Film / Cineforum',
  'gioco_tavolo': 'Gioco da Tavolo / Gaming Night',
  'musica_concerto': 'Musica / Concerto',
  'networking': 'Networking',
  'volontariato': 'Volontariato / Raccolta Fondi',
  'cena_cantata': 'Cena Cantata',
  'discoteca': 'Discoteca',
  'dj_set': 'DJ Set',
  'altro': 'Altro'
};
const getTypeColor = (type: string) => {
  switch (type) {
    case "aperitivo":
      return "bg-accent text-accent-foreground";
    case "gruppo_studio":
      return "bg-primary text-primary-foreground";
    case "tour_visita":
      return "bg-secondary text-secondary-foreground";
    case "party":
      return "bg-success text-success-foreground";
    case "passeggiata":
      return "bg-destructive text-destructive-foreground";
    case "sport_allenamento":
      return "bg-accent text-accent-foreground";
    case "workshop_laboratorio":
      return "bg-primary text-primary-foreground";
    case "conferenza_talk":
      return "bg-secondary text-secondary-foreground";
    case "proiezione_film":
      return "bg-success text-success-foreground";
    case "gioco_tavolo":
      return "bg-destructive text-destructive-foreground";
    case "musica_concerto":
      return "bg-accent text-accent-foreground";
    case "networking":
      return "bg-primary text-primary-foreground";
    case "volontariato":
      return "bg-secondary text-secondary-foreground";
    case "cena_cantata":
      return "bg-accent text-accent-foreground";
    case "discoteca":
      return "bg-success text-success-foreground";
    case "dj_set":
      return "bg-accent text-accent-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
};
const getStatusBadge = (status?: string, approvalStatus?: string) => {
  if (status === 'cancelled') {
    return <Badge variant="destructive" className="absolute top-3 right-3">
        ⚠️ Annullato
      </Badge>;
  }
  if (approvalStatus === 'pending_approval') {
    return <Badge variant="outline" className="absolute top-3 right-3 bg-yellow-100 text-yellow-800 border-yellow-300">
        ⏳ In attesa di approvazione
      </Badge>;
  }
  if (approvalStatus === 'rejected') {
    return <Badge variant="destructive" className="absolute top-3 right-3">
        ❌ Rifiutato
      </Badge>;
  }
  return null;
};
const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};
const formatTime = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit'
  });
};
const Events = () => {
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('all');
  const [dateFromFilter, setDateFromFilter] = useState<string>('');
  const [dateToFilter, setDateToFilter] = useState<string>('');
  const [cityFilter, setCityFilter] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [paidFilter, setPaidFilter] = useState<string>('all');
  const [minParticipantsFilter, setMinParticipantsFilter] = useState<string>('');
  const [maxParticipantsFilter, setMaxParticipantsFilter] = useState<string>('');
  const [joiningEvents, setJoiningEvents] = useState<Set<string>>(new Set());
  const [highlightedEventId, setHighlightedEventId] = useState<string>('');
  const [userEventStatuses, setUserEventStatuses] = useState<Record<string, {
    is_participating: boolean;
    status: string;
  }>>({});
  const [paginationMode, setPaginationMode] = useState<'infinite' | 'buttons'>('infinite');
  const {
    user
  } = useAuth();
  const {
    getOrCreateConversation
  } = useConversations();
  const {
    events: unicircleEvents,
    loading: unicircleLoading
  } = useUniCircleEvents();
  const {
    loading: filterLoading
  } = useRealtimeFilterValues();
  const {
    cities: allCities,
    getCityById
  } = useCitiesAutocomplete();
  const navigate = useNavigate();
  const { redirectToEvent } = useAuthRedirectHandler();

  // Enable all realtime notifications for events page
  useRealtimeEventNotifications({
    enableNewEventNotifications: true,
    enableEventUpdateNotifications: true,
    enableParticipantNotifications: true
  });

  // Prepare filters for pagination
  const paginationFilters = {
    ...(eventTypeFilter !== 'all' && {
      event_type: eventTypeFilter
    }),
    ...(selectedCity && {
      location_city: selectedCity.name
    }),
    ...(paidFilter === 'paid' && {
      is_paid: true
    }),
    ...(paidFilter === 'free' && {
      is_paid: false
    }),
    ...(dateFromFilter && {
      date_from: dateFromFilter
    }),
    ...(dateToFilter && {
      date_to: dateToFilter
    }),
    ...(minParticipantsFilter && {
      min_participants: parseInt(minParticipantsFilter)
    }),
    ...(maxParticipantsFilter && {
      max_participants: parseInt(maxParticipantsFilter)
    })
  };

  // Get paginated events with real-time updates (for list view)
  const {
    events: paginatedEvents,
    loading: eventsLoading,
    initialLoading,
    hasMore,
    totalCount,
    currentPage,
    totalPages,
    loadMore,
    refresh
  } = usePaginatedEvents({
    pageSize: 20,
    filters: paginationFilters
  });

  // Get ALL events for map view (not paginated)
  const {
    events: allMapEvents,
    loading: mapEventsLoading
  } = useAllEvents({
    filters: paginationFilters
  });

  // Separate pagination for map view list
  const {
    events: mapListEvents,
    loading: mapListLoading,
    hasMore: mapListHasMore,
    totalCount: mapListTotalCount,
    currentPage: mapListCurrentPage,
    totalPages: mapListTotalPages,
    loadMore: mapListLoadMore
  } = usePaginatedEvents({
    pageSize: 10,
    // Smaller page size for map list
    filters: paginationFilters,
    autoLoad: viewMode === 'map' // Only load when in map mode
  });

  // Infinite scroll setup
  const {
    sentinelRef
  } = useInfiniteScroll({
    hasMore,
    loading: eventsLoading,
    onLoadMore: loadMore,
    threshold: 300
  });

  // Pagination controls
  const pagination = usePagination(totalPages, currentPage, page => {
    // For button pagination, we need to implement page jumping
    console.log(`Jumping to page ${page} not implemented for infinite scroll mode`);
  });
  const filteredEvents = paginatedEvents;
  const loading = initialLoading || filterLoading;

  // Fetch user participation status for all events
  useEffect(() => {
    const fetchUserStatuses = async () => {
      if (!user || filteredEvents.length === 0) return;
      const statusPromises = filteredEvents.map(async event => {
        try {
          const {
            data,
            error
          } = await supabase.rpc('get_user_event_status', {
            event_id_param: event.id
          });
          if (error) throw error;
          return {
            eventId: event.id,
            status: data?.[0] || {
              is_participating: false,
              status: 'not_participating'
            }
          };
        } catch (error) {
          console.error(`Error fetching status for event ${event.id}:`, error);
          return {
            eventId: event.id,
            status: {
              is_participating: false,
              status: 'not_participating'
            }
          };
        }
      });
      const results = await Promise.all(statusPromises);
      const statusMap: Record<string, {
        is_participating: boolean;
        status: string;
      }> = {};
      results.forEach(({
        eventId,
        status
      }) => {
        statusMap[eventId] = status;
      });
      setUserEventStatuses(statusMap);
    };
    fetchUserStatuses();
  }, [user, filteredEvents]);

  // Setup real-time subscription for user participation changes
  useEffect(() => {
    if (!user) return;
    const participationChannel = supabase.channel('events-user-participation').on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'event_participants',
      filter: `user_id=eq.${user.id}`
    }, async payload => {
      const eventId = payload.new.event_id;
      const status = payload.new.status;
      setUserEventStatuses(prev => ({
        ...prev,
        [eventId]: {
          is_participating: true,
          status: status
        }
      }));
    }).on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'event_participants',
      filter: `user_id=eq.${user.id}`
    }, async payload => {
      const eventId = payload.new.event_id;
      const status = payload.new.status;
      setUserEventStatuses(prev => ({
        ...prev,
        [eventId]: {
          is_participating: true,
          status: status
        }
      }));
    }).on('postgres_changes', {
      event: 'DELETE',
      schema: 'public',
      table: 'event_participants',
      filter: `user_id=eq.${user.id}`
    }, async payload => {
      const eventId = payload.old.event_id;
      setUserEventStatuses(prev => ({
        ...prev,
        [eventId]: {
          is_participating: false,
          status: 'not_participating'
        }
      }));
    }).subscribe();
    return () => {
      supabase.removeChannel(participationChannel);
    };
  }, [user]);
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
  const handleJoinEvent = async (eventId: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setJoiningEvents(prev => new Set(prev).add(eventId));
    try {
      const {
        data,
        error
      } = await supabase.rpc('toggle_event_participation', {
        event_id_param: eventId
      });
      if (error) throw error;
      const result = data as {
        success: boolean;
        message: string;
        is_participating?: boolean;
        status?: string;
      };
      if (result.success) {
        toast.success(result.message);
        // Events will automatically update via realtime
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error joining event:', error);
      toast.error('Errore durante l\'iscrizione all\'evento');
    } finally {
      setJoiningEvents(prev => {
        const newSet = new Set(prev);
        newSet.delete(eventId);
        return newSet;
      });
    }
  };
  const handleDeleteEvent = async (eventId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    if (!confirm('Sei sicuro di voler eliminare questo evento?')) return;
    try {
      const {
        error
      } = await supabase.from('events').delete().eq('id', eventId);
      if (error) throw error;
      toast.success('Evento eliminato con successo');
      // Events will automatically update via realtime
    } catch (error) {
      console.error('Error deleting event:', error);
      toast.error('Errore durante l\'eliminazione dell\'evento');
    }
  };
  const handleContactOrganizer = async (organizerId: string) => {
    if (!organizerId) return;
    try {
      const conversationId = await getOrCreateConversation(organizerId);
      if (conversationId) {
        navigate(`/chat/${conversationId}`);
      } else {
        toast.error('Impossibile avviare la conversazione');
      }
    } catch (error) {
      toast.error('Errore nell\'avviare la conversazione');
    }
  };
  const handleEventCardClick = (eventId: string, e?: React.MouseEvent) => {
    if (e) {
      // Only handle if clicking on the card itself, not buttons
      const target = e.target as HTMLElement;
      if (target.closest('button') || target.closest('[role="button"]')) {
        return; // Let the button handle its own click
      }
    }
    
    if (!user) {
      redirectToEvent(eventId);
      return;
    }
    
    navigate(`/evento/${eventId}`);
  };

  const handleEventClick = (eventId: string) => {
    setHighlightedEventId(eventId);
    // Find the event card and scroll to it
    const eventCard = document.querySelector(`[data-event-id="${eventId}"]`);
    if (eventCard) {
      eventCard.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
      // Add highlight effect
      eventCard.classList.add('ring-2', 'ring-primary', 'ring-offset-2');
      setTimeout(() => {
        eventCard.classList.remove('ring-2', 'ring-primary', 'ring-offset-2');
      }, 2000);
    }
  };
  const handleCardHover = (eventId: string, isHovering: boolean) => {
    if (isHovering) {
      setHighlightedEventId(eventId);
    } else {
      setHighlightedEventId('');
    }
  };
  if (loading) {
    return <div className="min-h-screen bg-background">
        <Navigation />
        <div className="pt-24 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <div className="flex items-center justify-center space-x-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                <p className="text-lg">Caricamento eventi in tempo reale...</p>
              </div>
            </div>
          </div>
        </div>
      </div>;
  }
  return <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="pt-24 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="mb-6">
            <BackButton showText />
          </div>
          
          {/* Header */}
          <div className="text-center space-y-4 mb-12">
            <h1 className="text-4xl sm:text-5xl font-bold">
              Eventi della Community
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Scopri e partecipa agli eventi organizzati dai membri della community. Aperitivi, gruppi di studio, tour, workshop e molto altro.
            </p>
          </div>

          {/* Eventi Ufficiali UniCircle Section */}
          {!unicircleLoading && unicircleEvents.length > 0 && <div className="mb-16">
              <div className="text-center space-y-4 mb-8">
                <div className="flex items-center justify-center gap-3">
                  <img src="/lovable-uploads/aabaca77-234b-4bb3-8e6e-0d7ac98f2c12.png" alt="UniCircle Logo" className="w-8 h-8 rounded-lg" />
                  <h2 className="text-3xl font-bold">
                    Eventi Ufficiali UniCircle
                  </h2>
                </div>
                <p className="text-lg text-muted-foreground">
                  Eventi speciali organizzati dal team UniCircle per la community universitaria
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                {unicircleEvents.map(event => 
                  <Card 
                    key={event.id} 
                    className="group hover:shadow-card transition-all duration-300 overflow-hidden cursor-pointer h-full border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-secondary/5"
                    onClick={(e) => handleEventCardClick(event.id, e)}
                  >
                    <div className="relative">
                      {event.cover_image_url ? <img src={event.cover_image_url} alt={event.title} className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300" /> : <div className="w-full h-48 bg-gradient-hero flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                          <Calendar className="w-16 h-16 text-white" />
                        </div>}
                      <div className="absolute top-3 left-3">
                        <Badge className="bg-primary text-primary-foreground border-0">
                          🎟️ Ufficiale
                        </Badge>
                      </div>
                      <div className="absolute top-3 right-3">
                        {event.is_paid && event.ticket_price ? <Badge variant="outline" className="bg-white/90 text-foreground">
                            <Euro className="w-3 h-3 mr-1" />
                            {event.ticket_price}
                          </Badge> : <Badge variant="outline" className="bg-success/90 text-success-foreground">
                            Gratuito
                          </Badge>}
                      </div>
                      {!user && (
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Badge className="bg-primary text-primary-foreground">
                            Clicca per accedere
                          </Badge>
                        </div>
                      )}
                    </div>
                      
                      <CardHeader className="pb-3">
                        <h3 className="font-semibold text-lg leading-tight group-hover:text-primary transition-colors">
                          {event.title}
                        </h3>
                        <div className="flex items-center space-x-2">
                          <img src="/lovable-uploads/aabaca77-234b-4bb3-8e6e-0d7ac98f2c12.png" alt="UniCircle" className="w-6 h-6 rounded-full" />
                          <p className="text-sm text-muted-foreground font-medium">
                            UniCircle Team
                          </p>
                        </div>
                      </CardHeader>
                      
                      <CardContent className="space-y-3">
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center text-muted-foreground">
                            <Calendar className="w-4 h-4 mr-2" />
                            {formatDate(event.start_date)} alle {formatTime(event.start_date)}
                          </div>
                          <div className="flex items-center text-muted-foreground">
                            <MapPin className="w-4 h-4 mr-2" />
                            {event.location_name}
                          </div>
                          <div className="flex items-center text-muted-foreground">
                            <Users className="w-4 h-4 mr-2" />
                            {event.max_participants ? `Massimo ${event.max_participants} partecipanti` : 'Partecipanti illimitati'}
                          </div>
                        </div>
                       </CardContent>
                     </Card>
                   )}
                 </div>
               </div>}

          {/* Filtri Avanzati */}
          <Card className="mb-8">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Filter className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Filtri Eventi</h3>
                  {filterLoading && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
                </div>
                <Button variant="outline" size="sm" onClick={() => {
                setEventTypeFilter('all');
                setSelectedCity(null);
                setPaidFilter('all');
                setDateFromFilter('');
                setDateToFilter('');
                setMinParticipantsFilter('');
                setMaxParticipantsFilter('');
              }}>
                  Cancella Filtri
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Filtri Principali */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Tipo Evento */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Tipo Evento</Label>
                  <Select value={eventTypeFilter} onValueChange={setEventTypeFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Tutti i tipi" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutti i tipi</SelectItem>
                      {Object.entries(eventTypeLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                {/* Città */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Città</Label>
                  <CityAutocomplete value={selectedCity?.id} onCitySelect={setSelectedCity} placeholder="Tutte le città" className="w-full" />
                </div>

                {/* Prezzo */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Prezzo</Label>
                  <Select value={paidFilter} onValueChange={setPaidFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Tutti" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tutti</SelectItem>
                      <SelectItem value="free">🆓 Gratuiti</SelectItem>
                      <SelectItem value="paid">💳 A pagamento</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Modalità Visualizzazione */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Visualizzazione</Label>
                  <div className="flex rounded-md border">
                    <button className={`flex-1 px-3 py-2 text-sm rounded-l-md transition-colors flex items-center justify-center gap-1 ${viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'}`} onClick={() => setViewMode('list')}>
                      <List className="w-4 h-4" />
                      Lista
                    </button>
                    <button className={`flex-1 px-3 py-2 text-sm rounded-r-md transition-colors flex items-center justify-center gap-1 ${viewMode === 'map' ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'}`} onClick={() => {
                    console.log('🗺️ Switching to map view');
                    setViewMode('map');
                  }}>
                      <Map className="w-4 h-4" />
                      Mappa
                    </button>
                  </div>
                </div>
              </div>

              {/* Filtri Secondari */}
              <div className="border-t pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Data Inizio */}
                  <div className="space-y-2">
                    <Label htmlFor="dateFrom" className="text-sm font-medium">Data Da</Label>
                    <Input id="dateFrom" type="date" value={dateFromFilter} onChange={e => setDateFromFilter(e.target.value)} min={new Date().toISOString().split('T')[0]} />
                  </div>

                  {/* Data Fine */}
                  <div className="space-y-2">
                    <Label htmlFor="dateTo" className="text-sm font-medium">Data A</Label>
                    <Input id="dateTo" type="date" value={dateToFilter} onChange={e => setDateToFilter(e.target.value)} min={dateFromFilter || new Date().toISOString().split('T')[0]} />
                  </div>

                  {/* Partecipanti Min */}
                  <div className="space-y-2">
                    <Label htmlFor="minParticipants" className="text-sm font-medium">Min Partecipanti</Label>
                    <Input id="minParticipants" type="number" value={minParticipantsFilter} onChange={e => setMinParticipantsFilter(e.target.value)} placeholder="Es. 5" min="1" max="1000" />
                  </div>

                  {/* Partecipanti Max */}
                  <div className="space-y-2">
                    <Label htmlFor="maxParticipants" className="text-sm font-medium">Max Partecipanti</Label>
                    <Input id="maxParticipants" type="number" value={maxParticipantsFilter} onChange={e => setMaxParticipantsFilter(e.target.value)} placeholder="Es. 50" min={minParticipantsFilter || "1"} max="1000" />
                  </div>
                </div>
              </div>

              {/* Contatori Filtri Attivi */}
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <div className="flex items-center gap-4">
                  <span>
                    {viewMode === 'list' ? filteredEvents.length : allMapEvents.length} eventi {viewMode === 'list' ? 'caricati' : 'sulla mappa'}
                  </span>
                  {(eventTypeFilter !== 'all' || selectedCity || paidFilter !== 'all' || dateFromFilter || dateToFilter || minParticipantsFilter || maxParticipantsFilter) && <div className="flex items-center gap-2">
                      <span>Filtri attivi:</span>
                      <div className="flex gap-1">
                        {eventTypeFilter !== 'all' && <Badge variant="secondary" className="text-xs">
                            {eventTypeLabels[eventTypeFilter as keyof typeof eventTypeLabels]}
                          </Badge>}
                        {selectedCity && <Badge variant="secondary" className="text-xs">
                            📍 {selectedCity.name}
                          </Badge>}
                        {paidFilter !== 'all' && <Badge variant="secondary" className="text-xs">
                            {paidFilter === 'free' ? '🆓 Gratuiti' : '💳 A pagamento'}
                          </Badge>}
                        {(dateFromFilter || dateToFilter) && <Badge variant="secondary" className="text-xs">
                            📅 Data
                          </Badge>}
                        {(minParticipantsFilter || maxParticipantsFilter) && <Badge variant="secondary" className="text-xs">
                            👥 Partecipanti
                          </Badge>}
                      </div>
                    </div>}
                </div>
                <div className="text-xs">
                  ⚡ Aggiornamento in tempo reale
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Create Event Button */}
          {user && <div className="mb-8 text-center">
              <Link to="/crea-evento">
                <Button className="bg-gradient-hero hover:shadow-elegant">
                  <Plus className="w-4 h-4 mr-2" />
                  Crea Nuovo Evento
                </Button>
              </Link>
            </div>}

          {/* Events List/Map View */}
          {viewMode === 'list' ? <div className="space-y-8">
              {filteredEvents.length === 0 ? <div className="text-center py-12">
                  <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Nessun evento trovato</h3>
                  <p className="text-muted-foreground mb-4">
                    Non ci sono eventi che corrispondono ai tuoi filtri.
                  </p>
                  {user && <Link to="/crea-evento">
                      <Button className="bg-gradient-hero hover:shadow-elegant">
                        <Plus className="w-4 h-4 mr-2" />
                        Crea il primo evento
                      </Button>
                    </Link>}
                </div> : <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredEvents.map(event => <div key={event.id} data-event-id={event.id} className="transition-all duration-200" onMouseEnter={() => handleCardHover(event.id, true)} onMouseLeave={() => handleCardHover(event.id, false)}>
                        <Card 
                          className="group hover:shadow-card transition-all duration-300 overflow-hidden cursor-pointer h-full"
                          onClick={(e) => handleEventCardClick(event.id, e)}
                        >
                          <div className="relative">
                            {event.cover_image_url ? <img src={event.cover_image_url} alt={event.title} className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300" /> : <div className="w-full h-48 bg-gradient-subtle flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                                <Calendar className="w-16 h-16 text-muted-foreground" />
                              </div>}
                            <div className="absolute top-3 left-3">
                              <Badge className={getTypeColor(event.event_type)}>
                                {eventTypeLabels[event.event_type as keyof typeof eventTypeLabels] || event.event_type}
                              </Badge>
                            </div>
                            <div className="absolute top-3 right-3">
                              {event.is_paid && event.ticket_price ? <Badge variant="outline" className="bg-white/90 text-foreground">
                                  <Euro className="w-3 h-3 mr-1" />
                                  {event.ticket_price}
                                </Badge> : <Badge variant="outline" className="bg-success/90 text-success-foreground">
                                  Gratuito
                                </Badge>}
                            </div>
                            {getStatusBadge(event.event_status, event.approval_status)}
                            {!user && (
                              <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Badge className="bg-primary text-primary-foreground">
                                  Clicca per accedere
                                </Badge>
                              </div>
                            )}
                          </div>
                          
                          <CardHeader className="pb-3">
                            <h3 className="font-semibold text-lg leading-tight group-hover:text-primary transition-colors">
                              {event.title}
                            </h3>
                            <div className="flex items-center space-x-2">
                              {event.organizer_avatar_url && <img src={event.organizer_avatar_url} alt={event.organizer_display_name} className="w-6 h-6 rounded-full" />}
                              <p className="text-sm text-muted-foreground">
                                Organizzato da {event.organizer_display_name}
                              </p>
                            </div>
                          </CardHeader>
                          
                          <CardContent className="space-y-3">
                            <div className="space-y-2 text-sm">
                              <div className="flex items-center text-muted-foreground">
                                <Calendar className="w-4 h-4 mr-2" />
                                {formatDate(event.start_date)} alle {formatTime(event.start_date)}
                              </div>
                              <div className="flex items-center text-muted-foreground">
                                <MapPin className="w-4 h-4 mr-2" />
                                {event.location_name} - {event.location_city}
                              </div>
                              <div className="flex items-center text-muted-foreground">
                                <Users className="w-4 h-4 mr-2" />
                                {event.participant_count || 0}{event.max_participants ? `/${event.max_participants}` : ''} partecipanti
                              </div>
                            </div>
                            
                            <div className="pt-3">
                              <InteractiveButton onClick={() => handleJoinEvent(event.id)} className={getButtonVariant(event) === "default" ? "w-full bg-gradient-hero hover:shadow-elegant" : "w-full"} variant={getButtonVariant(event)} loginPrompt={getButtonText(event)} disabled={joiningEvents.has(event.id)}>
                                {joiningEvents.has(event.id) ? <div className="flex items-center space-x-2">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Elaborazione...</span>
                                  </div> : getButtonText(event)}
                              </InteractiveButton>
                            </div>
                          </CardContent>
                        </Card>
                      </div>)}
                </div>}
                
                {/* Infinite Scroll Sentinel */}
                {paginationMode === 'infinite' && hasMore && <div ref={sentinelRef} className="flex justify-center py-8">
                    {eventsLoading ? <div className="flex items-center space-x-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-muted-foreground">Caricamento eventi...</span>
                      </div> : <div className="text-muted-foreground text-sm">
                        Scorri per caricare altri eventi
                      </div>}
                  </div>}
                
                {/* Load More Button (fallback) */}
                {paginationMode === 'infinite' && hasMore && !eventsLoading && <div className="text-center py-4">
                    <Button onClick={loadMore} variant="outline" className="min-w-32">
                      Carica Altri Eventi
                    </Button>
                  </div>}
                
                {/* Pagination Controls */}
                {paginationMode === 'buttons' && totalPages > 1 && <div className="flex items-center justify-between py-8">
                    <div className="flex items-center space-x-2">
                      <Button onClick={pagination.goToPreviousPage} disabled={!pagination.hasPreviousPage} variant="outline" size="sm">
                        <ChevronLeft className="w-4 h-4" />
                        Precedente
                      </Button>
                      <span className="text-sm text-muted-foreground">
                        Pagina {currentPage} di {totalPages}
                      </span>
                      <Button onClick={pagination.goToNextPage} disabled={!pagination.hasNextPage} variant="outline" size="sm">
                        Successiva
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {totalCount} eventi totali
                    </div>
                  </div>}
                
                {/* End of results message */}
                {!hasMore && filteredEvents.length > 0 && <div className="text-center py-8">
                    
                  </div>}
            </div> : (/* Map View */
        <div className="space-y-4">
              <div className="h-[600px] rounded-lg overflow-hidden">
                {/* Error boundary for map */}
                <ErrorBoundary fallback={<div className="h-full flex items-center justify-center bg-muted rounded-lg">
                      <div className="text-center">
                        <MapPin className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                        <h3 className="text-lg font-semibold mb-2">Mappa non disponibile</h3>
                        <p className="text-muted-foreground">Si è verificato un errore nel caricamento della mappa.</p>
                      </div>
                    </div>}>
                  <HighPerformanceEventMap height="600px" className="w-full" filters={paginationFilters} onEventClick={handleEventClick} />
                </ErrorBoundary>
              </div>
                
              {/* Map Events List - Paginated */}
              {mapEventsLoading ? <div className="text-center py-8">
                  <div className="flex items-center justify-center space-x-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Caricamento eventi per la mappa...</span>
                  </div>
                </div> : allMapEvents.length > 0 ? <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">
                      Eventi sulla mappa ({allMapEvents.length} totali)
                    </h3>
                    <div className="text-sm text-muted-foreground">
                      Tutti gli eventi sono visibili sulla mappa
                    </div>
                  </div>
                  
                  {/* Paginated List */}
                  {mapListLoading && mapListCurrentPage === 1 ? <div className="text-center py-4">
                      <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                    </div> : <div className="max-h-96 overflow-y-auto space-y-2">
                      {mapListEvents.map(event => <div key={event.id} data-event-id={event.id} className="transition-all duration-200 hover:shadow-md" onMouseEnter={() => handleCardHover(event.id, true)} onMouseLeave={() => handleCardHover(event.id, false)}>
                          <Card 
                            className="group hover:shadow-card transition-all duration-300 cursor-pointer"
                            onClick={(e) => handleEventCardClick(event.id, e)}
                          >
                              <CardContent className="p-4">
                                <div className="flex items-start gap-4">
                                  {/* Event image or placeholder */}
                                  <div className="flex-shrink-0">
                                    {event.cover_image_url ? <img src={event.cover_image_url} alt={event.title} className="w-16 h-16 object-cover rounded-lg" /> : <div className="w-16 h-16 bg-gradient-subtle rounded-lg flex items-center justify-center">
                                        <Calendar className="w-8 h-8 text-muted-foreground" />
                                      </div>}
                                  </div>
                                  
                                  {/* Event details */}
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2">
                                      <h4 className="font-semibold text-lg leading-tight group-hover:text-primary transition-colors truncate">
                                        {event.title}
                                      </h4>
                                      <div className="flex-shrink-0">
                                        <Badge className={getTypeColor(event.event_type)}>
                                          {eventTypeLabels[event.event_type as keyof typeof eventTypeLabels] || event.event_type}
                                        </Badge>
                                      </div>
                                    </div>
                                    
                                    <div className="flex items-center text-sm text-muted-foreground mt-1">
                                      <Calendar className="w-3 h-3 mr-1" />
                                      {formatDate(event.start_date)} alle {formatTime(event.start_date)}
                                    </div>
                                    
                                    <div className="flex items-center text-sm text-muted-foreground mt-1">
                                      <MapPin className="w-3 h-3 mr-1" />
                                      {event.location_name} - {event.location_city}
                                    </div>
                                    
                                    <div className="flex items-center justify-between mt-2">
                                      <div className="flex items-center text-sm text-muted-foreground">
                                        <Users className="w-3 h-3 mr-1" />
                                        {event.participant_count || 0}{event.max_participants ? `/${event.max_participants}` : ''} partecipanti
                                      </div>
                                      
                                      {event.is_paid && event.ticket_price ? <Badge variant="outline">
                                          <Euro className="w-3 h-3 mr-1" />
                                          {event.ticket_price}
                                        </Badge> : <Badge variant="outline" className="bg-success/10 text-success-foreground">
                                          Gratuito
                                        </Badge>}
                                    </div>
                                  </div>
                                </div>
                                </CardContent>
                            </Card>
                          </div>)}
                    </div>}
                  
                  {/* Map List Pagination Controls */}
                  {mapListTotalPages > 1 && <div className="flex items-center justify-between pt-4 border-t">
                      <div className="flex items-center space-x-2">
                        <Button onClick={() => mapListLoadMore()} disabled={!mapListHasMore || mapListLoading} variant="outline" size="sm">
                          {mapListLoading ? <>
                              <Loader2 className="w-4 h-4 animate-spin mr-2" />
                              Caricamento...
                            </> : mapListHasMore ? <>
                              <ChevronRight className="w-4 h-4 mr-2" />
                              Carica Altri
                            </> : 'Tutti gli eventi caricati'}
                        </Button>
                      </div>
                      
                      <div className="text-sm text-muted-foreground">
                        Pagina {mapListCurrentPage} di {mapListTotalPages} • {mapListTotalCount} eventi totali
                      </div>
                    </div>}
                  
                  {/* End message for map list */}
                  {!mapListHasMore && mapListEvents.length > 0 && <div className="text-center py-4 border-t">
                      
                    </div>}
                </div> : <div className="text-center py-8">
                  <MapPin className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Nessun evento sulla mappa</h3>
                  <p className="text-muted-foreground">
                    Non ci sono eventi che corrispondono ai tuoi filtri.
                  </p>
                </div>}
            </div>)}
        </div>
      </div>
    </div>;
};
export default Events;