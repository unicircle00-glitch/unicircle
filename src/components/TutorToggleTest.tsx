import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { GraduationCap, Users, Eye } from 'lucide-react';
import { useRealtimeTutors } from '@/hooks/useRealtimeTutors';

/**
 * Componente di test per verificare il funzionamento del toggle tutor
 * Mostra lo stato corrente e permette di testare gli aggiornamenti real-time
 */
export const TutorToggleTest = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  
  // Hook per monitorare la lista tutors in real-time
  const { tutors, totalCount, loading: tutorsLoading } = useRealtimeTutors();

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const toggleTutorStatus = async () => {
    if (!user || !profile) return;

    setLoading(true);
    try {
      const newStatus = !profile.is_tutor_active;
      
      const tutorData = newStatus ? {
        subjects_taught: ['Test Subject'],
        tutor_university: 'Test University',
        tutor_degree: 'Test Degree', 
        tutor_bio: 'Test bio for tutor functionality',
        tutor_hourly_rate: 25,
        offers_online_lessons: true
      } : null;

      const { error } = await supabase.rpc('toggle_tutor_status', {
        enable_tutor: newStatus,
        tutor_data: tutorData
      });

      if (error) throw error;

      toast.success(newStatus ? 'Tutor attivato!' : 'Tutor disattivato!');
      
      // Refresh profile
      await fetchProfile();
    } catch (error) {
      console.error('Error toggling tutor status:', error);
      toast.error('Errore nel cambio stato tutor');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <Card className="max-w-md mx-auto">
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            Effettua il login per testare la funzionalità tutor
          </p>
        </CardContent>
      </Card>
    );
  }

  const currentUserAsTutor = tutors.find(t => t.user_id === user.id);

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Test Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5" />
            Test Toggle Tutor
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label className="text-sm font-medium">
                Stato Tutor Attuale
              </Label>
              <div className="flex items-center gap-2">
                <Badge variant={profile?.is_tutor_active ? "default" : "secondary"}>
                  {profile?.is_tutor_active ? 'Attivo' : 'Inattivo'}
                </Badge>
                {profile?.roles?.includes('tutor') && (
                  <Badge variant="outline">Role: Tutor</Badge>
                )}
              </div>
            </div>
            <Switch
              checked={profile?.is_tutor_active || false}
              onCheckedChange={toggleTutorStatus}
              disabled={loading}
            />
          </div>

          <Button 
            onClick={toggleTutorStatus} 
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Aggiornando...' : 
             profile?.is_tutor_active ? 'Disattiva Tutor' : 'Attiva Tutor'}
          </Button>
        </CardContent>
      </Card>

      {/* Real-time Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="w-5 h-5" />
            Stato Real-time
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {totalCount}
              </div>
              <p className="text-sm text-muted-foreground">
                Totale Tutor
              </p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {currentUserAsTutor ? '✓' : '✗'}
              </div>
              <p className="text-sm text-muted-foreground">
                Tu nella Lista
              </p>
            </div>
          </div>

          {tutorsLoading && (
            <p className="text-sm text-muted-foreground text-center">
              Aggiornamento lista tutors...
            </p>
          )}

          {currentUserAsTutor && (
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Il tuo profilo tutor:</h4>
              <ul className="text-sm space-y-1">
                <li>Nome: {currentUserAsTutor.display_name}</li>
                <li>Università: {currentUserAsTutor.tutor_university}</li>
                <li>Materie: {currentUserAsTutor.subjects_taught?.join(', ')}</li>
                <li>Prezzo: €{currentUserAsTutor.tutor_hourly_rate}/h</li>
                <li>Online: {currentUserAsTutor.offers_online_lessons ? 'Sì' : 'No'}</li>
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <h4 className="font-medium mb-2">Come testare:</h4>
          <ol className="text-sm space-y-1 list-decimal list-inside">
            <li>Attiva/disattiva il toggle tutor</li>
            <li>Osserva se il "Totale Tutor" cambia in real-time</li>
            <li>Verifica se "Tu nella Lista" si aggiorna</li>
            <li>Vai alla pagina Tutor per vedere se appari/scompari</li>
            <li>Apri una seconda finestra per vedere gli aggiornamenti real-time</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
};

export default TutorToggleTest;