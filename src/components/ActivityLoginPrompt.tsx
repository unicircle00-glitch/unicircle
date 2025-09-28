import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Building, Eye, Heart, MessageCircle, MapPin, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ActivityLoginPromptProps {
  activityName: string;
  category?: string;
  returnPath: string;
}

export const ActivityLoginPrompt: React.FC<ActivityLoginPromptProps> = ({
  activityName,
  category,
  returnPath
}) => {
  const navigate = useNavigate();
  
  const handleLogin = () => {
    sessionStorage.setItem('auth_return_to', returnPath);
    navigate('/auth');
  };
  
  return (
    <div className="min-h-screen">
      <div className="pt-20 pb-16">
        <div className="max-w-2xl mx-auto px-4">
          <Card className="border-2 border-primary/20">
            <CardHeader className="text-center pb-6">
              <div className="flex justify-center mb-4">
                <Building className="w-12 h-12 text-primary" />
              </div>
              <CardTitle className="text-2xl mb-2">
                Profilo completo di {activityName}
              </CardTitle>
              <p className="text-muted-foreground">
                Per vedere tutti i dettagli di questa attività e interagire con essa, devi accedere al tuo account.
              </p>
              {category && (
                <div className="flex justify-center mt-3">
                  <Badge variant="secondary">{category}</Badge>
                </div>
              )}
            </CardHeader>
            
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <Heart className="w-5 h-5 text-primary" />
                  Cosa puoi fare accedendo:
                </h3>
                <ul className="space-y-2">
                  <li className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <Eye className="w-4 h-4 text-muted-foreground" />
                    Vedere descrizione completa e servizi offerti
                  </li>
                  <li className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    Visualizzare indirizzo e mappa interattiva
                  </li>
                  <li className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    Controllare orari di apertura in tempo reale
                  </li>
                  <li className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <Heart className="w-4 h-4 text-muted-foreground" />
                    Seguire l'attività per ricevere aggiornamenti
                  </li>
                  <li className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <MessageCircle className="w-4 h-4 text-muted-foreground" />
                    Contattare direttamente l'attività
                  </li>
                </ul>
              </div>
              
              <div className="space-y-3">
                <Button 
                  onClick={handleLogin}
                  className="w-full bg-gradient-hero hover:shadow-elegant"
                  size="lg"
                >
                  <Building className="w-5 h-5 mr-2" />
                  Accedi per vedere il profilo completo
                </Button>
                
                <div className="text-center">
                  <Button 
                    variant="ghost" 
                    onClick={() => navigate('/attivita')}
                    className="text-muted-foreground"
                  >
                    Torna alle attività
                  </Button>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <p className="text-xs text-muted-foreground text-center">
                  🔒 La registrazione è <strong>gratuita</strong> e ti dà accesso a tutti i profili delle attività
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ActivityLoginPrompt;