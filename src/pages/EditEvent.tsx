import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ArrowLeft, Calendar, MapPin, Users, Euro, MessageCircle } from 'lucide-react';
import Navigation from '@/components/ui/navigation';
import AddressAutocomplete from '@/components/AddressAutocomplete';
import EventImageUpload from '@/components/EventImageUpload';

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
  { value: 'altro', label: 'Altro' },
  { value: 'cena_cantata', label: 'Cena Cantata' },
  { value: 'discoteca', label: 'Discoteca' },
  { value: 'dj_set', label: 'DJ Set' }
];

const EditEvent = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  
  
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
    connectAccountRequired: false
  });
  
  const [coverImageUrl, setCoverImageUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [eventData, setEventData] = useState<any>(null);

  useEffect(() => {
    if (id && user) {
      fetchEventData();
    }
  }, [id, user]);

  const fetchEventData = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;

      // Check if user is the owner
      if (data.user_id !== user?.id) {
        toast.error("Non hai il permesso di modificare questo evento");
        navigate('/eventi');
        return;
      }

      setEventData(data);

      // Format dates for input fields
      const startDateTime = new Date(data.start_date);
      const endDateTime = data.end_date ? new Date(data.end_date) : null;

      setFormData({
        title: data.title || '',
        description: data.description || '',
        startDate: startDateTime.toISOString().split('T')[0],
        startTime: startDateTime.toTimeString().slice(0, 5),
        endDate: endDateTime ? endDateTime.toISOString().split('T')[0] : '',
        endTime: endDateTime ? endDateTime.toTimeString().slice(0, 5) : '',
        locationName: data.location_name || '',
        locationAddress: data.location_address || '',
        locationCity: data.location_city || '',
        locationCoordinates: (data.location_coordinates && 
                             typeof data.location_coordinates === 'object' && 
                             'lat' in data.location_coordinates && 
                             'lng' in data.location_coordinates) 
                             ? data.location_coordinates as { lat: number; lng: number }
                             : { lat: 0, lng: 0 },
        eventType: data.event_type || '',
        maxParticipants: data.max_participants ? data.max_participants.toString() : '',
        minParticipants: data.min_participants ? data.min_participants.toString() : '',
        isPaid: data.is_paid || false,
        ticketPrice: data.ticket_price ? data.ticket_price.toString() : '',
        paymentMethod: data.payment_method || '',
        paymentInstructions: data.payment_instructions || '',
        enableGroupChat: data.enable_group_chat || false,
        connectAccountRequired: data.connect_account_required || false
      });

      setCoverImageUrl(data.cover_image_url || '');
      
    } catch (error: any) {
      console.error('Error fetching event:', error);
      toast.error("Errore nel caricamento dell'evento");
      navigate('/eventi');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) {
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
    navigate('/auth');
    return null;
  }

  const handleImageUploaded = (url: string) => {
    setCoverImageUrl(url);
  };

  const handleImageRemoved = () => {
    setCoverImageUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.description || !formData.startDate || 
        !formData.startTime || !formData.locationName || !formData.locationAddress || 
        !formData.eventType) {
      toast.error("Compila tutti i campi obbligatori");
      return;
    }

    if (formData.isPaid && !formData.ticketPrice) {
      toast.error("Inserisci il prezzo del biglietto per eventi a pagamento");
      return;
    }

    setSubmitting(true);

    try {
      const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`).toISOString();
      const endDateTime = formData.endDate && formData.endTime 
        ? new Date(`${formData.endDate}T${formData.endTime}`).toISOString()
        : null;

      const { error } = await supabase
        .from('events')
        .update({
          title: formData.title,
          description: formData.description,
          start_date: startDateTime,
          end_date: endDateTime,
          location_name: formData.locationName,
          location_city: formData.locationCity,
          location_coordinates: formData.locationCoordinates ? {
            lat: formData.locationCoordinates.lat,
            lng: formData.locationCoordinates.lng
          } : null,
          event_type: formData.eventType as any,
          max_participants: formData.maxParticipants ? parseInt(formData.maxParticipants) : null,
          min_participants: formData.minParticipants ? parseInt(formData.minParticipants) : null,
          is_paid: formData.isPaid,
          ticket_price: formData.isPaid && formData.ticketPrice ? parseFloat(formData.ticketPrice) : null,
          payment_method: formData.paymentMethod,
          payment_instructions: formData.paymentInstructions,
          enable_group_chat: formData.enableGroupChat,
          cover_image_url: coverImageUrl || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .eq('user_id', user.id); // Extra security check

      if (error) throw error;

      toast.success("✅ Evento aggiornato! Le modifiche sono state salvate con successo");
      navigate(`/evento/${id}`);
    } catch (error: any) {
      console.error('Error updating event:', error);
      toast.error("Errore nell'aggiornamento dell'evento");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Navigation />
      <div className="pt-24 pb-12 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={() => navigate(`/evento/${id}`)}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Torna all'Evento
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-2xl flex items-center space-x-2">
                <Calendar className="w-6 h-6" />
                <span>Modifica Evento</span>
              </CardTitle>
              <CardDescription>
                Aggiorna i dettagli del tuo evento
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
                    eventId={id}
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
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="locationAddress">Indirizzo *</Label>
                      <AddressAutocomplete
                        value={formData.locationAddress}
                        onChange={(address) => setFormData(prev => ({ ...prev, locationAddress: address }))}
                        onLocationNameChange={(locationName) => {
                          // Auto-fill location name if empty
                          setFormData(prev => ({ 
                            ...prev, 
                            locationName: prev.locationName || locationName 
                          }))
                        }}
                        onLocationDetailsChange={(details) => {
                          // Real-time sync with Google Maps data
                          setFormData(prev => ({
                            ...prev,
                            locationCity: details.city,
                            locationCoordinates: details.coordinates,
                            // Auto-fill location name if empty
                            locationName: prev.locationName || details.locationName
                          }))
                        }}
                        placeholder="Inserisci l'indirizzo completo"
                        enableRealtimeSync={true}
                        locationName={formData.locationName}
                      />
                    </div>
                    {formData.locationCity && (
                      <p className="text-xs text-muted-foreground">
                        📍 Città rilevata: <span className="font-medium">{formData.locationCity}</span>
                      </p>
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
                        id="enableGroupChat"
                        checked={formData.enableGroupChat}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, enableGroupChat: Boolean(checked) }))}
                      />
                      <div>
                        <Label htmlFor="enableGroupChat" className="text-sm font-medium">
                          Attiva chat di gruppo
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          Permetti ai partecipanti confermati di chattare tra loro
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
                    onClick={() => navigate(`/evento/${id}`)}
                  >
                    Annulla
                  </Button>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-gradient-hero hover:shadow-elegant"
                  >
                    {submitting ? 'Salvataggio...' : 'Salva Modifiche'}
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

export default EditEvent;