import { useParams, Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import Navigation from "@/components/ui/navigation";
import { Calendar, MapPin, Users, Clock, Euro, ArrowLeft, Share2, Heart, CheckCircle, AlertCircle, UserCheck, MessageCircle, Trash2, XCircle, Edit } from "lucide-react";
import GoogleMap from '@/components/GoogleMap';
import { useAuth } from "@/hooks/useAuth";
import { useConversations } from "@/hooks/useConversations";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { EventStatusBadge } from "@/components/EventStatusBadge";
import { useGroupChat } from "@/hooks/useGroupChat";
import GroupChatWindow from "@/components/GroupChatWindow";
import { GroupChatManagement } from "@/components/GroupChatManagement";
import { ParticipantManagement } from "@/components/ParticipantManagement";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import GuestPrompt from "@/components/GuestPrompt";

interface Event {
  id: string;
  user_id: string;
  title: string;
  description: string;
  start_date: string;
  end_date?: string;
  location_name: string;
  location_address: string;
  location_coordinates?: { lat: number; lng: number };
  event_type: string;
  cover_image_url?: string;
  min_participants?: number;
  max_participants?: number;
  event_status?: "pending" | "confirmed" | "cancelled";
  cancellation_reason?: string;
  is_paid: boolean;
  ticket_price?: number;
  payment_method?: string;
  payment_instructions?: string;
  enable_group_chat: boolean;
  group_chat_enabled_at?: string;
  participant_count: number;
  creator_name: string;
  creator_avatar?: string;
  created_at: string;
}

interface Participant {
  user_id: string;
  nickname?: string;
  display_name?: string;
  avatar_url?: string;
  status: string;
  joined_at: string;
}

interface UserStatus {
  is_participating: boolean;
  status: string;
}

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
  'altro': 'Altro'
};

