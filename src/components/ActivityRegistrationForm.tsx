import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { X, Upload, Check } from 'lucide-react';
import { CityAutocomplete } from '@/components/CityAutocomplete';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';
import { type City } from '@/hooks/useCitiesAutocomplete';
import ProfileImageUpload from '@/components/ProfileImageUpload';

interface ActivityRegistrationFormProps {
  activitySubtype: 'physical' | 'online';
  setActivitySubtype: (type: 'physical' | 'online') => void;
  activityName: string;
  setActivityName: (name: string) => void;
  activityNameAvailable: boolean | null;
  checkActivityNameAvailability: (name: string) => Promise<boolean | null>;
  activityCategory: string;
  setActivityCategory: (category: string) => void;
  activityDescription: string;
  setActivityDescription: (description: string) => void;
  fullAddress: string;
  setFullAddress: (address: string) => void;
  addressCoordinates: { lat: number; lng: number } | null;
  setAddressCoordinates: (coords: { lat: number; lng: number } | null) => void;
  addressCity: string;
  setAddressCity: (city: string) => void;
  contactEmail: string;
  setContactEmail: (email: string) => void;
  contactPhone: string;
  setContactPhone: (phone: string) => void;
  website: string;
  setWebsite: (website: string) => void;
  socialLinks: {
    instagram: string;
    facebook: string;
    tiktok: string;
    linkedin: string;
  };
  setSocialLinks: (links: any) => void;
  profileImagePreview: string;
  onProfileImageUpload: (imageUrl: string) => void;
  onProfileImageError: (error: string) => void;
  disabled: boolean;
}

const activityCategories = [
  'Bar',
  'Ristorante', 
  'Pizzeria',
  'Pub/Birreria',
  'Club/Discoteca',
  'Palestra/Fitness',
  'Club Sportivo',
  'Centro Studi',
  'Biblioteca',
  'Coworking',
  'Negozio',
  'Servizi Universitari',
  'Altro'
];

const onlineActivityCategories = [
  'Formazione e Corsi',
  'Intrattenimento',
  'Sport Digitale', 
  'Servizi Online',
  'Community e Forum',
  'E-commerce',
  'Consulenza',
  'Tecnologia',
  'Arte e Creatività',
  'Benessere',
  'Finanza',
  'Altro'
];

