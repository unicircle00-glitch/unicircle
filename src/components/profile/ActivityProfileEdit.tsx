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

import { OpeningHoursManager } from '@/components/OpeningHours/OpeningHoursManager';
import { OpeningHoursDisplay } from '@/components/OpeningHours/OpeningHoursDisplay';
import { OpeningHoursTestButton } from '@/components/OpeningHoursTestButton';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

interface ActivityProfileEditProps {
  profile: any;
  editMode: boolean;
  setEditMode: (mode: boolean) => void;
  onProfileUpdate: () => void;
}

const activityCategories = [
  'Bar/Pub', 'Ristorante', 'Pizzeria', 'Caffetteria',
  'Palestra/Fitness', 'Centro Sportivo', 'Piscina',
  'Biblioteca', 'Coworking', 'Aula Studio',
  'Discoteca/Club', 'Locale Notturno', 'Eventi',
  'Negozio', 'Libreria', 'Cartoleria',
  'Servizi Online', 'Piattaforma Digitale', 'App/Software',
  'Altro'
];

const weekDays = [
  { key: 'monday', label: 'Lunedì' },
  { key: 'tuesday', label: 'Martedì' },
  { key: 'wednesday', label: 'Mercoledì' },
  { key: 'thursday', label: 'Giovedì' },
  { key: 'friday', label: 'Venerdì' },
  { key: 'saturday', label: 'Sabato' },
  { key: 'sunday', label: 'Domenica' }
];

