import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { X, Plus, Save, Edit, GraduationCap, BookOpen } from 'lucide-react';
import { CityAutocomplete } from '@/components/CityAutocomplete';
import ProfileImageUpload from '@/components/ProfileImageUpload';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { useContentModeration } from '@/hooks/useContentModeration';
interface StudentProfileEditProps {
  profile: any;
  editMode: boolean;
  setEditMode: (mode: boolean) => void;
  onProfileUpdate: () => void;
}
export const StudentProfileEdit = ({
  profile,
  editMode,
  setEditMode,
  onProfileUpdate
}: StudentProfileEditProps) => {
  const {
    user
  } = useAuth();
  const {
    moderateMultipleTexts,
    moderating
  } = useContentModeration();
  const [saving, setSaving] = useState(false);

  // Form fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [city, setCity] = useState('');
  const [university, setUniversity] = useState('');
  const [faculty, setFaculty] = useState('');
  const [enrollmentYear, setEnrollmentYear] = useState('');
  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [socialContact, setSocialContact] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [newInterest, setNewInterest] = useState('');

  // Tutor fields
  const [isTutorActive, setIsTutorActive] = useState(false);
  const [subjectsTaught, setSubjectsTaught] = useState<string[]>([]);
  const [newSubject, setNewSubject] = useState('');
  const [tutorUniversity, setTutorUniversity] = useState('');
  const [tutorDegree, setTutorDegree] = useState('');
  const [tutorBio, setTutorBio] = useState('');
  const [tutorHourlyRate, setTutorHourlyRate] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [offersOnlineLessons, setOffersOnlineLessons] = useState(false);

  // Privacy settings
  const [privacySettings, setPrivacySettings] = useState({
    show_full_name: true,
    show_university: true,
    show_faculty: true,
    show_enrollment_year: true,
    show_bio: true,
    show_interests: true,
    show_social_contact: false,
    show_city: true
  });

  // Initialize form data
  useEffect(() => {
    if (profile) {
      setFirstName(profile.first_name || '');
      setLastName(profile.last_name || '');
      setNickname(profile.nickname || '');
      setCity(profile.city || '');
      setUniversity(profile.university || '');
      setFaculty(profile.faculty || '');
      setEnrollmentYear(profile.enrollment_year ? String(profile.enrollment_year) : '');
      setBio(profile.bio || '');
      setInterests(Array.isArray(profile.interests) ? profile.interests : []);
      setSocialContact(profile.social_contact || '');
      setAvatarUrl(profile.avatar_url || '');

      // Initialize tutor fields
      setIsTutorActive(profile.is_tutor_active || false);
      setSubjectsTaught(Array.isArray(profile.subjects_taught) ? profile.subjects_taught : []);
      setTutorUniversity(profile.tutor_university || '');
      setTutorDegree(profile.tutor_degree || '');
      setTutorBio(profile.tutor_bio || '');
      setTutorHourlyRate(profile.tutor_hourly_rate ? String(profile.tutor_hourly_rate) : '');
      setPriceRange(profile.price_range || '');
      setOffersOnlineLessons(profile.offers_online_lessons || false);
      if (profile.privacy_settings) {
        try {
          const privacy = typeof profile.privacy_settings === 'string' ? JSON.parse(profile.privacy_settings) : profile.privacy_settings;
          setPrivacySettings({
            ...privacySettings,
            ...privacy
          });
        } catch (e) {
          console.error('Error parsing privacy settings:', e);
        }
      }
    }
  }, [profile]);
  const addInterest = () => {
    if (newInterest.trim() && !interests.includes(newInterest.trim())) {
      setInterests([...interests, newInterest.trim()]);
      setNewInterest('');
    }
  };
  const removeInterest = (interest: string) => {
    setInterests(interests.filter(i => i !== interest));
  };

  // Tutor subject management
  const addSubject = () => {
    if (newSubject.trim() && !subjectsTaught.includes(newSubject.trim())) {
      setSubjectsTaught([...subjectsTaught, newSubject.trim()]);
      setNewSubject('');
    }
  };
  const removeSubject = (subject: string) => {
    setSubjectsTaught(subjectsTaught.filter(s => s !== subject));
  };
  const handleKeyPressSubject = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSubject();
    }
  };
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addInterest();
    }
  };
  const handleSave = async () => {
    if (!user) return;

    // Validation
    if (!firstName || !lastName || !nickname || !city || !university || !faculty) {
      toast.error('Compila tutti i campi obbligatori');
      return;
    }

    // Additional validation for tutor fields if enabled
    if (isTutorActive) {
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
    }
    setSaving(true);
    try {
      // Content moderation before saving
      console.log('🛡️ Starting profile content moderation');
      const textsToModerate = [{
        content: nickname,
        context: 'profile_nickname'
      }, {
        content: bio,
        context: 'profile_bio'
      }];

      // Add tutor bio to moderation if tutor is active
      if (isTutorActive && tutorBio) {
        textsToModerate.push({
          content: tutorBio,
          context: 'tutor_bio'
        });
      }
      const moderationPassed = await moderateMultipleTexts(textsToModerate);
      if (!moderationPassed) {
        setSaving(false);
        return; // Toast is shown by moderateMultipleTexts
      }
      console.log('✅ Content moderation passed, proceeding with save');

      // First, update basic profile data
      const updateData = {
        first_name: firstName,
        last_name: lastName,
        nickname: nickname,
        city: city,
        university: university,
        faculty: faculty,
        enrollment_year: enrollmentYear ? parseInt(enrollmentYear) : null,
        bio: bio,
        interests: interests,
        social_contact: socialContact,
        avatar_url: avatarUrl,
        privacy_settings: JSON.stringify(privacySettings),
        updated_at: new Date().toISOString()
      };
      const {
        error: profileError
      } = await supabase.from('profiles').update(updateData).eq('user_id', user.id);
      if (profileError) throw profileError;

      // Handle tutor status toggle
      const tutorData = isTutorActive ? {
        subjects_taught: JSON.stringify(subjectsTaught),
        // Convert to JSON string
        tutor_university: tutorUniversity,
        tutor_degree: tutorDegree,
        tutor_bio: tutorBio,
        tutor_hourly_rate: tutorHourlyRate ? parseFloat(tutorHourlyRate) : null,
        price_range: priceRange || null,
        offers_online_lessons: offersOnlineLessons
      } : null;
      const {
        error: tutorError
      } = await supabase.rpc('toggle_tutor_status', {
        enable_tutor: isTutorActive,
        tutor_data: tutorData
      });
      if (tutorError) throw tutorError;
      toast.success(isTutorActive ? 'Profilo aggiornato! Ora sei anche un tutor attivo.' : 'Profilo aggiornato con successo!');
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
  return <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          Profilo Studente
          <Badge variant="secondary">Studente</Badge>
          {isTutorActive && <Badge variant="default" className="bg-gradient-hero">Tutor</Badge>}
        </CardTitle>
        <Button variant={editMode ? "outline" : "default"} onClick={editMode ? () => setEditMode(false) : () => setEditMode(true)} className="flex items-center gap-2">
          {editMode ? <X className="w-4 h-4" /> : <Edit className="w-4 h-4" />}
          {editMode ? 'Annulla' : 'Modifica'}
        </Button>
      </CardHeader>
      
      <CardContent className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <Label htmlFor="firstName">Nome *</Label>
              <Input id="firstName" value={firstName} onChange={e => setFirstName(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Il tuo nome" />
            </div>

            <div>
              <Label htmlFor="lastName">Cognome *</Label>
              <Input id="lastName" value={lastName} onChange={e => setLastName(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Il tuo cognome" />
            </div>

            <div>
              <Label htmlFor="nickname">Nickname *</Label>
              <Input id="nickname" value={nickname} onChange={e => setNickname(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Il tuo nickname unico" />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={user?.email || ''} disabled className="bg-muted" placeholder="Email di login (non modificabile)" />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label>Immagine profilo/avatar</Label>
              <div className="mt-2">
                {editMode ? <ProfileImageUpload currentImageUrl={avatarUrl} onUploadComplete={handleProfileImageUpload} onUploadError={handleProfileImageError} disabled={saving} size="md" showProgress={true} /> : avatarUrl && <img src={avatarUrl} alt="Avatar" className="w-16 h-16 rounded-full object-cover border-2 border-primary/20" />}
              </div>
            </div>

            <div>
              <Label>Città *</Label>
              <div className="mt-1">
                {editMode ? <CityAutocomplete value={city} onCitySelect={selectedCity => setCity(selectedCity?.name || '')} placeholder="Seleziona la tua città" showRegion={true} /> : <Input value={city} disabled className="bg-muted" />}
              </div>
            </div>
          </div>
        </div>

        {/* Informazioni universitarie */}
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="university">Università *</Label>
            <Input id="university" value={university} onChange={e => setUniversity(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Es. Università Bocconi" />
          </div>

          <div>
            <Label htmlFor="faculty">Facoltà *</Label>
            <Input id="faculty" value={faculty} onChange={e => setFaculty(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Es. Economia e Management" />
          </div>
        </div>

        <div>
          <Label htmlFor="enrollmentYear">Anno di Immatricolazione</Label>
          <Input id="enrollmentYear" type="number" value={enrollmentYear} onChange={e => setEnrollmentYear(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Es. 2020" min="1990" max={new Date().getFullYear()} />
        </div>

        {/* Bio */}
        <div>
          <Label htmlFor="bio">Bio</Label>
          <Textarea id="bio" value={bio} onChange={e => setBio(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Raccontaci qualcosa di te..." rows={3} />
        </div>

        {/* Interessi */}
        <div>
          <Label>Interessi</Label>
          {editMode && <div className="flex gap-2 mt-2">
              <Input type="text" value={newInterest} onChange={e => setNewInterest(e.target.value)} onKeyPress={handleKeyPress} placeholder="Aggiungi un interesse..." />
              <Button type="button" onClick={addInterest} variant="outline">
                <Plus className="w-4 h-4 mr-1" />
                Aggiungi
              </Button>
            </div>}
          
          {interests.length > 0 && <div className="flex flex-wrap gap-2 mt-2">
              {interests.map((interest, index) => <div key={index} className="flex items-center bg-secondary text-secondary-foreground px-3 py-1 rounded-full text-sm">
                  {interest}
                  {editMode && <button type="button" onClick={() => removeInterest(interest)} className="ml-2 hover:text-red-500">
                      <X className="w-3 h-3" />
                    </button>}
                </div>)}
            </div>}
        </div>

        {/* Contatto social */}
        <div>
          <Label htmlFor="socialContact">Contatto Social</Label>
          <Input id="socialContact" value={socialContact} onChange={e => setSocialContact(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Es. @instagram/username" />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="university">Università *</Label>
            <Input id="university" value={university} onChange={e => setUniversity(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Es. Università Bocconi" />
          </div>

          <div>
            <Label htmlFor="faculty">Facoltà *</Label>
            <Input id="faculty" value={faculty} onChange={e => setFaculty(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Es. Economia e Management" />
          </div>
        </div>

        <div>
          <Label htmlFor="enrollmentYear">Anno di Immatricolazione</Label>
          <Input id="enrollmentYear" type="number" value={enrollmentYear} onChange={e => setEnrollmentYear(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Es. 2020" min="1990" max={new Date().getFullYear()} />
        </div>

        <div>
          <Label htmlFor="bio">Bio</Label>
          <Textarea id="bio" value={bio} onChange={e => setBio(e.target.value)} disabled={!editMode} className={!editMode ? "bg-muted" : ""} placeholder="Raccontaci qualcosa di te..." rows={3} />
        </div>

        <div>
          <Label>Interessi</Label>
          {editMode && <div className="flex gap-2 mt-2">
              <Input type="text" value={newInterest} onChange={e => setNewInterest(e.target.value)} onKeyPress={handleKeyPress} placeholder="Aggiungi un interesse..." />
              <Button type="button" onClick={addInterest} variant="outline">
                <Plus className="w-4 h-4 mr-1" />
                Aggiungi
              </Button>
            </div>}
          
          {interests.length > 0 && <div className="flex flex-wrap gap-2 mt-2">
              {interests.map((interest, index) => <div key={index} className="flex items-center bg-secondary text-secondary-foreground px-3 py-1 rounded-full text-sm">
                  {interest}
                  {editMode && <button type="button" onClick={() => removeInterest(interest)} className="ml-2 hover:text-red-500">
                      <X className="w-3 h-3" />
                    </button>}
                </div>)}
            </div>}
        </div>

        

        {editMode && <Card className="border-2 border-dashed border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <GraduationCap className="w-5 h-5 text-primary" />
                Diventa Tutor
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Attiva il ruolo tutor per offrire lezioni e apparire nella sezione Tutor
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Label htmlFor="tutorToggle" className="text-sm font-medium">
                    Attiva ruolo tutor
                  </Label>
                  {isTutorActive && <Badge variant="default" className="text-xs bg-gradient-hero">
                      Attivo
                    </Badge>}
                </div>
                <Switch id="tutorToggle" checked={isTutorActive} onCheckedChange={setIsTutorActive} />
              </div>

              {isTutorActive && <div className="space-y-4 pt-4 border-t border-border">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="tutorUniversity">Università (Tutor) *</Label>
                      <Input id="tutorUniversity" value={tutorUniversity} onChange={e => setTutorUniversity(e.target.value)} placeholder="Es. Università Bocconi" />
                    </div>
                    <div>
                      <Label htmlFor="tutorDegree">Titolo di studio *</Label>
                      <Input id="tutorDegree" value={tutorDegree} onChange={e => setTutorDegree(e.target.value)} placeholder="Es. Laurea Magistrale in Economia" />
                    </div>
                  </div>

                  <div>
                    <Label>Materie insegnate *</Label>
                    <div className="flex gap-2 mt-2">
                      <Input type="text" value={newSubject} onChange={e => setNewSubject(e.target.value)} onKeyPress={handleKeyPressSubject} placeholder="Es. Matematica, Fisica..." />
                      <Button type="button" onClick={addSubject} variant="outline">
                        <Plus className="w-4 h-4 mr-1" />
                        Aggiungi
                      </Button>
                    </div>
                    {subjectsTaught.length > 0 && <div className="flex flex-wrap gap-2 mt-2">
                        {subjectsTaught.map((subject, index) => <div key={index} className="flex items-center bg-secondary text-secondary-foreground px-3 py-1 rounded-full text-sm">
                            {subject}
                            <button type="button" onClick={() => removeSubject(subject)} className="ml-2 hover:text-red-500">
                              <X className="w-3 h-3" />
                            </button>
                          </div>)}
                      </div>}
                  </div>

                  <div>
                    <Label htmlFor="tutorBio">Bio e metodo di insegnamento *</Label>
                    <Textarea id="tutorBio" value={tutorBio} onChange={e => setTutorBio(e.target.value)} placeholder="Presentati e descrivi il tuo metodo di insegnamento..." rows={3} maxLength={500} />
                    <p className="text-xs text-muted-foreground text-right">{tutorBio.length}/500</p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="tutorHourlyRate">Prezzo orario (€)</Label>
                      <Input id="tutorHourlyRate" type="number" value={tutorHourlyRate} onChange={e => setTutorHourlyRate(e.target.value)} placeholder="Es. 25" min="5" max="200" />
                    </div>
                    <div>
                      <Label htmlFor="priceRange">Range di prezzo (alternativo)</Label>
                      <Input id="priceRange" value={priceRange} onChange={e => setPriceRange(e.target.value)} placeholder="Es. 20-30€/h" />
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <Switch id="offersOnline" checked={offersOnlineLessons} onCheckedChange={setOffersOnlineLessons} />
                    <Label htmlFor="offersOnline" className="text-sm font-medium cursor-pointer">
                      Disponibile per lezioni online
                    </Label>
                  </div>
                </div>}
            </CardContent>
          </Card>}

        {/* Privacy Settings */}
        {editMode && <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle className="text-sm">Impostazioni Privacy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[{
            key: 'show_full_name',
            label: 'Mostra nome completo'
          }, {
            key: 'show_university',
            label: 'Mostra università'
          }, {
            key: 'show_faculty',
            label: 'Mostra facoltà'
          }, {
            key: 'show_enrollment_year',
            label: 'Mostra anno immatricolazione'
          }, {
            key: 'show_bio',
            label: 'Mostra bio'
          }, {
            key: 'show_interests',
            label: 'Mostra interessi'
          }, {
            key: 'show_social_contact',
            label: 'Mostra contatto social'
          }, {
            key: 'show_city',
            label: 'Mostra città'
          }].map(setting => <div key={setting.key} className="flex items-center justify-between">
                  <Label htmlFor={setting.key} className="text-sm font-normal">
                    {setting.label}
                  </Label>
                  <Switch id={setting.key} checked={privacySettings[setting.key as keyof typeof privacySettings]} onCheckedChange={checked => setPrivacySettings(prev => ({
              ...prev,
              [setting.key]: checked
            }))} />
                </div>)}
            </CardContent>
          </Card>}

        {editMode && <div className="flex gap-2 pt-4">
            <Button onClick={handleSave} disabled={saving || moderating} className="flex items-center gap-2">
              <Save className="w-4 h-4" />
              {moderating ? 'Verifica contenuto...' : saving ? 'Salvando...' : 'Salva Modifiche'}
            </Button>
          </div>}
      </CardContent>
    </Card>;
};