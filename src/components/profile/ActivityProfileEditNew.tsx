import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Edit, Save, Plus, Clock } from 'lucide-react';
import AddressAutocomplete from '@/components/AddressAutocomplete';
import ProfileImageUpload from '@/components/ProfileImageUpload';
import { NewOpeningHoursManager } from '@/components/OpeningHours/NewOpeningHoursManager';
import { NewOpeningHoursDisplay } from '@/components/OpeningHours/NewOpeningHoursDisplay';
import { useOrganizationOpeningHours } from '@/hooks/useOrganizationOpeningHours';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { useActivityAddressSync } from '@/hooks/useActivityAddressSync';
interface ActivityProfileEditProps {
  profile: any;
  editMode: boolean;
  setEditMode: (mode: boolean) => void;
  onProfileUpdate: () => void;
}
const activityCategories = ['Bar/Pub', 'Ristorante', 'Pizzeria', 'Caffetteria', 'Palestra/Fitness', 'Centro Sportivo', 'Piscina', 'Biblioteca', 'Coworking', 'Aula Studio', 'Discoteca/Club', 'Locale Notturno', 'Eventi', 'Negozio', 'Libreria', 'Cartoleria', 'Servizi Online', 'Piattaforma Digitale', 'App/Software', 'Altro'];
export const ActivityProfileEdit = ({
  profile,
  editMode,
  setEditMode,
  onProfileUpdate
}: ActivityProfileEditProps) => {
  const {
    user
  } = useAuth();
  const {
    syncEventsWithActivityAddress,
    isUpdating
  } = useActivityAddressSync();
  const [saving, setSaving] = useState(false);

  // Activity details
  const [activityName, setActivityName] = useState('');
  const [activityDescription, setActivityDescription] = useState('');
  const [activityCategory, setActivityCategory] = useState('');
  const [activityType, setActivityType] = useState('physical');

  // Address for physical activities
  const [addressStreet, setAddressStreet] = useState('');
  const [addressNumber, setAddressNumber] = useState('');
  const [addressCity, setAddressCity] = useState('');
  const [addressCoordinates, setAddressCoordinates] = useState(null);
  const [fullAddress, setFullAddress] = useState('');
  const [city, setCity] = useState('');

  // Contact info
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [website, setWebsite] = useState('');

  // Social links
  const [socialLinks, setSocialLinks] = useState([]);

  // Opening hours management
  const {
    openingHours,
    loading: hoursLoading,
    saveOpeningHours
  } = useOrganizationOpeningHours(profile?.user_id);
  const [currentOpeningHours, setCurrentOpeningHours] = useState([]);

  // Load data from profile when component mounts or profile changes
  useEffect(() => {
    if (profile) {
      console.log('📋 Initializing activity profile form with:', profile);
      setActivityName(profile.activity_name || '');
      setActivityDescription(profile.activity_description || '');
      setActivityCategory(profile.activity_category || '');
      setActivityType(profile.activity_type || 'physical');
      setAddressStreet(profile.address_street || '');
      setAddressNumber(profile.address_number || '');
      setAddressCity(profile.address_city || '');
      setFullAddress(profile.full_address || '');
      setCity(profile.city || profile.address_city || '');
      setAddressCoordinates(profile.address_coordinates || null);
      setContactEmail(profile.contact_email || '');
      setContactPhone(profile.contact_phone || '');
      setWebsite(profile.website || '');

      // Parse social links
      let parsedSocialLinks = [];
      if (profile.social_links) {
        try {
          if (typeof profile.social_links === 'string') {
            parsedSocialLinks = JSON.parse(profile.social_links);
          } else if (Array.isArray(profile.social_links)) {
            parsedSocialLinks = profile.social_links;
          } else if (typeof profile.social_links === 'object') {
            parsedSocialLinks = Object.entries(profile.social_links).map(([platform, url]) => ({
              platform,
              url
            }));
          }
        } catch (error) {
          console.error('Error parsing social links:', error);
          parsedSocialLinks = [];
        }
      }
      setSocialLinks(parsedSocialLinks);
    }
  }, [profile]);
  const handleLocationDetails = (details: any) => {
    console.log('📍 Location details received:', details);
    setAddressCoordinates(details.coordinates);
    if (details.addressComponents?.city) {
      setAddressCity(details.addressComponents.city);
    }
    if (details.addressComponents?.street) {
      setAddressStreet(details.addressComponents.street);
    }
    if (details.addressComponents?.streetNumber) {
      setAddressNumber(details.addressComponents.streetNumber);
    }
  };
  const addSocialLink = () => {
    if (Array.isArray(socialLinks)) {
      setSocialLinks([...socialLinks, {
        platform: '',
        url: ''
      }]);
    } else {
      setSocialLinks([{
        platform: '',
        url: ''
      }]);
    }
  };
  const removeSocialLink = index => {
    if (Array.isArray(socialLinks)) {
      setSocialLinks(socialLinks.filter((_, i) => i !== index));
    }
  };
  const handleSave = async () => {
    try {
      setSaving(true);
      console.log('💾 Saving activity profile...');
      if (!activityName?.trim()) {
        toast.error("Il nome dell'attività è obbligatorio");
        return;
      }
      if (activityType === 'physical' && !addressCity?.trim()) {
        toast.error("La città è obbligatoria per le attività fisiche");
        return;
      }
      if (activityType === 'online' && !website?.trim()) {
        toast.error("Il sito web è obbligatorio per le attività online");
        return;
      }

      // Save opening hours first if they exist
      if (currentOpeningHours.length > 0) {
        console.log('💾 Saving opening hours:', currentOpeningHours);
        await saveOpeningHours(currentOpeningHours);
      }

      // Get old address data for comparison
      const oldAddress = profile.full_address;
      const oldCoordinates = profile.address_coordinates;
      const updateData = {
        activity_name: activityName?.trim(),
        activity_description: activityDescription?.trim() || null,
        activity_category: activityCategory || null,
        activity_type: activityType,
        full_address: activityType === 'physical' ? fullAddress?.trim() || null : null,
        address_street: activityType === 'physical' ? addressStreet?.trim() || null : null,
        address_number: activityType === 'physical' ? addressNumber?.trim() || null : null,
        address_city: activityType === 'physical' ? city?.trim() || addressCity?.trim() || null : null,
        address_coordinates: activityType === 'physical' ? addressCoordinates : null,
        contact_email: contactEmail?.trim() || null,
        contact_phone: contactPhone?.trim() || null,
        website: website?.trim() || null,
        social_links: Array.isArray(socialLinks) && socialLinks.length > 0 ? JSON.stringify(socialLinks) : null,
        updated_at: new Date().toISOString()
      };
      console.log('📤 Update data:', updateData);
      const {
        error
      } = await supabase.from('profiles').update(updateData).eq('user_id', profile.user_id);
      if (error) throw error;

      // Check if address changed and sync events if needed
      const addressChanged = activityType === 'physical' && (oldAddress !== updateData.full_address || JSON.stringify(oldCoordinates) !== JSON.stringify(updateData.address_coordinates));
      if (addressChanged && updateData.full_address && updateData.address_coordinates) {
        console.log('📍 Address changed, syncing events...');
        try {
          await syncEventsWithActivityAddress({
            activityId: profile.user_id,
            oldAddress: oldAddress || undefined,
            newAddress: updateData.full_address,
            newCoordinates: updateData.address_coordinates,
            newFullAddress: updateData.full_address
          });
          toast.success("Profilo e eventi collegati aggiornati con il nuovo indirizzo");
        } catch (syncError) {
          console.error('Error syncing events:', syncError);
          toast.warning("Profilo aggiornato, ma alcuni eventi potrebbero non essere sincronizzati");
        }
      } else {
        toast.success("Profilo attività aggiornato con successo");
      }
      console.log('✅ Activity profile saved successfully');
      setEditMode(false);
      onProfileUpdate();
    } catch (error) {
      console.error('❌ Error saving profile:', error);
      toast.error("Si è verificato un errore durante il salvataggio");
    } finally {
      setSaving(false);
    }
  };
  if (!editMode) {
    return <div className="space-y-6">
        {/* Activity Details Card */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Dettagli Attività</CardTitle>
              <Button onClick={() => setEditMode(true)} variant="outline" size="sm" className="flex items-center gap-2">
                <Edit className="w-4 h-4" />
                Modifica
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Nome Attività</Label>
              <p className="text-base">{profile.activity_name || 'Non specificato'}</p>
            </div>
            
            {profile.activity_description && <div>
                <Label className="text-sm font-medium text-muted-foreground">Descrizione</Label>
                <p className="text-base">{profile.activity_description}</p>
              </div>}

            <div className="flex flex-wrap gap-2">
              {profile.activity_category && <Badge variant="secondary">{profile.activity_category}</Badge>}
              <Badge variant={profile.activity_type === 'physical' ? 'default' : 'outline'}>
                {profile.activity_type === 'physical' ? 'Attività Fisica' : 'Attività Online'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Opening Hours Display */}
        {profile.activity_type === 'physical' && <NewOpeningHoursDisplay organizationId={profile.user_id} openingHours={openingHours} />}
      </div>;
  }
  return <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Modifica Profilo Attività</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Activity Image */}
          <div>
            <Label>Immagine Attività</Label>
            <ProfileImageUpload currentImageUrl={profile.avatar_url} onUploadComplete={imageUrl => {
            console.log('Image uploaded:', imageUrl);
            onProfileUpdate();
          }} onUploadError={error => {
            console.error('Upload error:', error);
            toast.error('Errore durante il caricamento dell\'immagine');
          }} />
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="activityName">Nome Attività *</Label>
              <Input id="activityName" value={activityName} onChange={e => setActivityName(e.target.value)} placeholder="Inserisci il nome dell'attività" />
            </div>

            <div>
              <Label htmlFor="activityCategory">Categoria</Label>
              <Select value={activityCategory} onValueChange={setActivityCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleziona categoria" />
                </SelectTrigger>
                <SelectContent>
                  {activityCategories.map(category => <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Activity Type */}
          <div>
            <Label>Tipo di Attività</Label>
            <div className="flex gap-4 mt-2">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input type="radio" name="activityType" value="physical" checked={activityType === 'physical'} onChange={e => setActivityType(e.target.value)} className="w-4 h-4" />
                <span>Attività Fisica</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input type="radio" name="activityType" value="online" checked={activityType === 'online'} onChange={e => setActivityType(e.target.value)} className="w-4 h-4" />
                <span>Attività Online</span>
              </label>
            </div>
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="activityDescription">Descrizione {activityType === 'online' ? '*' : ''}</Label>
            <Textarea id="activityDescription" value={activityDescription} onChange={e => setActivityDescription(e.target.value)} placeholder="Descrivi la tua attività" rows={4} />
          </div>

          {/* Physical Activity Fields */}
          {activityType === 'physical' && <>
              <div>
                <Label>Indirizzo</Label>
                <AddressAutocomplete value={fullAddress || ''} onChange={address => {
              setFullAddress(address);
            }} onLocationDetailsChange={handleLocationDetails} placeholder="Inserisci l'indirizzo completo (es: Via Roma 12, Milano)" required={true} showValidation={true} enableRealtimeSync={true} />
              </div>

              
            </>}

          {/* Contact Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="contactEmail">Email *</Label>
              <Input id="contactEmail" type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="email@esempio.com" />
            </div>
            <div>
              <Label htmlFor="contactPhone">Telefono</Label>
              <Input id="contactPhone" type="tel" value={contactPhone} onChange={e => setContactPhone(e.target.value)} placeholder="+39 123 456 7890" />
            </div>
          </div>

          {/* Website - Required for online activities */}
          <div>
            <Label htmlFor="website">Sito Web {activityType === 'online' ? '*' : ''}</Label>
            <Input id="website" type="url" value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://www.esempio.com" />
          </div>

          {/* Social Links */}
          <div>
            <Label>Link Social (opzionale)</Label>
            <div className="space-y-2 mt-2">
              {Array.isArray(socialLinks) && socialLinks.map((link, index) => <div key={index} className="flex gap-2">
                  <Select value={link.platform} onValueChange={value => {
                if (Array.isArray(socialLinks)) {
                  const newLinks = [...socialLinks];
                  newLinks[index].platform = value;
                  setSocialLinks(newLinks);
                }
              }}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Piattaforma" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="facebook">Facebook</SelectItem>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input value={link.url} onChange={e => {
                const newLinks = [...(socialLinks || [])];
                newLinks[index].url = e.target.value;
                setSocialLinks(newLinks);
              }} placeholder="https://..." className="flex-1" />
                  <Button type="button" variant="outline" size="sm" onClick={() => removeSocialLink(index)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>)}
              <Button type="button" variant="outline" size="sm" onClick={addSocialLink} className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Aggiungi Link Social
              </Button>
            </div>
          </div>

          {/* Opening Hours for Physical Activities */}
          {activityType === 'physical' && <NewOpeningHoursManager organizationId={profile.user_id} initialHours={openingHours} onChange={setCurrentOpeningHours} />}

          {/* Save Button */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => setEditMode(false)} disabled={saving}>
              Annulla
            </Button>
            <Button onClick={handleSave} disabled={saving || isUpdating} className="flex items-center gap-2">
              <Save className="w-4 h-4" />
              {saving ? 'Salvataggio...' : isUpdating ? 'Sincronizzando eventi...' : 'Salva Modifiche'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>;
};