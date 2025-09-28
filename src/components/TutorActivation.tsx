import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, Users, BookOpen, Euro } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface TutorActivationProps {
  userType: 'student' | 'activity' | 'tutor';
  userRoles?: string[];
  isTutorActive?: boolean;
}

const TutorActivation = ({ userType, userRoles = [], isTutorActive = false }: TutorActivationProps) => {
  const { user } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activating, setActivating] = useState(false);

  // Don't show if user is already an active tutor
  if (isTutorActive || userRoles.includes('tutor')) {
    return null;
  }

  const handleQuickActivation = async () => {
    if (!user) {
      toast.error('Devi essere loggato per diventare tutor');
      return;
    }

    setActivating(true);
    try {
      // Enable tutor with minimal data - user can complete profile later
      const { error } = await supabase.rpc('toggle_tutor_status', {
        enable_tutor: true,
        tutor_data: {
          subjects_taught: ['Da compilare'],
          tutor_university: 'Da compilare',
          tutor_degree: 'Da compilare',
          tutor_bio: 'Profilo in costruzione - contattami per maggiori informazioni',
          offers_online_lessons: false
        }
      });

      if (error) throw error;

      toast.success('Ruolo tutor attivato! Completa il tuo profilo per iniziare');
      window.location.reload(); // Refresh to show updated UI
    } catch (error) {
      console.error('Error activating tutor:', error);
      toast.error('Errore durante l\'attivazione del ruolo tutor');
    } finally {
      setActivating(false);
    }
  };

  const benefits = [
    {
      icon: <Euro className="w-6 h-6" />,
      title: "Guadagna extra",
      description: "Monetizza le tue conoscenze offrendo lezioni private"
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: "Aiuta altri studenti",
      description: "Supporta i tuoi colleghi nel loro percorso di studi"
    },
    {
      icon: <BookOpen className="w-6 h-6" />,
      title: "Rafforza le tue competenze",
      description: "Insegnare ti aiuta a consolidare le tue conoscenze"
    },
    {
      icon: <GraduationCap className="w-6 h-6" />,
      title: "Esperienza CV",
      description: "Aggiungi un'esperienza di valore al tuo curriculum"
    }
  ];

  const handleSuccess = () => {
    setDialogOpen(false);
    toast.success('Profilo tutor completato con successo!');
    window.location.reload();
  };

  return (
    <Card className="border-2 border-dashed border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10">
      <CardHeader className="text-center">
        <div className="flex items-center justify-center mb-4">
          <div className="bg-primary p-3 rounded-full">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
        </div>
        <CardTitle className="text-xl text-primary">Diventa Tutor</CardTitle>
        <CardDescription className="text-center">
          Trasforma le tue conoscenze in un'opportunità di guadagno
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          {benefits.map((benefit, index) => (
            <div key={index} className="flex flex-col items-center text-center p-3 rounded-lg bg-white/50">
              <div className="text-primary mb-2">
                {benefit.icon}
              </div>
              <h4 className="font-semibold text-sm mb-1">{benefit.title}</h4>
              <p className="text-xs text-muted-foreground">{benefit.description}</p>
            </div>
          ))}
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="w-full bg-gradient-hero hover:shadow-elegant">
              <GraduationCap className="w-4 h-4 mr-2" />
              Completa Profilo Tutor
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-6">Completa il tuo profilo tutor</h2>
              <p className="text-muted-foreground mb-6">
                Compila tutti i dettagli per offrire un servizio professionale agli studenti.
              </p>
              {/* Here would go a simplified tutor form or redirect to profile edit */}
              <div className="flex gap-2">
                <Button onClick={handleSuccess} className="bg-gradient-hero">
                  Completa Profilo
                </Button>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Annulla
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <div className="flex gap-2">
          <Button 
            onClick={handleQuickActivation}
            disabled={activating}
            variant="outline" 
            className="flex-1"
          >
            <BookOpen className="w-4 h-4 mr-2" />
            {activating ? 'Attivazione...' : 'Attivazione Rapida'}
          </Button>
        </div>

        <div className="text-center">
          <p className="text-xs text-muted-foreground">
            Puoi mantere il tuo profilo studente e aggiungere il ruolo di tutor
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default TutorActivation;