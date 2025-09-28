import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { X, Plus, GraduationCap } from 'lucide-react';

const weekDays = [
  { key: 'monday', label: 'Lunedì' },
  { key: 'tuesday', label: 'Martedì' },
  { key: 'wednesday', label: 'Mercoledì' },
  { key: 'thursday', label: 'Giovedì' },
  { key: 'friday', label: 'Venerdì' },
  { key: 'saturday', label: 'Sabato' },
  { key: 'sunday', label: 'Domenica' }
];

interface BecomeTutorProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

const BecomeTutor = ({ onSuccess, onCancel }: BecomeTutorProps) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  
  // Tutor-specific fields
  const [subjectsTaught, setSubjectsTaught] = useState<string[]>([]);
  const [newSubject, setNewSubject] = useState('');
  const [tutorUniversity, setTutorUniversity] = useState('');
  const [tutorDegree, setTutorDegree] = useState('');
  const [tutorBio, setTutorBio] = useState('');
  const [experienceCertifications, setExperienceCertifications] = useState('');
  const [tutorHourlyRate, setTutorHourlyRate] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [availabilitySchedule, setAvailabilitySchedule] = useState({
    monday: { available: false, from: '', to: '' },
    tuesday: { available: false, from: '', to: '' },
    wednesday: { available: false, from: '', to: '' },
    thursday: { available: false, from: '', to: '' },
    friday: { available: false, from: '', to: '' },
    saturday: { available: false, from: '', to: '' },
    sunday: { available: false, from: '', to: '' }
  });
  const [tutorSocialContact, setTutorSocialContact] = useState('');
  const [tutorWebsite, setTutorWebsite] = useState('');
  const [offersOnlineLessons, setOffersOnlineLessons] = useState(false);

  // Handle subjects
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast.error('Devi essere loggato per diventare tutor');
      return;
    }

    setLoading(true);

    // Validate required fields
    if (!tutorUniversity || !tutorDegree || !tutorBio) {
      toast.error('Compila tutti i campi obbligatori');
      setLoading(false);
      return;
    }

    if (subjectsTaught.length === 0) {
      toast.error('Aggiungi almeno una materia insegnata');
      setLoading(false);
      return;
    }

    if (!tutorHourlyRate && !priceRange) {
      toast.error('Inserisci il prezzo orario o un range di prezzo');
      setLoading(false);
      return;
    }

    try {
      // Get user's profile to get the ID
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (profileError || !profileData) {
        throw new Error('Profilo non trovato');
      }

      const tutorData = {
        subjects_taught: subjectsTaught,
        tutor_university: tutorUniversity,
        tutor_degree: tutorDegree,
        tutor_bio: tutorBio,
        experience_certifications: experienceCertifications || null,
        tutor_hourly_rate: tutorHourlyRate ? parseFloat(tutorHourlyRate) : null,
        price_range: priceRange || null,
        availability_schedule: availabilitySchedule,
        tutor_social_contact: tutorSocialContact || null,
        tutor_website: tutorWebsite || null,
        offers_online_lessons: offersOnlineLessons
      };

      const { error } = await supabase.rpc('activate_tutor_role', {
        user_profile_id: profileData.id,
        tutor_data: tutorData
      });

      if (error) throw error;

      toast.success('Complimenti! Sei ora registrato come tutor');
      onSuccess?.();
    } catch (error) {
      console.error('Error activating tutor role:', error);
      toast.error('Errore durante l\'attivazione del ruolo tutor');
    }

    setLoading(false);
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader className="text-center">
        <div className="flex items-center justify-center mb-4">
          <div className="bg-primary/10 p-3 rounded-full">
            <GraduationCap className="w-8 h-8 text-primary" />
          </div>
        </div>
        <CardTitle className="text-2xl">Diventa Tutor</CardTitle>
        <CardDescription>
          Completa il tuo profilo per iniziare ad offrire lezioni agli studenti
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tutorUniversity">Università *</Label>
              <Input
                id="tutorUniversity"
                type="text"
                value={tutorUniversity}
                onChange={(e) => setTutorUniversity(e.target.value)}
                required
                placeholder="Es. Università Bocconi"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tutorDegree">Titolo di studio *</Label>
              <Input
                id="tutorDegree"
                type="text"
                value={tutorDegree}
                onChange={(e) => setTutorDegree(e.target.value)}
                required
                placeholder="Es. Laurea Magistrale in Economia"
              />
            </div>
          </div>

          {/* Subjects Taught */}
          <div className="space-y-2">
            <Label>Materie insegnate *</Label>
            <div className="flex gap-2">
              <Input
                type="text"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                onKeyPress={handleKeyPressSubject}
                placeholder="Es. Matematica, Fisica..."
              />
              <Button type="button" onClick={addSubject} variant="outline">
                <Plus className="w-4 h-4 mr-1" />
                Aggiungi
              </Button>
            </div>
            {subjectsTaught.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {subjectsTaught.map((subject, index) => (
                  <div key={index} className="flex items-center bg-secondary text-secondary-foreground px-3 py-1 rounded-full text-sm">
                    {subject}
                    <button
                      type="button"
                      onClick={() => removeSubject(subject)}
                      className="ml-2 hover:text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {subjectsTaught.length === 0 && (
              <p className="text-sm text-muted-foreground">Aggiungi almeno una materia che insegni</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="tutorBio">Bio e metodo di insegnamento *</Label>
            <Textarea
              id="tutorBio"
              value={tutorBio}
              onChange={(e) => setTutorBio(e.target.value)}
              required
              placeholder="Presentati e descrivi il tuo metodo di insegnamento..."
              rows={4}
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground text-right">{tutorBio.length}/500</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="experienceCertifications">Esperienza e certificazioni (opzionale)</Label>
            <Textarea
              id="experienceCertifications"
              value={experienceCertifications}
              onChange={(e) => setExperienceCertifications(e.target.value)}
              placeholder="Es. 3 anni di esperienza, Certificazione IELTS C1, Master in..."
              rows={2}
              maxLength={300}
            />
            <p className="text-xs text-muted-foreground text-right">{experienceCertifications.length}/300</p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tutorHourlyRate">Prezzo orario (€)</Label>
              <Input
                id="tutorHourlyRate"
                type="number"
                value={tutorHourlyRate}
                onChange={(e) => setTutorHourlyRate(e.target.value)}
                placeholder="Es. 25"
                min="5"
                max="200"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="priceRange">Range di prezzo (alternativo)</Label>
              <Input
                id="priceRange"
                type="text"
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
                placeholder="Es. 20-30€/h"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tutorSocialContact">Contatto social (opzionale)</Label>
              <Input
                id="tutorSocialContact"
                type="text"
                value={tutorSocialContact}
                onChange={(e) => setTutorSocialContact(e.target.value)}
                placeholder="Es. @linkedin/in/nome o @instagram"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tutorWebsite">Sito web personale (opzionale)</Label>
              <Input
                id="tutorWebsite"
                type="url"
                value={tutorWebsite}
                onChange={(e) => setTutorWebsite(e.target.value)}
                placeholder="https://www.tuosito.com"
              />
            </div>
          </div>

          {/* Availability Schedule */}
          <div className="space-y-4">
            <Label className="text-base font-medium">Disponibilità oraria (opzionale)</Label>
            <p className="text-sm text-muted-foreground">Indica quando sei disponibile per le lezioni</p>
            <div className="space-y-3">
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
            </div>
          </div>

          {/* Online Lessons Option */}
          <div className="space-y-4 p-4 border border-border rounded-lg bg-card">
            <div className="flex items-center space-x-3">
              <Checkbox
                id="offersOnlineLessons"
                checked={offersOnlineLessons}
                onCheckedChange={(checked) => setOffersOnlineLessons(!!checked)}
              />
              <div className="space-y-1">
                <Label htmlFor="offersOnlineLessons" className="text-base font-medium cursor-pointer">
                  Disponibile per lezioni online / a distanza
                </Label>
                <p className="text-sm text-muted-foreground">
                  Seleziona se offri anche lezioni online tramite videocall, chat o altre piattaforme digitali
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <Button 
              type="submit" 
              className="flex-1 bg-gradient-hero hover:shadow-elegant"
              disabled={loading}
            >
              {loading ? 'Attivazione in corso...' : 'Diventa Tutor'}
            </Button>
            {onCancel && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={onCancel}
                disabled={loading}
              >
                Annulla
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default BecomeTutor;