export default function ActivityRegistrationForm({
  activitySubtype,
  setActivitySubtype,
  activityName,
  setActivityName,
  activityNameAvailable,
  checkActivityNameAvailability,
  activityCategory,
  setActivityCategory,
  activityDescription,
  setActivityDescription,
  fullAddress,
  setFullAddress,
  addressCoordinates,
  setAddressCoordinates,
  addressCity,
  setAddressCity,
  contactEmail,
  setContactEmail,
  contactPhone,
  setContactPhone,
  website,
  setWebsite,
  socialLinks,
  setSocialLinks,
  profileImagePreview,
  onProfileImageUpload,
  onProfileImageError,
  disabled
}: ActivityRegistrationFormProps) {
  return (
    <>
      {/* Activity Type Selection */}
      <div className="space-y-4">
        <Label className="text-base font-medium">Tipo di Attività</Label>
        <RadioGroup
          value={activitySubtype}
          onValueChange={(value: 'physical' | 'online') => setActivitySubtype(value)}
          className="grid grid-cols-1 gap-4"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="physical" id="physical" />
            <Label htmlFor="physical">Attività Fisica (Locale, Bar, Palestra, ecc.)</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="online" id="online" />
            <Label htmlFor="online">Attività Online (Piattaforma, Servizi digitali, ecc.)</Label>
          </div>
        </RadioGroup>
      </div>

      {/* Activity Logo Upload - Required */}
      <div className="space-y-2">
        <Label>Logo dell'attività *</Label>
        <ProfileImageUpload
          currentImageUrl={profileImagePreview}
          onUploadComplete={onProfileImageUpload}
          onUploadError={onProfileImageError}
          disabled={disabled}
          size="md"
          showProgress={true}
        />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Activity Name with availability check */}
        <div className="space-y-2">
          <Label htmlFor="activityName">Nome attività *</Label>
          <div className="relative">
            <Input
              id="activityName"
              type="text"
              value={activityName}
              onChange={(e) => {
                setActivityName(e.target.value);
                checkActivityNameAvailability(e.target.value);
              }}
              required
              placeholder={activitySubtype === 'physical' ? "Es. Bar Centrale" : "Es. Piattaforma Formazione"}
              minLength={2}
            />
            {activityName.length >= 2 && activityNameAvailable !== null && (
              <div className="absolute right-2 top-2">
                {activityNameAvailable ? (
                  <Check className="w-5 h-5 text-green-500" />
                ) : (
                  <X className="w-5 h-5 text-red-500" />
                )}
              </div>
            )}
          </div>
          {activityName.length >= 2 && activityNameAvailable === false && (
            <p className="text-sm text-red-500">Nome attività non disponibile</p>
          )}
          {activityName.length >= 2 && activityNameAvailable === true && (
            <p className="text-sm text-green-500">Nome attività disponibile!</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="activityCategory">Categoria *</Label>
          <select
            id="activityCategory"
            value={activityCategory}
            onChange={(e) => setActivityCategory(e.target.value)}
            required
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <option value="">Seleziona categoria...</option>
            {(activitySubtype === 'physical' ? activityCategories : onlineActivityCategories).map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Conditional Fields based on Activity Type */}
      {activitySubtype === 'physical' ? (
        <>
          {/* Physical Activity Fields */}
          {/* Address with Google Maps Integration */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullAddress">Indirizzo completo *</Label>
              <AddressAutocomplete
                value={fullAddress}
                onChange={(address: string) => {
                  setFullAddress(address);
                }}
                onLocationDetailsChange={(details) => {
                  if (details) {
                    setAddressCoordinates({
                      lat: details.coordinates.lat,
                      lng: details.coordinates.lng
                    });
                    setAddressCity(details.city);
                  } else {
                    setAddressCoordinates(null);
                    setAddressCity('');
                  }
                }}
                placeholder="Es. Via Roma 123, Milano"
                enableRealtimeSync={true}
              />
              {addressCoordinates && (
                <p className="text-xs text-muted-foreground">
                  📍 Posizione confermata su Google Maps ({addressCoordinates.lat.toFixed(6)}, {addressCoordinates.lng.toFixed(6)})
                </p>
              )}
            </div>
          </div>

          {/* Contact Information for Physical */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contactEmail">Email di contatto *</Label>
              <Input
                id="contactEmail"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                required
                placeholder="info@attivita.it"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contactPhone">Telefono *</Label>
              <Input
                id="contactPhone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                required
                placeholder="Es. +39 123 456 7890"
              />
            </div>
          </div>

          {/* Website (optional for physical) and Description */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="website">Sito web (opzionale)</Label>
              <Input
                id="website"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://www.attivita.it"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="activityDescription">Descrizione (opzionale)</Label>
              <Textarea
                id="activityDescription"
                value={activityDescription}
                onChange={(e) => setActivityDescription(e.target.value)}
                placeholder="Breve descrizione dell'attività (2-3 frasi)"
                rows={2}
                maxLength={300}
              />
              <p className="text-xs text-muted-foreground text-right">{activityDescription.length}/300</p>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Online Activity Fields */}
          {/* Description is required for online activities */}
          <div className="space-y-2">
            <Label htmlFor="activityDescription">Descrizione attività *</Label>
            <Textarea
              id="activityDescription"
              value={activityDescription}
              onChange={(e) => setActivityDescription(e.target.value)}
              placeholder="Descrivi la tua attività online, i servizi offerti e il target di riferimento"
              rows={3}
              maxLength={500}
              required
            />
            <p className="text-xs text-muted-foreground text-right">{activityDescription.length}/500</p>
          </div>

          {/* Website is required for online activities */}
          <div className="space-y-2">
            <Label htmlFor="website">Sito web / Link principale *</Label>
            <Input
              id="website"
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              required
              placeholder="https://www.tuaattivita.com"
            />
          </div>

          {/* Email is required for online activities */}
          <div className="space-y-2">
            <Label htmlFor="contactEmail">Email ufficiale *</Label>
            <Input
              id="contactEmail"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              required
              placeholder="info@attivitaonline.com"
            />
          </div>
        </>
      )}

      {/* Common Fields for Both Types */}
      {/* Social Links */}
      <div className="space-y-4">
        <Label className="text-base font-medium">Link Social (opzionali)</Label>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="instagram">Instagram</Label>
            <Input
              id="instagram"
              type="text"
              value={socialLinks.instagram}
              onChange={(e) => setSocialLinks(prev => ({ ...prev, instagram: e.target.value }))}
              placeholder="@nome_attivita"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="facebook">Facebook</Label>
            <Input
              id="facebook"
              type="text"
              value={socialLinks.facebook}
              onChange={(e) => setSocialLinks(prev => ({ ...prev, facebook: e.target.value }))}
              placeholder="facebook.com/attivita"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tiktok">TikTok</Label>
            <Input
              id="tiktok"
              type="text"
              value={socialLinks.tiktok}
              onChange={(e) => setSocialLinks(prev => ({ ...prev, tiktok: e.target.value }))}
              placeholder="@attivita_tiktok"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="linkedin">LinkedIn</Label>
            <Input
              id="linkedin"
              type="text"
              value={socialLinks.linkedin}
              onChange={(e) => setSocialLinks(prev => ({ ...prev, linkedin: e.target.value }))}
              placeholder="linkedin.com/company/attivita"
            />
          </div>
        </div>
      </div>
    </>
  );
}