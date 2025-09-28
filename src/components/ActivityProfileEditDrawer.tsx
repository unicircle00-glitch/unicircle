import { useState, useEffect, useRef } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { MapPin, Save, X, Check } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AddressAutocomplete } from "@/components/AddressAutocomplete";
import { loadGoogleMaps } from "@/lib/google-maps";

interface ActivityProfileEditDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCompleted: () => void;
  focusOnAddress?: boolean;
}

export const ActivityProfileEditDrawer = ({
  open,
  onOpenChange,
  onCompleted,
  focusOnAddress = false
}: ActivityProfileEditDrawerProps) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({
    activity_name: '',
    activity_description: '',
    activity_category: '',
    address_street: '',
    address_number: '',
    address_city: '',
    full_address: '',
    contact_phone: '',
    contact_email: '',
    website: '',
    address_coordinates: null as { lat: number; lng: number } | null
  });
  
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  // Load profile data
  useEffect(() => {
    if (open && user) {
      loadProfile();
    }
  }, [open, user]);

  // Initialize map when coordinates are available
  useEffect(() => {
    const initMap = async () => {
      if (profile.address_coordinates && mapContainerRef.current && open) {
        try {
          await loadGoogleMaps(['places']);
          initializeMap();
        } catch (error) {
          console.error('Error loading Google Maps:', error);
        }
      }
    };
    
    initMap();
  }, [profile.address_coordinates, open]);

  const loadProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;

      if (data) {
        setProfile({
          activity_name: data.activity_name || '',
          activity_description: data.activity_description || '',
          activity_category: data.activity_category || '',
          address_street: data.address_street || '',
          address_number: data.address_number || '',
          address_city: data.address_city || '',
          full_address: data.full_address || '',
          contact_phone: data.contact_phone || '',
          contact_email: data.contact_email || '',
          website: data.website || '',
          address_coordinates: data.address_coordinates ? 
            (typeof data.address_coordinates === 'object' && data.address_coordinates !== null && 
             'lat' in data.address_coordinates && 'lng' in data.address_coordinates
             ? data.address_coordinates as { lat: number; lng: number }
             : null) : null
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      toast.error('Errore nel caricamento del profilo');
    }
  };

  const initializeMap = () => {
    if (!profile.address_coordinates || !mapContainerRef.current) return;

    const { lat, lng } = profile.address_coordinates;
    
    mapRef.current = new google.maps.Map(mapContainerRef.current, {
      center: { lat, lng },
      zoom: 16,
      mapTypeId: 'roadmap',
      styles: [
        {
          featureType: 'poi',
          elementType: 'labels',
          stylers: [{ visibility: 'off' }]
        }
      ]
    });

    markerRef.current = new google.maps.Marker({
      position: { lat, lng },
      map: mapRef.current,
      draggable: true,
      title: 'Posizione attività'
    });

    // Handle marker drag
    markerRef.current.addListener('dragend', (event: google.maps.MapMouseEvent) => {
      if (event.latLng) {
        const newLat = event.latLng.lat();
        const newLng = event.latLng.lng();
        
        setProfile(prev => ({
          ...prev,
          address_coordinates: { lat: newLat, lng: newLng }
        }));
        
        toast.info('📍 Posizione aggiornata. Ricorda di salvare!');
      }
    });
  };

  const handleAddressSelect = (details: any) => {
    setProfile(prev => ({
      ...prev,
      full_address: details.address,
      address_street: details.addressComponents?.street || '',
      address_number: details.addressComponents?.streetNumber || '',
      address_city: details.addressComponents?.city || '',
      address_coordinates: details.coordinates
    }));
  };

  const handleSave = async () => {
    if (!user) return;

    // Validate required fields
    if (!profile.activity_name.trim()) {
      toast.error('Nome attività è obbligatorio');
      return;
    }

    if (!profile.full_address.trim()) {
      toast.error('Indirizzo completo è obbligatorio');
      return;
    }

    if (!profile.address_coordinates) {
      toast.error('Coordinate GPS sono obbligatorie. Seleziona un indirizzo dalla lista.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          activity_name: profile.activity_name.trim(),
          activity_description: profile.activity_description.trim(),
          activity_category: profile.activity_category.trim(),
          address_street: profile.address_street.trim(),
          address_number: profile.address_number.trim(),
          address_city: profile.address_city.trim(),
          full_address: profile.full_address.trim(),
          contact_phone: profile.contact_phone.trim(),
          contact_email: profile.contact_email.trim(),
          website: profile.website.trim(),
          address_coordinates: profile.address_coordinates,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (error) throw error;

      toast.success('✅ Profilo aggiornato con successo!');
      onCompleted();
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Errore nell\'aggiornamento del profilo');
    } finally {
      setLoading(false);
    }
  };

  const isAddressComplete = profile.full_address && profile.address_coordinates;
  const canSave = profile.activity_name.trim() && isAddressComplete;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            Completa profilo attività
          </SheetTitle>
          <SheetDescription>
            Completa le informazioni della sede per poter approvare eventi
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 mt-6">
          {/* Activity Name */}
          <div className="space-y-2">
            <Label htmlFor="activity_name">Nome attività *</Label>
            <Input
              id="activity_name"
              value={profile.activity_name}
              onChange={(e) => setProfile(prev => ({ ...prev, activity_name: e.target.value }))}
              placeholder="es. Bar Centrale, Libreria Mondadori..."
            />
          </div>

          {/* Address Section - Highlighted if focusOnAddress */}
          <Card className={`p-4 space-y-4 ${focusOnAddress ? 'border-primary bg-primary/5' : ''}`}>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              <Label className="font-semibold">Indirizzo sede *</Label>
              {focusOnAddress && (
                <div className="ml-auto">
                  <div className="px-2 py-1 bg-primary text-primary-foreground text-xs rounded-full">
                    Richiesto per approvazione
                  </div>
                </div>
              )}
            </div>

            <AddressAutocomplete
              value={profile.full_address}
              onChange={(address) => setProfile(prev => ({ ...prev, full_address: address }))}
              onLocationDetailsChange={handleAddressSelect}
              placeholder="Inizia a digitare l'indirizzo..."
            />

            {profile.address_coordinates && (
              <div className="space-y-2">
                <Label>Posizione sulla mappa (trascinabile)</Label>
                <div 
                  ref={mapContainerRef}
                  className="w-full h-48 bg-muted rounded-lg border"
                />
                <p className="text-xs text-muted-foreground">
                  📍 Trascina il marker per regolare la posizione esatta
                </p>
              </div>
            )}

            {isAddressComplete && (
              <div className="flex items-center gap-2 text-sm text-green-600">
                <Check className="h-4 w-4" />
                Indirizzo completo e geolocalizzato
              </div>
            )}
          </Card>

          {/* Other fields */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="activity_description">Descrizione</Label>
              <Textarea
                id="activity_description"
                value={profile.activity_description}
                onChange={(e) => setProfile(prev => ({ ...prev, activity_description: e.target.value }))}
                placeholder="Descrivi brevemente la tua attività..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contact_phone">Telefono</Label>
                <Input
                  id="contact_phone"
                  value={profile.contact_phone}
                  onChange={(e) => setProfile(prev => ({ ...prev, contact_phone: e.target.value }))}
                  placeholder="+39 123 456 7890"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact_email">Email</Label>
                <Input
                  id="contact_email"
                  type="email"
                  value={profile.contact_email}
                  onChange={(e) => setProfile(prev => ({ ...prev, contact_email: e.target.value }))}
                  placeholder="info@esempio.it"
                />
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 pt-4 border-t">
            <Button 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              <X className="h-4 w-4 mr-2" />
              Annulla
            </Button>
            <Button 
              onClick={handleSave}
              disabled={!canSave || loading}
              className="flex-1"
            >
              <Save className="h-4 w-4 mr-2" />
              {loading ? 'Salvataggio...' : 'Salva e approva'}
            </Button>
          </div>

          {!canSave && (
            <div className="text-sm text-orange-600 bg-orange-50 p-3 rounded-lg border border-orange-200">
              ⚠️ Completa nome attività e indirizzo completo per procedere
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
