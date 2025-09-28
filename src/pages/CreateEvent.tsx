import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/hooks/useAuth';
import { useEventStateMachine, type EventData, type VenueMode } from '@/hooks/useEventStateMachine';
import { supabase } from '@/integrations/supabase/client';
import { Database } from '@/integrations/supabase/types';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Calendar, MapPin, Users, Euro, MessageCircle } from 'lucide-react';
import Navigation from '@/components/ui/navigation';
import BackButton from '@/components/BackButton';
import AddressAutocomplete from '@/components/AddressAutocomplete';
import { useContentModeration } from '@/hooks/useContentModeration';
import { useEventRealtime } from '@/hooks/useEventRealtime';
import EventImageUpload from '@/components/EventImageUpload';
import ActivityAutocomplete, { Activity } from '@/components/ActivityAutocomplete';

const eventTypes = [
  { value: 'gruppo_studio', label: 'Gruppo Studio' },
  { value: 'aperitivo', label: 'Aperitivo' },
  { value: 'party', label: 'Party' },
  { value: 'tour_visita', label: 'Tour / Visita culturale' },
  { value: 'passeggiata', label: 'Passeggiata' },
  { value: 'sport_allenamento', label: 'Sport / Allenamento' },
  { value: 'workshop_laboratorio', label: 'Workshop / Laboratorio' },
  { value: 'conferenza_talk', label: 'Conferenza / Talk' },
  { value: 'proiezione_film', label: 'Proiezione Film / Cineforum' },
  { value: 'gioco_tavolo', label: 'Gioco da Tavolo / Gaming Night' },
  { value: 'musica_concerto', label: 'Musica / Concerto' },
  { value: 'networking', label: 'Networking' },
  { value: 'volontariato', label: 'Volontariato / Raccolta Fondi' },
  { value: 'altro', label: 'Altro' }
];