export const ActivityProfileEdit = ({ profile, editMode, setEditMode, onProfileUpdate }: ActivityProfileEditProps) => {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);

  // Form fields
  const [activityName, setActivityName] = useState('');
  const [activityDescription, setActivityDescription] = useState('');
  const [activityCategory, setActivityCategory] = useState('');
  const [activityType, setActivityType] = useState<'physical' | 'online'>('physical');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  
  // Physical activity fields
  const [fullAddress, setFullAddress] = useState('');
  const [addressCoordinates, setAddressCoordinates] = useState<any>(null);
  const [addressCity, setAddressCity] = useState('');
  
  // Social links
  const [socialLinks, setSocialLinks] = useState<any>({});
  const [newSocialPlatform, setNewSocialPlatform] = useState('');
  const [newSocialUrl, setNewSocialUrl] = useState('');
  
  // Opening hours for physical activities
  const [openingHours, setOpeningHours] = useState<any>({});

  // Initialize form data
  useEffect(() => {
    if (profile) {
      setActivityName(profile.activity_name || '');
      setActivityDescription(profile.activity_description || '');
      setActivityCategory(profile.activity_category || '');
      setActivityType(profile.activity_type || 'physical');
      setContactEmail(profile.contact_email || '');
      setContactPhone(profile.contact_phone || '');
      setWebsite(profile.website || '');
      setAvatarUrl(profile.avatar_url || '');
      setFullAddress(profile.full_address || '');
      setAddressCoordinates(profile.address_coordinates || null);
      setAddressCity(profile.address_city || '');
      
      // Parse social links
      if (profile.social_links) {
        try {
          const links = typeof profile.social_links === 'string' 
            ? JSON.parse(profile.social_links) 
            : profile.social_links;
          setSocialLinks(links);
        } catch (e) {
          console.error('Error parsing social links:', e);
        }
      }
      
      // Parse opening hours
      if (profile.opening_hours) {
        try {
          const hours = typeof profile.opening_hours === 'string'
            ? JSON.parse(profile.opening_hours)
            : profile.opening_hours;
          console.log('🕒 Loaded opening hours:', hours); // Debug log
          setOpeningHours(hours);
        } catch (e) {
          console.error('❌ Error parsing opening hours:', e);
        }
      }
    }
  }, [profile]);

  const handleLocationDetails = (details: any) => {
    setAddressCoordinates(details.coordinates);
    setAddressCity(details.city);
  };

  const addSocialLink = () => {
    if (newSocialPlatform.trim() && newSocialUrl.trim()) {
      setSocialLinks({
        ...socialLinks,
        [newSocialPlatform.toLowerCase()]: newSocialUrl
      });
      setNewSocialPlatform('');
      setNewSocialUrl('');
    }
  };

  const removeSocialLink = (platform: string) => {
    const updated = { ...socialLinks };
    delete updated[platform];
    setSocialLinks(updated);
  };

  const handleSave = async () => {
    if (!user) return;

    // Validation
    if (!activityName || !activityCategory || !contactEmail) {
      toast.error('Compila tutti i campi obbligatori');
      return;
    }

    if (activityType === 'physical') {
      if (!fullAddress || !contactPhone) {
        toast.error('Per attività fisiche sono richiesti indirizzo e telefono');
        return;
      }
    } else {
      if (!website) {
        toast.error('Per attività online è richiesto il sito web');
        return;
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(contactEmail)) {
      toast.error('Inserisci un indirizzo email valido');
      return;
    }

    setSaving(true);
    try {
      console.log('🔧 Saving opening hours:', openingHours); // Debug log
      
      const updateData: any = {
        activity_name: activityName,
        activity_description: activityDescription,
        activity_category: activityCategory,
        activity_type: activityType,
        contact_email: contactEmail,
        website: website,
        avatar_url: avatarUrl,
        social_links: JSON.stringify(socialLinks),
        updated_at: new Date().toISOString()
      };

      if (activityType === 'physical') {
        updateData.full_address = fullAddress;
        updateData.address_coordinates = addressCoordinates;
        updateData.address_city = addressCity;
        updateData.contact_phone = contactPhone;
        updateData.opening_hours = JSON.stringify(openingHours);
        console.log('📝 Serialized opening hours:', JSON.stringify(openingHours)); // Debug log
      } else {
        // Clear physical-only fields for online activities
        updateData.full_address = null;
        updateData.address_coordinates = null;
        updateData.address_city = null;
        updateData.contact_phone = null;
        updateData.opening_hours = null;
      }

      console.log('📤 Update data:', updateData); // Debug log

      const { error, data } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('user_id', user.id)
        .select();

      if (error) {
        console.error('❌ Supabase update error:', error);
        throw error;
      }

      console.log('✅ Profile updated successfully, new data:', data); // Debug log

      toast.success('Profilo attività aggiornato con successo!');
      setEditMode(false);
      onProfileUpdate();
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Errore nell\'aggiornamento del profilo');
    } finally {
      setSaving(false);
    }
  };

  const handleProfileImageUpload = (imageUrl: string) => {
    setAvatarUrl(imageUrl);
  };

  const handleProfileImageError = (error: string) => {
    toast.error('Errore durante il caricamento dell\'immagine: ' + error);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          Profilo Attività
          <Badge variant="secondary" className="bg-primary/10 text-primary">
            {activityType === 'physical' ? 'Attività Fisica' : 'Attività Online'}
          </Badge>
        </CardTitle>
        <Button
          variant={editMode ? "outline" : "default"}
          onClick={editMode ? () => setEditMode(false) : () => setEditMode(true)}
          className="flex items-center gap-2"
        >
          {editMode ? <X className="w-4 h-4" /> : <Edit className="w-4 h-4" />}
          {editMode ? 'Annulla' : 'Modifica'}
        </Button>
      </CardHeader>
      
      <CardContent className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            {/* Nome attività */}
            <div>
              <Label htmlFor="activityName">Nome attività *</Label>
              <Input
                id="activityName"
                value={activityName}
                onChange={(e) => setActivityName(e.target.value)}
                disabled={!editMode}
                className={!editMode ? "bg-muted" : ""}
                placeholder="Nome della tua attività"
              />
            </div>

            {/* Categoria */}
            <div>
              <Label>Categoria *</Label>
              {editMode ? (
                <Select value={activityCategory} onValueChange={setActivityCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleziona categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {activityCategories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  value={activityCategory}
                  disabled
                  className="bg-muted"
                />
              )}
            </div>

            {/* Tipo attività */}
            {editMode && (
              <div>
                <Label>Tipo Attività</Label>
                <Select value={activityType} onValueChange={(value: 'physical' | 'online') => setActivityType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="physical">Attività Fisica</SelectItem>
                    <SelectItem value="online">Attività Online</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {/* Logo */}
            <div>
              <Label>Logo/Immagine profilo attività *</Label>
              <div className="mt-2">
                {editMode ? (
                  <ProfileImageUpload
                    currentImageUrl={avatarUrl}
                    onUploadComplete={handleProfileImageUpload}
                    onUploadError={handleProfileImageError}
                    disabled={saving}
                    size="md"
                    showProgress={true}
                  />
                ) : (
                  avatarUrl && (
                    <img
                      src={avatarUrl}
                      alt="Logo attività"
                      className="w-16 h-16 rounded object-cover border-2 border-primary/20"
                    />
                  )
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Descrizione */}
        <div>
          <Label htmlFor="activityDescription">Descrizione</Label>
          <Textarea
            id="activityDescription"
            value={activityDescription}
            onChange={(e) => setActivityDescription(e.target.value)}
            disabled={!editMode}
            className={!editMode ? "bg-muted" : ""}
            placeholder="Descrivi la tua attività..."
            rows={3}
          />
        </div>

        {/* Indirizzo fisico (solo per attività fisiche) */}
        {activityType === 'physical' && (
          <div>
            <Label>Indirizzo fisico *</Label>
            {editMode ? (
              <AddressAutocomplete
                value={fullAddress}
                onChange={setFullAddress}
                onLocationDetailsChange={handleLocationDetails}
                placeholder="Inserisci l'indirizzo completo..."
              />
            ) : (
              <Input
                value={fullAddress}
                disabled
                className="bg-muted"
              />
            )}
          </div>
        )}

        {/* Contatti */}
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="contactEmail">Email di contatto ufficiale *</Label>
            <Input
              id="contactEmail"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              disabled={!editMode}
              className={!editMode ? "bg-muted" : ""}
              placeholder="contatti@tuaattivita.it"
            />
          </div>

          {activityType === 'physical' && (
            <div>
              <Label htmlFor="contactPhone">Telefono *</Label>
              <Input
                id="contactPhone"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                disabled={!editMode}
                className={!editMode ? "bg-muted" : ""}
                placeholder="+39 123 456 7890"
              />
            </div>
          )}
        </div>

        {/* Sito web */}
        <div>
          <Label htmlFor="website">
            {activityType === 'online' ? 'Sito ufficiale/link principale *' : 'Sito web'}
          </Label>
          <Input
            id="website"
            type="url"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            disabled={!editMode}
            className={!editMode ? "bg-muted" : ""}
            placeholder="https://www.tuaattivita.it"
          />
        </div>

        {/* Link social */}
        <div>
          <Label>Link social/contatti</Label>
          {editMode && (
            <div className="flex gap-2 mt-2">
              <Input
                placeholder="Piattaforma (es. instagram)"
                value={newSocialPlatform}
                onChange={(e) => setNewSocialPlatform(e.target.value)}
                className="flex-1"
              />
              <Input
                placeholder="URL del profilo"
                value={newSocialUrl}
                onChange={(e) => setNewSocialUrl(e.target.value)}
                className="flex-1"
              />
              <Button type="button" onClick={addSocialLink} variant="outline">
                <Plus className="w-4 h-4 mr-1" />
                Aggiungi
              </Button>
            </div>
          )}
          
          {Object.entries(socialLinks).length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {Object.entries(socialLinks).map(([platform, url]) => (
                <div key={platform} className="flex items-center bg-secondary text-secondary-foreground px-3 py-1 rounded-full text-sm">
                  <span className="capitalize">{platform}</span>: {String(url)}
                  {editMode && (
                    <button
                      type="button"
                      onClick={() => removeSocialLink(platform)}
                      className="ml-2 hover:text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Orari di apertura (solo per attività fisiche) */}
        {activityType === 'physical' && editMode && (
          <OpeningHoursManager 
            initialHours={openingHours}
            onChange={setOpeningHours}
          />
        )}

        {/* Visualizzazione orari di apertura */}
        {activityType === 'physical' && !editMode && (
          <OpeningHoursDisplay openingHours={openingHours} />
        )}

        {editMode && (
          <div className="flex gap-2 pt-4">
            <Button 
              onClick={handleSave} 
              disabled={saving}
              className="flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando...' : 'Salva Modifiche'}
            </Button>
          </div>
        )}

        {/* Debug Test Button */}
        <div className="pt-4 border-t">
          <OpeningHoursTestButton />
        </div>
      </CardContent>
    </Card>
  );
};