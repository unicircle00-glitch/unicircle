import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { X, Plus, Edit, Save } from 'lucide-react';
import ProfileImageUpload from '@/components/ProfileImageUpload';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

interface TutorProfileEditProps {
  profile: any;
  editMode: boolean;
  setEditMode: (mode: boolean) => void;
  onProfileUpdate: () => void;
}

const weekDays = [
  { key: 'monday', label: 'Lunedì' },
  { key: 'tuesday', label: 'Martedì' },
  { key: 'wednesday', label: 'Mercoledì' },
  { key: 'thursday', label: 'Giovedì' },
  { key: 'friday', label: 'Venerdì' },
  { key: 'saturday', label: 'Sabato' },
  { key: 'sunday', label: 'Domenica' }
];

export const TutorProfileEdit = ({ profile, editMode, setEditMode, onProfileUpdate }: TutorProfileEditProps) => {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);

  // Base student fields (tutors can also be students)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [university, setUniversity] = useState('');
  const [faculty, setFaculty] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Tutor-specific fields
  const [subjectsTaught, setSubjectsTaught] = useState<string[]>([]);
  const [newSubject, setNewSubject] = useState('');
  const [tutorUniversity, setTutorUniversity] = useState('');
  const [tutorDegree, setTutorDegree] = useState('');
  const [tutorBio, setTutorBio] = useState('');
  const [experienceCertifications, setExperienceCertifications] = useState('');
  const [tutorHourlyRate, setTutorHourlyRate] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [tutorSocialContact, setTutorSocialContact] = useState('');
  const [tutorWebsite, setTutorWebsite] = useState('');
  const [offersOnlineLessons, setOffersOnlineLessons] = useState(false);
  const [isTutorActive, setIsTutorActive] = useState(true);

  // Availability schedule
  const [availabilitySchedule, setAvailabilitySchedule] = useState({
    monday: { available: false, from: '', to: '' },
    tuesday: { available: false, from: '', to: '' },
    wednesday: { available: false, from: '', to: '' },
    thursday: { available: false, from: '', to: '' },
    friday: { available: false, from: '', to: '' },
    saturday: { available: false, from: '', to: '' },
    sunday: { available: false, from: '', to: '' }
  });

  // Initialize form data
  useEffect(() => {
    if (profile) {
      // Base fields
      setFirstName(profile.first_name || '');
      setLastName(profile.last_name || '');
      setNickname(profile.nickname || '');
      setUniversity(profile.university || '');
      setFaculty(profile.faculty || '');
      setAvatarUrl(profile.avatar_url || '');

      // Tutor fields
      setSubjectsTaught(Array.isArray(profile.subjects_taught) ? profile.subjects_taught : []);
      setTutorUniversity(profile.tutor_university || '');
      setTutorDegree(profile.tutor_degree || '');
      setTutorBio(profile.tutor_bio || '');
      setExperienceCertifications(profile.experience_certifications || '');
      setTutorHourlyRate(profile.tutor_hourly_rate ? String(profile.tutor_hourly_rate) : '');
      setPriceRange(profile.price_range || '');
      setTutorSocialContact(profile.tutor_social_contact || '');
      setTutorWebsite(profile.tutor_website || '');
      setOffersOnlineLessons(profile.offers_online_lessons || false);
      setIsTutorActive(profile.is_tutor_active || false);

      // Parse availability schedule
      if (profile.availability_schedule) {
        try {
          const schedule = typeof profile.availability_schedule === 'string'
            ? JSON.parse(profile.availability_schedule)
            : profile.availability_schedule;
          setAvailabilitySchedule({ ...availabilitySchedule, ...schedule });
        } catch (e) {
          console.error('Error parsing availability schedule:', e);
        }
      }
    }
  }, [profile]);

  const addSubject = () => {
    if (newSubject.trim() && !subjectsTaught.includes(newSubject.trim())) {
      setSubjectsTaught([...subjectsTaught, newSubject.trim()]);
      setNewSubject('');
    }
  };

  const removeSubject = (subject: string) => {
    setSubjectsTaught(subjectsTaught.filter(s => s !== subject));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSubject();
    }
  };

  const handleSave = async () => {
    if (!user) return;

    // Validation
    if (!tutorUniversity || !tutorDegree || !tutorBio) {
      toast.error('Compila tutti i campi obbligatori del tutor');
      return;
    }

    if (subjectsTaught.length === 0) {
      toast.error('Aggiungi almeno una materia insegnata');
      return;
    }

    if (!tutorHourlyRate && !priceRange) {
      toast.error('Inserisci il prezzo orario o un range di prezzo');
      return;
    }

    setSaving(true);
    try {
      const updateData = {
        // Base fields (if tutor is also a student)
        first_name: firstName,
        last_name: lastName,
        nickname: nickname,
        university: university,
        faculty: faculty,
        avatar_url: avatarUrl,
        
        // Tutor-specific fields
        subjects_taught: subjectsTaught,
        tutor_university: tutorUniversity,
        tutor_degree: tutorDegree,
        tutor_bio: tutorBio,
        experience_certifications: experienceCertifications,
        tutor_hourly_rate: tutorHourlyRate ? parseFloat(tutorHourlyRate) : null,
        price_range: priceRange || null,
        tutor_social_contact: tutorSocialContact || null,
        tutor_website: tutorWebsite || null,
        offers_online_lessons: offersOnlineLessons,
        is_tutor_active: isTutorActive,
        availability_schedule: availabilitySchedule,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('user_id', user.id);

      if (error) throw error;

      const successMessage = isTutorActive 
        ? 'Profilo tutor aggiornato! Sei visibile nell\'elenco tutor.'
        : 'Profilo aggiornato. Il ruolo tutor è stato disattivato.';
      
      toast.success(successMessage);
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
          Profilo Tutor
          <Badge variant="secondary" className={isTutorActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}>
            {isTutorActive ? 'Attivo' : 'Disattivato'}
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
        {/* Attivazione tutor */}
        {editMode && (
          <Card className="bg-muted/50">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="tutorActive" className="text-base font-medium">
                    Ruolo Tutor Attivo
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Disattiva per rimuoverti dall'elenco dei tutor
                  </p>
                </div>
                <Switch
                  id="tutorActive"
                  checked={isTutorActive}
                  onCheckedChange={setIsTutorActive}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Dati base studente (se il tutor è anche studente) */}
        {(firstName || lastName || nickname || university || faculty) && (
          <Card className="bg-blue-50/50">
            <CardHeader>
              <CardTitle className="text-sm">Dati Studente (se applicabile)</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="firstName">Nome</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  disabled={!editMode}
                  className={!editMode ? "bg-muted" : ""}
                />
              </div>
              <div>
                <Label htmlFor="lastName">Cognome</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  disabled={!editMode}
                  className={!editMode ? "bg-muted" : ""}
                />
              </div>
              <div>
                <Label htmlFor="nickname">Nickname</Label>
                <Input
                  id="nickname"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  disabled={!editMode}
                  className={!editMode ? "bg-muted" : ""}
                />
              </div>
              <div>
                <Label htmlFor="university">Università</Label>
                <Input
                  id="university"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  disabled={!editMode}
                  className={!editMode ? "bg-muted" : ""}
                />
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            {/* Università tutor */}
            <div>
              <Label htmlFor="tutorUniversity">Università (Tutor) *</Label>
              <Input
                id="tutorUniversity"
                value={tutorUniversity}
                onChange={(e) => setTutorUniversity(e.target.value)}
                disabled={!editMode}
                className={!editMode ? "bg-muted" : ""}
                placeholder="Es. Università Bocconi"
              />
            </div>

            {/* Titolo di studio */}
            <div>
              <Label htmlFor="tutorDegree">Titolo di studio *</Label>
              <Input
                id="tutorDegree"
                value={tutorDegree}
                onChange={(e) => setTutorDegree(e.target.value)}
                disabled={!editMode}
                className={!editMode ? "bg-muted" : ""}
                placeholder="Es. Laurea Magistrale in Economia"
              />
            </div>
          </div>

          <div className="space-y-4">
            {/* Avatar */}
            <div>
              <Label>Immagine profilo</Label>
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
                      alt="Avatar"
                      className="w-16 h-16 rounded-full object-cover border-2 border-primary/20"
                    />
                  )
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Materie insegnate */}
        <div>
          <Label>Materie di insegnamento *</Label>
          {editMode && (
            <div className="flex gap-2 mt-2">
              <Input
                type="text"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Es. Matematica, Fisica..."
              />
              <Button type="button" onClick={addSubject} variant="outline">
                <Plus className="w-4 h-4 mr-1" />
                Aggiungi
              </Button>
            </div>
          )}
          
          {subjectsTaught.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {subjectsTaught.map((subject, index) => (
                <div key={index} className="flex items-center bg-secondary text-secondary-foreground px-3 py-1 rounded-full text-sm">
                  {subject}
                  {editMode && (
                    <button
                      type="button"
                      onClick={() => removeSubject(subject)}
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

        {/* Prezzi */}
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="tutorHourlyRate">Prezzo orario (€)</Label>
            <Input
              id="tutorHourlyRate"
              type="number"
              value={tutorHourlyRate}
              onChange={(e) => setTutorHourlyRate(e.target.value)}
              disabled={!editMode}
              className={!editMode ? "bg-muted" : ""}
              placeholder="Es. 25"
              min="5"
              max="200"
            />
          </div>
          <div>
            <Label htmlFor="priceRange">Range di prezzo (alternativo)</Label>
            <Input
              id="priceRange"
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              disabled={!editMode}
              className={!editMode ? "bg-muted" : ""}
              placeholder="Es. 20-30€/h"
            />
          </div>
        </div>

        {/* Bio tutor */}
        <div>
          <Label htmlFor="tutorBio">Descrizione breve (bio tutor) *</Label>
          <Textarea
            id="tutorBio"
            value={tutorBio}
            onChange={(e) => setTutorBio(e.target.value)}
            disabled={!editMode}
            className={!editMode ? "bg-muted" : ""}
            placeholder="Presentati e descrivi il tuo metodo di insegnamento..."
            rows={4}
          />
        </div>

        {/* Esperienza */}
        <div>
          <Label htmlFor="experienceCertifications">Esperienza e certificazioni</Label>
          <Textarea
            id="experienceCertifications"
            value={experienceCertifications}
            onChange={(e) => setExperienceCertifications(e.target.value)}
            disabled={!editMode}
            className={!editMode ? "bg-muted" : ""}
            placeholder="Es. 3 anni di esperienza, Certificazione IELTS C1..."
            rows={2}
          />
        </div>

        {/* Contatti */}
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="tutorSocialContact">Contatto social</Label>
            <Input
              id="tutorSocialContact"
              value={tutorSocialContact}
              onChange={(e) => setTutorSocialContact(e.target.value)}
              disabled={!editMode}
              className={!editMode ? "bg-muted" : ""}
              placeholder="Es. @linkedin/in/nome"
            />
          </div>
          <div>
            <Label htmlFor="tutorWebsite">Sito web personale</Label>
            <Input
              id="tutorWebsite"
              type="url"
              value={tutorWebsite}
              onChange={(e) => setTutorWebsite(e.target.value)}
              disabled={!editMode}
              className={!editMode ? "bg-muted" : ""}
              placeholder="https://www.tuosito.com"
            />
          </div>
        </div>

        {/* Lezioni online */}
        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-3">
              <Checkbox
                id="offersOnlineLessons"
                checked={offersOnlineLessons}
                onCheckedChange={(checked) => setOffersOnlineLessons(!!checked)}
                disabled={!editMode}
              />
              <div>
                <Label htmlFor="offersOnlineLessons" className="text-base font-medium cursor-pointer">
                  Opzione "Lezioni online/a distanza"
                </Label>
                <p className="text-sm text-muted-foreground">
                  Offri lezioni online tramite videocall, chat o altre piattaforme digitali
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Disponibilità */}
        {editMode && (
          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle className="text-sm">Disponibilità (orari liberi)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {weekDays.map((day) => (
                <div key={day.key} className="flex items-center space-x-4">
                  <div className="w-20 text-sm font-medium">{day.label}</div>
                  <Checkbox
                    checked={availabilitySchedule[day.key as keyof typeof availabilitySchedule].available}
                    onCheckedChange={(checked) => 
                      setAvailabilitySchedule(prev => ({
                        ...prev,
                        [day.key]: { ...prev[day.key as keyof typeof prev], available: !!checked }
                      }))
                    }
                  />
                  <Label className="text-sm">Disponibile</Label>
                  
                  {availabilitySchedule[day.key as keyof typeof availabilitySchedule].available && (
                    <>
                      <Input
                        type="time"
                        value={availabilitySchedule[day.key as keyof typeof availabilitySchedule].from}
                        onChange={(e) => 
                          setAvailabilitySchedule(prev => ({
                            ...prev,
                            [day.key]: { ...prev[day.key as keyof typeof prev], from: e.target.value }
                          }))
                        }
                        className="w-24"
                      />
                      <span className="text-sm">-</span>
                      <Input
                        type="time"
                        value={availabilitySchedule[day.key as keyof typeof availabilitySchedule].to}
                        onChange={(e) => 
                          setAvailabilitySchedule(prev => ({
                            ...prev,
                            [day.key]: { ...prev[day.key as keyof typeof prev], to: e.target.value }
                          }))
                        }
                        className="w-24"
                      />
                    </>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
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
      </CardContent>
    </Card>
  );
};