const CreateEvent = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { moderateText, moderateImage, moderating } = useContentModeration();
  
  const { createEvent, loading: eventLoading, creating } = useEventStateMachine();
  
  // Realtime event notifications
  useEventRealtime({
    onEventCreated: (eventId: string, eventTitle: string) => {
      // Show toast notification when any new event is created
      if (user) {
        toast({
          title: "🎉 Nuovo evento creato",
          description: `"${eventTitle}" - Controlla la lista eventi per partecipare!`
        });
      }
    }
  });
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    locationName: '',
    locationAddress: '',
    locationCity: '',
    locationCoordinates: { lat: 0, lng: 0 },
    eventType: '',
    maxParticipants: '',
    minParticipants: '',
    isPaid: false,
    ticketPrice: '',
    paymentMethod: '',
    paymentInstructions: '',
    enableGroupChat: false,
    organizerWantsGroupChat: false,
    connectAccountRequired: false,
    coverImage: '' // Aggiunto per compatibility
  });
  
  const [coverImageUrl, setCoverImageUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [hostingMessage, setHostingMessage] = useState('');

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-subtle">
        <Navigation />
        <div className="pt-24 pb-12 px-4">
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardContent className="p-8">
                <div className="text-center">Caricamento...</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    console.log('❌ No user found, redirecting to auth');
    navigate('/auth');
    return null;
  }

  console.log('✅ User authenticated:', user.id);

  const handleImageUploaded = (url: string) => {
    setCoverImageUrl(url);
    setFormData(prev => ({ ...prev, coverImage: url }));
  };

  const handleImageRemoved = () => {
    setCoverImageUrl('');
    setFormData(prev => ({ ...prev, coverImage: '' }));
  };

  // Helper function to extract city from address if not provided by Google Maps
  const extractCityFromAddress = (address: string): string => {
    if (!address) return '';
    const parts = address.split(',');
    if (parts.length >= 2) {
      const cityPart = parts[parts.length - 2]?.trim() || parts[parts.length - 1]?.trim();
      return cityPart?.replace(/\d+/g, '').trim() || '';
    }
    return '';
  };

  // Handle activity selection
  const handleActivitySelection = (activity: Activity | null) => {
    setSelectedActivity(activity);
    
    if (activity) {
      // Costruisci un indirizzo completo dall'attività
      const buildFullAddress = () => {
        // Usa full_address se disponibile, altrimenti address_city
        if (activity.full_address) {
          return activity.full_address;
        }
        
        if (activity.address_city) {
          return activity.address_city;
        }
        
        // Fallback al nome dell'attività
        return activity.activity_name || '';
      };

      // Auto-fill location data from selected activity
      setFormData(prev => ({
        ...prev,
        locationName: activity.activity_name,
        locationAddress: buildFullAddress(),
        locationCity: activity.address_city || '',
        locationCoordinates: activity.address_coordinates || { lat: 0, lng: 0 }
      }));
    } else {
      // Resetta i campi quando nessuna attività è selezionata
      setFormData(prev => ({
        ...prev,
        locationName: '',
        locationAddress: '',
        locationCity: '',
        locationCoordinates: { lat: 0, lng: 0 }
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('🔄 Form submitted with data:', formData);
    
    if (!formData.title || !formData.description || !formData.startDate || 
        !formData.startTime || !formData.locationName || !formData.locationAddress || 
        !formData.eventType) {
      console.log('❌ Form validation failed - missing required fields');
      toast({
        title: "Errore",
        description: "Compila tutti i campi obbligatori",
        variant: "destructive"
      });
      return;
    }

    if (formData.isPaid && !formData.ticketPrice) {
      toast({
        title: "Errore", 
        description: "Inserisci il prezzo del biglietto per eventi a pagamento",
        variant: "destructive"
      });
      return;
    }

    // Validazione data nel passato
    const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`);
    const now = new Date();
    if (startDateTime < now) {
      toast({
        title: "Errore",
        description: "Non puoi creare un evento con una data nel passato",
        variant: "destructive"
      });
      return;
    }

    setSubmitting(true);

    try {
      // Moderate event content before creation
      console.log('Starting content moderation for event:', formData.title);
      
      const titleApproved = await moderateText(formData.title, 'event_title');
      if (!titleApproved) {
        setSubmitting(false);
        return;
      }

      const descriptionApproved = await moderateText(formData.description, 'event_description');
      if (!descriptionApproved) {
        setSubmitting(false);
        return;
      }

      if (formData.eventType !== 'online' && formData.locationAddress) {
        const addressApproved = await moderateText(formData.locationAddress, 'event_location');
        if (!addressApproved) {
          setSubmitting(false);
          return;
        }
      }

      console.log('Content moderation passed, proceeding with event creation');
    } catch (moderationError) {
      console.error('Moderation failed, proceeding with creation:', moderationError);
      // Continue with creation even if moderation fails to avoid blocking users
    }

    try {
      const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`).toISOString();
      const endDateTime = formData.endDate && formData.endTime 
        ? new Date(`${formData.endDate}T${formData.endTime}`).toISOString()
        : null;

      // Costruire EventData per il nuovo sistema state machine
      const eventData: EventData = {
        title: formData.title,
        description: formData.description,
        event_type: formData.eventType as any,
        price_type: formData.isPaid ? 'paid' : 'free',
        price_amount: formData.isPaid ? parseFloat(formData.ticketPrice) : undefined,
        start_at: startDateTime,
        end_at: endDateTime || undefined,
        min_participants: formData.minParticipants ? parseInt(formData.minParticipants) : undefined,
        max_participants: formData.maxParticipants ? parseInt(formData.maxParticipants) : undefined,
        venue_mode: (selectedActivity ? 'activity' : 'manual') as VenueMode,
        
        // Location data
        location_name: formData.locationName,
        location_city: formData.locationCity || extractCityFromAddress(formData.locationAddress),
        location_coordinates: formData.locationCoordinates.lat !== 0 && formData.locationCoordinates.lng !== 0 
          ? { lat: formData.locationCoordinates.lat, lng: formData.locationCoordinates.lng }
          : undefined,
        
        // Activity-specific data (se selezionata)
        activity_id: selectedActivity?.user_id,
        activity_name: selectedActivity?.activity_name,
        activity_address: selectedActivity?.full_address || selectedActivity?.address_city || selectedActivity?.activity_name,
        activity_lat: selectedActivity?.address_coordinates?.lat,
        activity_lng: selectedActivity?.address_coordinates?.lng,
        
        // Manual location data (se nessuna attività) - assicuriamoci che address non sia mai undefined
        address: !selectedActivity ? (formData.locationAddress || 'Indirizzo non specificato') : undefined,
        lat: !selectedActivity ? formData.locationCoordinates?.lat : undefined,
        lng: !selectedActivity ? formData.locationCoordinates?.lng : undefined,
        
        cover_image_url: coverImageUrl || undefined,
        enable_group_chat: formData.organizerWantsGroupChat,
      };

      console.log('🔄 Creating event with state machine:', eventData);
      const result = await createEvent(eventData);

      if (result.success) {
        console.log('✅ Event created with status:', result.status);
        toast({
          title: "Evento creato!",
          description: "Il tuo evento è stato creato con successo",
          variant: "default"
        });
        // Small delay to let realtime sync complete before navigating
        setTimeout(() => {
          navigate('/eventi');
        }, 1500);
      } else {
        console.log('❌ Event creation failed:', result);
        toast({
          title: "Errore",
          description: "L'evento non è stato creato. Riprova.",
          variant: "destructive"
        });
      }
    } catch (error: any) {
      console.error('Error creating event:', error);
      
      // More detailed error handling
      let errorMessage = 'Errore nella creazione dell\'evento';
      if (error?.message) {
        console.error('Detailed error:', error.message);
        if (error.message.includes('event_type')) {
          errorMessage = 'Tipo di evento non valido';
        } else if (error.message.includes('row-level security') || error.message.includes('user_id')) {
          errorMessage = 'Permessi insufficienti: effettua di nuovo l\'accesso';
        } else if (error.message.includes('storage') || error.message.includes('bucket')) {
          errorMessage = 'Problema nel caricamento immagine';
        } else if (error.message.includes('location')) {
          errorMessage = 'Errore nell\'inserimento della posizione';
        }
      }
      
      toast({
        title: "Errore",
        description: error?.message ? `${errorMessage}: ${error.message}` : errorMessage,
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Navigation />
      <div className="pt-24 pb-12 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Back Button */}
          <div className="mb-6">
            <BackButton showText />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-2xl flex items-center space-x-2">
                <Calendar className="w-6 h-6" />
                <span>Crea Nuovo Evento</span>
              </CardTitle>
              <CardDescription>
                Organizza un evento per la community universitaria
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Basic Event Info */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Informazioni Base</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Titolo Evento *</Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                        placeholder="es. Aperitivo di Ingegneria"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="eventType">Tipo Evento *</Label>
                      <Select value={formData.eventType} onValueChange={(value) => setFormData(prev => ({ ...prev, eventType: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleziona tipo evento" />
                        </SelectTrigger>
                        <SelectContent>
                          {eventTypes.map(type => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Descrizione *</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Descrivi l'evento, cosa succederà, cosa portare..."
                      rows={4}
                      required
                    />
                  </div>
                </div>

                {/* Cover Image */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Immagine di Copertina</h3>
                  <EventImageUpload
                    currentImageUrl={coverImageUrl}
                    onImageUploaded={handleImageUploaded}
                    onImageRemoved={handleImageRemoved}
                    disabled={submitting}
                  />
                </div>

                {/* Date and Time */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center space-x-2">
                    <Calendar className="w-4 h-4" />
                    <span>Data e Orario</span>
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startDate">Data Inizio *</Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="startTime">Ora Inizio *</Label>
                      <Input
                        id="startTime"
                        type="time"
                        value={formData.startTime}
                        onChange={(e) => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endDate">Data Fine (Opzionale)</Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endTime">Ora Fine (Opzionale)</Label>
                      <Input
                        id="endTime"
                        type="time"
                        value={formData.endTime}
                        onChange={(e) => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>

                {/* Location */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center space-x-2">
                    <MapPin className="w-4 h-4" />
                    <span>Luogo</span>
                  </h3>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="locationName">Nome Luogo *</Label>
                      <Input
                        id="locationName"
                        value={formData.locationName}
                        onChange={(e) => setFormData(prev => ({ ...prev, locationName: e.target.value }))}
                        placeholder="es. Bar Centrale, Aula Magna, Parco Cittadino"
                        required
                        disabled={selectedActivity !== null}
                        className={selectedActivity !== null ? "bg-muted cursor-not-allowed" : ""}
                      />
                      {selectedActivity && (
                        <p className="text-xs text-muted-foreground">
                          🏢 Nome precompilato dall'attività selezionata
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="locationAddress">Indirizzo *</Label>
                      <AddressAutocomplete
                        value={formData.locationAddress}
                        onChange={(address) => !selectedActivity && setFormData(prev => ({ ...prev, locationAddress: address }))}
                        onLocationNameChange={(locationName) => {
                          // Auto-fill location name if empty and no activity selected
                          if (!selectedActivity) {
                            setFormData(prev => ({ 
                              ...prev, 
                              locationName: prev.locationName || locationName 
                            }))
                          }
                        }}
                        onLocationDetailsChange={(details) => {
                          // Real-time sync with Google Maps data only if no activity selected
                          if (!selectedActivity) {
                            setFormData(prev => ({
                              ...prev,
                              locationCity: details.city,
                              locationCoordinates: details.coordinates,
                              // Auto-fill location name if empty
                              locationName: prev.locationName || details.locationName
                            }))
                          }
                        }}
                        placeholder={selectedActivity ? `📍 ${selectedActivity.activity_name}` : "Inserisci l'indirizzo completo"}
                        enableRealtimeSync={!selectedActivity}
                        locationName={formData.locationName}
                        disabled={selectedActivity !== null}
                      />
                      {selectedActivity ? (
                        <div className="flex items-center gap-2 text-xs text-green-600">
                          <MapPin className="w-3 h-3" />
                          <span className="font-medium">
                            Indirizzo precompilato: {formData.locationAddress}
                          </span>
                        </div>
                      ) : (
                        formData.locationCity && (
                          <p className="text-xs text-muted-foreground">
                            📍 Città rilevata: <span className="font-medium">{formData.locationCity}</span>
                          </p>
                        )
                      )}
                    </div>
                  </div>
                </div>

                {/* Host Activity Selection */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center space-x-2">
                    <MapPin className="w-4 h-4" />
                    <span>Sede/Attività Ospitante</span>
                  </h3>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Vuoi che un'attività ospiti il tuo evento?</Label>
                      <p className="text-sm text-muted-foreground">
                        Puoi chiedere a un'attività registrata di ospitare l'evento nella loro sede. 
                        L'attività dovrà approvare la richiesta prima che l'evento venga pubblicato.
                      </p>
                      <ActivityAutocomplete
                        value={selectedActivity}
                        onChange={handleActivitySelection}
                        placeholder="Cerca un'attività che potrebbe ospitare l'evento..."
                        disabled={submitting}
                      />
                    </div>
                    
                    {selectedActivity && (
                      <div className="space-y-2">
                        <Label htmlFor="hostingMessage">Messaggio per l'attività (Opzionale)</Label>
                        <Textarea
                          id="hostingMessage"
                          value={hostingMessage}
                          onChange={(e) => setHostingMessage(e.target.value)}
                          placeholder="Descrivi brevemente l'evento e perché vorresti che l'attività lo ospiti..."
                          rows={3}
                          disabled={submitting}
                        />
                      </div>
                    )}
                    
                    {selectedActivity && (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                        <div className="flex items-start space-x-2">
                          <div className="w-5 h-5 rounded-full bg-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <span className="text-white text-xs font-bold">!</span>
                          </div>
                          <div className="text-sm text-amber-800">
                            <p className="font-medium mb-1">Il tuo evento sarà in attesa di approvazione</p>
                            <p>
                              Dopo aver creato l'evento, invieremo una richiesta a <strong>{selectedActivity.activity_name}</strong>. 
                              L'evento sarà pubblicato solo dopo la loro approvazione.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Participants */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center space-x-2">
                    <Users className="w-4 h-4" />
                    <span>Partecipanti</span>
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="minParticipants">Min Partecipanti (Opzionale)</Label>
                      <Input
                        id="minParticipants"
                        type="number"
                        min="1"
                        value={formData.minParticipants}
                        onChange={(e) => setFormData(prev => ({ ...prev, minParticipants: e.target.value }))}
                        placeholder="Numero minimo per confermare l'evento"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="maxParticipants">Max Partecipanti (Opzionale)</Label>
                      <Input
                        id="maxParticipants"
                        type="number"
                        min="1"
                        value={formData.maxParticipants}
                        onChange={(e) => setFormData(prev => ({ ...prev, maxParticipants: e.target.value }))}
                        placeholder="Limite massimo di partecipanti"
                      />
                    </div>
                  </div>
                </div>

                {/* Payment Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center space-x-2">
                    <Euro className="w-4 h-4" />
                    <span>Impostazioni Pagamento</span>
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <Checkbox 
                        id="isPaid"
                        checked={formData.isPaid}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isPaid: Boolean(checked) }))}
                      />
                      <div>
                        <Label htmlFor="isPaid" className="text-sm font-medium">
                          Evento a pagamento
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          Se attivato, i partecipanti dovranno pagare per iscriversi
                        </p>
                      </div>
                    </div>

                    {formData.isPaid && (
                      <div className="space-y-6">
                        <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="ticketPrice">Prezzo per persona (€)</Label>
                              <Input
                                id="ticketPrice"
                                type="number"
                                min="0"
                                step="0.01"
                                value={formData.ticketPrice}
                                onChange={(e) => setFormData(prev => ({ ...prev, ticketPrice: e.target.value }))}
                                placeholder="0.00"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="paymentMethod">Metodo di pagamento preferito</Label>
                              <Input
                                id="paymentMethod"
                                value={formData.paymentMethod}
                                onChange={(e) => setFormData(prev => ({ ...prev, paymentMethod: e.target.value }))}
                                placeholder="es. Bonifico bancario, PayPal, Contanti"
                              />
                            </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="paymentInstructions">Istruzioni per il pagamento</Label>
                          <Textarea
                            id="paymentInstructions"
                            value={formData.paymentInstructions}
                            onChange={(e) => setFormData(prev => ({ ...prev, paymentInstructions: e.target.value }))}
                            placeholder="Dettagli su come e quando effettuare il pagamento (es. IBAN, timing, modalità di contatto)"
                            rows={4}
                          />
                        </div>
                        </div>
                        
                        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="text-sm text-blue-800">
                            💡 <strong>Nota:</strong> Il pagamento sarà gestito direttamente tra te e i partecipanti. 
                            Assicurati di fornire istruzioni chiare su come e quando ricevere il pagamento.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Group Chat Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center space-x-2">
                    <MessageCircle className="w-4 h-4" />
                    <span>Chat di Gruppo</span>
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <Checkbox 
                        id="organizerWantsGroupChat"
                        checked={formData.organizerWantsGroupChat}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, organizerWantsGroupChat: Boolean(checked) }))}
                      />
                      <div>
                        <Label htmlFor="organizerWantsGroupChat" className="text-sm font-medium">
                          Voglio creare una chat di gruppo per questo evento
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          Dopo la creazione dell'evento potrai creare manualmente la chat di gruppo per i partecipanti
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submit */}
                <div className="flex items-center justify-end space-x-4 pt-6 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate('/eventi')}
                  >
                    Annulla
                  </Button>
                  <Button
                    type="submit"
                    disabled={eventLoading || creating || submitting}
                    className="bg-gradient-hero hover:shadow-elegant"
                    onClick={(e) => {
                      console.log('🔘 Submit button clicked');
                      if (eventLoading || creating || submitting) {
                        e.preventDefault();
                        console.log('⏳ Submit blocked - operation in progress');
                        return;
                      }
                    }}
                  >
                    {(submitting || creating)
                      ? (selectedActivity ? 'Inviando richiesta...' : 'Creazione...') 
                      : (selectedActivity ? 'Manda richiesta all\'attività' : 'Crea Evento')
                    }
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CreateEvent;