const getTypeColor = (type: string) => {
  switch(type) {
    case "aperitivo": return "bg-accent text-accent-foreground";
    case "gruppo_studio": return "bg-primary text-primary-foreground";
    case "tour_visita": return "bg-secondary text-secondary-foreground";
    case "party": return "bg-success text-success-foreground";
    case "passeggiata": return "bg-destructive text-destructive-foreground";
    case "sport_allenamento": return "bg-accent text-accent-foreground";
    case "workshop_laboratorio": return "bg-primary text-primary-foreground";
    case "conferenza_talk": return "bg-secondary text-secondary-foreground";
    case "proiezione_film": return "bg-success text-success-foreground";
    case "gioco_tavolo": return "bg-destructive text-destructive-foreground";
    case "musica_concerto": return "bg-accent text-accent-foreground";
    case "networking": return "bg-primary text-primary-foreground";
    case "volontariato": return "bg-secondary text-secondary-foreground";
    default: return "bg-muted text-muted-foreground";
  }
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

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getOrCreateConversation } = useConversations();
  const [event, setEvent] = useState<Event | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [userStatus, setUserStatus] = useState<UserStatus>({ is_participating: false, status: 'not_participating' });
  const [loading, setLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const { groupChat, createGroupChat, isModerator } = useGroupChat(id);

  // Protect this page - require authentication
  const { shouldShowContent } = useAuthGuard({
    requireAuth: true,
    onRedirect: () => {
      console.log('Redirecting to auth from event details');
    }
  });

  useEffect(() => {
    if (id && shouldShowContent) {
      fetchEventDetails();
      fetchParticipants();
      if (user) {
        fetchUserStatus();
      }
    }
  }, [id, user, shouldShowContent]);

  // Subscribe to real-time changes on event_participants for this event
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel(`event_details_participants_${id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_participants',
          filter: `event_id=eq.${id}`,
        },
        (payload) => {
          // If current user got confirmed/going, notify immediately
          const newRow: any = (payload as any).new;
          const oldRow: any = (payload as any).old;
          
          if (user && newRow && newRow.user_id === user.id &&
              (newRow.status === 'confirmed' || newRow.status === 'going')) {
            toast.success(`✅ Iscrizione confermata all'evento`);
          }

          // Update user status directly for real-time sync
          if (user) {
            if (payload.eventType === 'INSERT' && newRow && newRow.user_id === user.id) {
              setUserStatus({
                is_participating: true,
                status: newRow.status
              });
            } else if (payload.eventType === 'UPDATE' && newRow && newRow.user_id === user.id) {
              setUserStatus({
                is_participating: true,
                status: newRow.status
              });
            } else if (payload.eventType === 'DELETE' && oldRow && oldRow.user_id === user.id) {
              setUserStatus({
                is_participating: false,
                status: 'not_participating'
              });
            }
          }

          // Refetch all data when participant changes occur
          fetchEventDetails();
          fetchParticipants();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, user]);

  // Check for payment status in URL parameters
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment');
    const sessionId = urlParams.get('session_id');

    if (paymentStatus === 'success' && sessionId) {
      toast.success("Pagamento completato! La tua iscrizione è confermata.");
      
      // Refresh data to show updated status
      setTimeout(() => {
        fetchEventDetails();
        fetchParticipants();
        if (user) {
          fetchUserStatus();
        }
      }, 2000);

      // Clean URL
      window.history.replaceState({}, '', window.location.pathname);
    } else if (paymentStatus === 'cancelled') {
      toast.error("Pagamento annullato. Puoi riprovare quando vuoi.");
      
      // Clean URL
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [user]);

  const fetchEventDetails = async () => {
    try {
      // Use the public function to get event details that bypasses RLS
      const { data: eventData, error: eventError } = await supabase
        .rpc('get_public_event_details', { event_id_param: id });
      
      if (eventError) {
        console.error('Error fetching event:', eventError);
        throw eventError;
      }

      if (!eventData || eventData.length === 0) {
        // Event not found - show specific error and redirect
        toast.error('Evento non trovato. Potresti essere stato reindirizzato alla lista eventi.');
        setTimeout(() => navigate('/eventi'), 2000);
        return;
      }

      const eventDetails = eventData[0];
      
      const event = {
        ...eventDetails,
        creator_name: eventDetails.organizer_display_name,
        creator_avatar: eventDetails.organizer_avatar_url
      };

      setEvent(event as Event);
    } catch (error) {
      console.error('Error fetching event:', error);
      toast.error('Errore nel caricamento dell\'evento');
    } finally {
      setLoading(false);
    }
  };

  const fetchParticipants = async () => {
    try {
      const { data, error } = await supabase.rpc('get_event_participants', {
        event_id_param: id
      });
      
      if (error) throw error;
      
      setParticipants(data || []);
    } catch (error) {
      console.error('Error fetching participants:', error);
    }
  };

  const fetchUserStatus = async () => {
    try {
      const { data, error } = await supabase.rpc('get_user_event_status', {
        event_id_param: id
      });
      
      if (error) throw error;
      
      if (data && data.length > 0) {
        setUserStatus(data[0]);
      }
    } catch (error) {
      console.error('Error fetching user status:', error);
    }
  };

  const handleJoinEvent = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    if (!event) return;

    setIsJoining(true);

    try {
      const { data, error } = await supabase.rpc('toggle_event_participation', {
        event_id_param: id
      });

      if (error) throw error;

      const result = data as { 
        success: boolean; 
        message: string; 
        is_participating?: boolean; 
        is_waitlist?: boolean;
        requires_organizer_contact?: boolean;
      };

      if (result.success) {
        toast.success(result.message);
        await fetchEventDetails();
        await fetchParticipants();
        await fetchUserStatus();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      console.error('Error joining event:', error);
      toast.error('Errore durante l\'iscrizione all\'evento');
    } finally {
      setIsJoining(false);
    }
  };

  const handleContactOrganizer = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    
    if (!event) return;
    
    try {
      const conversationId = await getOrCreateConversation(event.user_id);
      if (conversationId) {
        navigate(`/chat/${conversationId}`);
      } else {
        toast.error('Impossibile avviare la conversazione. Riprova più tardi.');
      }
    } catch (error: any) {
      toast.error(error?.message || 'Errore nell\'avviare la conversazione');
    }
  };

  const handleDeleteEvent = async () => {
    if (!event || !user || user.id !== event.user_id) return;
    
    setIsDeleting(true);
    try {
      console.log('Deleting event:', event.id);
      
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', event.id);

      if (error) throw error;

      toast.success('✅ Evento eliminato con successo');
      navigate('/i-miei-eventi');
    } catch (error) {
      console.error('Error deleting event:', error);
      toast.error('⚠️ Errore nell\'eliminazione dell\'evento');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelEvent = async () => {
    if (!event || !user || user.id !== event.user_id) return;
    
    setIsCancelling(true);
    try {
      console.log('Cancelling event:', event.id, 'with reason:', cancelReason);
      
      const { error } = await supabase
        .from('events')
        .update({
          event_status: 'cancelled',
          cancellation_reason: (cancelReason?.trim?.() || "Annullato dall'organizzatore"),
          cancelled_at: new Date().toISOString()
        })
        .eq('id', event.id);

      if (error) throw error;

      toast.success('✅ Evento annullato con successo');
      setCancelReason('');
      await fetchEventDetails(); // Refresh to show updated status
    } catch (error) {
      console.error('Error cancelling event:', error);
      toast.error('⚠️ Errore nell\'annullamento dell\'evento');
    } finally {
      setIsCancelling(false);
    }
  };

  // Don't show content if authentication is required but user is not authenticated
  if (!shouldShowContent) {
    return (
      <GuestPrompt 
        type="event" 
        returnPath={`/evento/${id}`}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <p className="text-lg">Caricamento evento...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Evento non trovato</h1>
            <Link to="/eventi">
              <Button variant="outline">Torna agli Eventi</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      
      <main className="pt-20 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header con navigation */}
          <div className="flex items-center justify-between mb-8">
            <Link to="/eventi">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Torna agli Eventi
              </Button>
            </Link>
            
            {/* Organizer Actions */}
            {user && event && user.id === event.user_id && (
              <div className="flex items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link to={`/evento/${event.id}/modifica`}>
                    <Edit className="w-4 h-4 mr-2" />
                    Modifica
                  </Link>
                </Button>
                
                {event.event_status !== 'cancelled' && (
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="text-orange-600 hover:text-orange-700">
                        <XCircle className="w-4 h-4 mr-2" />
                        Annulla Evento
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Annulla Evento</DialogTitle>
                        <DialogDescription>
                          Stai per annullare l'evento "{event.title}". Tutti i partecipanti riceveranno una notifica.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium">Motivo dell'annullamento</label>
                          <Textarea
                            placeholder="Spiega brevemente il motivo dell'annullamento..."
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            className="mt-1"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setCancelReason('')}>
                          Annulla
                        </Button>
                        <Button 
                          onClick={handleCancelEvent}
                          disabled={!cancelReason.trim() || isCancelling}
                          className="bg-orange-600 hover:bg-orange-700"
                        >
                          {isCancelling ? 'Annullamento...' : 'Conferma Annullamento'}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Elimina Evento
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
                        onClick={handleDeleteEvent}
                        disabled={isDeleting}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        {isDeleting ? 'Eliminazione...' : 'Elimina Evento'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>

{event.cover_image_url && (
            <div className="relative mb-8 rounded-2xl overflow-hidden">
              <img 
                src={event.cover_image_url} 
                alt={event.title}
                className="w-full h-80 object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  const container = target.parentElement;
                  if (container) {
                    container.style.display = 'none';
                  }
                }}
              />
            <div className="absolute top-4 left-4">
              <Badge className={getTypeColor(event.event_type)}>
                {eventTypeLabels[event.event_type as keyof typeof eventTypeLabels] || event.event_type}
              </Badge>
            </div>
            <div className="absolute top-4 right-4 flex gap-2">
              <Button variant="ghost" size="sm" className="bg-white/10 backdrop-blur-sm text-white hover:bg-white/20">
                <Heart className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="bg-white/10 backdrop-blur-sm text-white hover:bg-white/20">
                <Share2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
          )}

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Title and Basic Info */}
              <div>
                <div className="flex items-start justify-between mb-4">
                  <h1 className="text-3xl font-bold">{event.title}</h1>
                  {event.event_status && (
                    <EventStatusBadge status={event.event_status} />
                  )}
                </div>
                {event.event_status === "cancelled" && event.cancellation_reason && (
                  <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-800 font-medium">Evento Annullato</p>
                    <p className="text-red-700 text-sm mt-1">{event.cancellation_reason}</p>
                  </div>
                )}
                <p className="text-lg text-muted-foreground leading-relaxed">
                  {event.description}
                </p>
              </div>

              {/* Event Details */}
              <Card>
                <CardHeader>
                  <h3 className="text-xl font-semibold">Dettagli Evento</h3>
                </CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-medium">{formatDate(event.start_date)}</p>
                      <p className="text-sm text-muted-foreground">alle {formatTime(event.start_date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-medium">{event.location_name}</p>
                      <p className="text-sm text-muted-foreground">{event.location_address}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Users className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-medium">
                        {event.participant_count}
                        {event.max_participants && `/${event.max_participants}`} partecipanti
                        {event.min_participants && (
                          <span className="text-sm text-muted-foreground ml-2">
                            (min. {event.min_participants})
                          </span>
                        )}
                      </p>
                      <div className="text-sm text-muted-foreground space-y-1">
                        {event.max_participants ? (
                          <p>{Math.max(0, event.max_participants - event.participant_count)} posti disponibili</p>
                        ) : (
                          <p>Nessun limite di partecipanti</p>
                        )}
                        {event.min_participants && event.event_status === "pending" && (
                          <p className="text-yellow-600">
                            <UserCheck className="w-4 h-4 inline mr-1" />
                            Servono ancora {Math.max(0, event.min_participants - event.participant_count)} partecipanti per confermare l'evento
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Euro className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-medium">
                        {event.is_paid ? `€${event.ticket_price}` : "Gratuito"}
                      </p>
                      <p className="text-sm text-muted-foreground">per persona</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Participants - Only visible to organizer */}
              {user && user.id === event.user_id && (
                <Card>
                  <CardHeader>
                   <div className="flex items-center justify-between">
                      <h3 className="text-xl font-semibold">Partecipanti ({participants.filter(p => p.status === 'confirmed' || p.status === 'confirmed_paid' || p.status === 'approved').length})</h3>
                      {participants.filter(p => p.status === 'waitlist').length > 0 && (
                        <Badge variant="outline" className="flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {participants.filter(p => p.status === 'waitlist').length} in lista d'attesa
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                     {/* Approved Participants */}
                     {participants.filter(p => p.status === 'approved').length > 0 && (
                        <div>
                           <h4 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                             <CheckCircle className="w-4 h-4" />
                             Iscritti approvati
                           </h4>
                           <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                             {participants.filter(p => p.status === 'approved').slice(0, 8).map((participant) => (
                              <div key={participant.user_id} className="flex items-center gap-2 text-sm">
                                <Avatar className="w-8 h-8">
                                   <AvatarImage src={participant.avatar_url || undefined} />
                                  <AvatarFallback>
                                    {(participant.display_name || participant.nickname || 'U').charAt(0).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="truncate">
                                  {participant.nickname || participant.display_name || 'Utente'}
                                </span>
                              </div>
                            ))}
                          </div>
                          {participants.filter(p => p.status === 'confirmed' || p.status === 'going').length > 8 && (
                            <p className="text-sm text-muted-foreground mt-2">
                              +{participants.filter(p => p.status === 'confirmed' || p.status === 'going').length - 8} altri partecipanti
                            </p>
                          )}
                        </div>
                      )}

                      {/* Waitlist */}
                      {participants.filter(p => p.status === 'waitlist').length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4" />
                            Lista d'attesa
                          </h4>
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                            {participants.filter(p => p.status === 'waitlist').slice(0, 6).map((participant) => (
                              <div key={participant.user_id} className="flex items-center gap-2 text-sm opacity-75">
                                <Avatar className="w-8 h-8">
                                  <AvatarImage src={participant.avatar_url || undefined} />
                                  <AvatarFallback>
                                    {(participant.display_name || participant.nickname || 'U').charAt(0).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="truncate">
                                  {participant.nickname || participant.display_name || 'Utente'}
                                </span>
                              </div>
                            ))}
                          </div>
                          {participants.filter(p => p.status === 'waitlist').length > 6 && (
                            <p className="text-sm text-muted-foreground mt-2">
                              +{participants.filter(p => p.status === 'waitlist').length - 6} altri in lista d'attesa
                            </p>
                          )}
                        </div>
                      )}

                      {participants.length === 0 && (
                        <p className="text-muted-foreground text-center py-4">
                          Nessun partecipante ancora. Sii il primo a iscriverti!
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Participant Management - only show for organizer of paid events */}
              {user && user.id === event.user_id && event.is_paid && (
                <ParticipantManagement 
                  eventId={event.id} 
                  onUpdate={async () => {
                    await fetchEventDetails();
                    await fetchParticipants();
                  }} 
                />
              )}

              {/* Group Chat Section */}
              {event.enable_group_chat && userStatus.is_participating && userStatus.status !== 'waitlist' && (
                <GroupChatManagement 
                  eventId={event.id}
                  eventTitle={event.title}
                  isOrganizer={user?.id === event.user_id}
                  enableGroupChat={event.enable_group_chat}
                  userIsParticipating={userStatus.is_participating}
                  userStatus={userStatus.status}
                />
              )}

              {/* Map Section */}
              <Card>
                <CardHeader>
                  <h3 className="text-xl font-semibold">Dove si Trova</h3>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <MapPin className="w-5 h-5 text-primary" />
                      <div>
                        <h4 className="font-semibold">{event.location_name}</h4>
                        <p className="text-muted-foreground">{event.location_address}</p>
                      </div>
                    </div>
                    <GoogleMap
                      center={event.location_coordinates ? {
                        lat: event.location_coordinates.lat,
                        lng: event.location_coordinates.lng
                      } : undefined}
                      address={!event.location_coordinates ? `${event.location_name}, ${event.location_address}` : undefined}
                      zoom={15}
                      height="300px"
                      markers={event.location_coordinates ? [{
                        position: {
                          lat: event.location_coordinates.lat,
                          lng: event.location_coordinates.lng
                        },
                        title: event.location_name,
                        address: event.location_address
                      }] : []}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Organizer */}
              <Card>
                <CardHeader>
                  <h3 className="text-lg font-semibold">Organizzatore</h3>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3 mb-4">
                    <Avatar className="w-12 h-12">
                      <AvatarImage 
                        src={event.creator_avatar || ''} 
                        className="object-cover"
                        alt={`Avatar di ${event.creator_name}`}
                      />
                      <AvatarFallback>{event.creator_name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{event.creator_name}</p>
                      <p className="text-sm text-muted-foreground">Organizzatore</p>
                    </div>
                  </div>
                  {user && user.id !== event.user_id && (
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={handleContactOrganizer}
                    >
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Contatta Organizzatore
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* Booking - only show if user is not the organizer */}
              {user && user.id !== event.user_id && (
                <Card className="border-primary/20">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">
                        {userStatus.is_participating ? 'Sei iscritto' : 'Iscriviti all\'evento'}
                      </h3>
                      {event.is_paid && (
                        <p className="text-2xl font-bold text-primary">€{event.ticket_price}</p>
                      )}
                    </div>
                    {userStatus.is_participating && (
                      <div className="flex items-center gap-2 text-sm">
              {userStatus.status === 'approved' ? (
                <Badge variant="default" className="flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  Approvato
                </Badge>
              ) : userStatus.status === 'requested' ? (
                <Badge variant="outline" className="flex items-center gap-1 border-blue-500 text-blue-600">
                  <Clock className="w-3 h-3" />
                  In Attesa
                </Badge>
              ) : userStatus.status === 'rejected' ? (
                <Badge variant="outline" className="flex items-center gap-1 border-red-500 text-red-600">
                  <XCircle className="w-3 h-3" />
                  Rifiutato
                </Badge>
              ) : (
                <Badge variant="outline" className="flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Lista d'attesa
                </Badge>
              )}
                      </div>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-sm text-muted-foreground">
                      <p>
                        Posti disponibili: 
                        <span className="font-semibold text-foreground ml-1">
                          {event.max_participants ? 
                            Math.max(0, event.max_participants - event.participant_count) :
                            'Illimitati'
                          }
                        </span>
                      </p>
                      {participants.filter(p => p.status === 'waitlist').length > 0 && (
                        <p>In lista d'attesa: <span className="font-semibold text-foreground">{participants.filter(p => p.status === 'waitlist').length}</span></p>
                      )}
                    </div>
                    
                     {!user ? (
                       <Button 
                         className="w-full bg-gradient-hero hover:shadow-elegant"
                         onClick={() => navigate('/auth')}
                         disabled={event.event_status === "cancelled"}
                       >
                         {event.event_status === "cancelled" ? 'Evento Annullato' : 'Accedi per Partecipare'}
                       </Button>
                      ) : event.event_status === "cancelled" ? (
                        <Button 
                          className="w-full bg-muted text-muted-foreground"
                          disabled={true}
                        >
                          Evento Annullato
                        </Button>
                      ) : userStatus.is_participating ? (
                        // When user is already registered, show status button + cancel button
                        <div className="space-y-3">
                          <Button 
                            className="w-full bg-green-600 hover:bg-green-600 text-white"
                            disabled={true}
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            {userStatus.status === 'approved' 
                              ? 'Sei iscritto' 
                              : userStatus.status === 'requested'
                              ? 'Richiesta in attesa'
                              : userStatus.status === 'rejected'
                              ? 'Richiesta rifiutata'
                              : 'In lista d\'attesa'
                            }
                          </Button>
                          <Button 
                            variant="outline"
                            className="w-full border-destructive text-destructive hover:bg-destructive hover:text-white"
                            onClick={handleJoinEvent}
                            disabled={isJoining}
                          >
                            {isJoining ? (
                              'Elaborazione...'
                           ) : userStatus.status === 'approved' ? (
                             'Annulla Iscrizione'
                           ) : userStatus.status === 'requested' ? (
                             'Annulla Richiesta'
                           ) : userStatus.status === 'rejected' ? (
                             'Invia Nuova Richiesta'
                           ) : (
                             'Esci dalla Lista d\'Attesa'
                           )}
                          </Button>
                        </div>
                      ) : (
                        // When user is not registered, show participate button
                        <Button 
                          className="w-full bg-gradient-hero hover:shadow-elegant"
                          onClick={handleJoinEvent}
                          disabled={isJoining}
                        >
                          {isJoining ? (
                            'Elaborazione...'
                          ) : event.max_participants && event.participant_count >= event.max_participants ? (
                            'Entra in Lista d\'Attesa'
                          ) : (
                            'Partecipa'
                          )}
                        </Button>
                      )}
                     
                      {/* Contact Organizer for Paid Events - only if not organizer */}
                      {event.is_paid && userStatus.is_participating && user.id !== event.user_id && (
                        <Button 
                          variant="outline"
                          className="w-full mt-2"
                          onClick={handleContactOrganizer}
                        >
                          <MessageCircle className="w-4 h-4 mr-2" />
                          Contatta Organizzatore
                        </Button>
                      )}
                     
                      <p className="text-xs text-muted-foreground text-center">
                        {event.is_paid && !userStatus.is_participating ? (
                          'Il pagamento sarà concordato direttamente con l\'organizzatore'
                        ) : event.is_paid && userStatus.is_participating ? (
                          'Contatta l\'organizzatore per finalizzare il pagamento'
                        ) : userStatus.is_participating ? (
                          'Puoi annullare la tua iscrizione in qualsiasi momento'
                        ) : (
                          'Conferma la tua partecipazione con un click'
                        )}
                      </p>
                  </CardContent>
                </Card>
              )}

              {/* Payment Info */}
              {event.is_paid && (
                <Card>
                  <CardHeader>
                    <h3 className="text-lg font-semibold">Informazioni Pagamento</h3>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm space-y-2">
                      <p className="font-semibold text-primary text-xl">€{event.ticket_price}</p>
                      <p className="text-muted-foreground">
                        Il pagamento sarà gestito direttamente dall'organizzatore dell'evento. 
                        Dopo l'iscrizione, utilizza il pulsante "Contatta Organizzatore" per accordarti 
                        su modalità e tempistiche di pagamento.
                      </p>
                      {event.payment_method && (
                        <p><span className="font-medium">Metodo preferito:</span> {event.payment_method}</p>
                      )}
                      {event.payment_instructions && (
                        <div className="mt-3 p-3 bg-muted rounded-lg">
                          <p className="font-medium mb-2">Note dall'organizzatore:</p>
                          <div className="whitespace-pre-line text-muted-foreground text-sm">
                            {event.payment_instructions}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default EventDetails;