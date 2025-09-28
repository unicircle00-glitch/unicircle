import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { UserCheck, Eye, MessageCircle, Heart, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface GuestPromptProps {
  type: 'event' | 'profile' | 'activity';
  title?: string;
  description?: string;
  returnPath?: string;
}

export const GuestPrompt: React.FC<GuestPromptProps> = ({ 
  type, 
  title, 
  description,
  returnPath 
}) => {
  const navigate = useNavigate();
  
  const handleLogin = () => {
    if (returnPath) {
      sessionStorage.setItem('auth_return_to', returnPath);
    }
    navigate('/auth');
  };
  
  const getPromptContent = () => {
    switch (type) {
      case 'event':
        return {
          icon: <Eye className="w-8 h-8 text-primary" />,
          title: 'Accedi per vedere i dettagli dell\'evento',
          description: 'Registrati per vedere tutti i dettagli, partecipare agli eventi e contattare gli organizzatori.',
          features: [
            'Vedi dettagli completi degli eventi',
            'Partecipa e prenota eventi',
            'Contatta gli organizzatori',
            'Accedi alle chat di gruppo'
          ]
        };
      case 'profile':
        return {
          icon: <UserCheck className="w-8 h-8 text-primary" />,
          title: 'Accedi per vedere il profilo completo',
          description: 'Registrati per vedere i profili completi, connetterti con altri utenti e inviare messaggi.',
          features: [
            'Vedi profili completi degli utenti',
            'Connettiti con studenti e tutor',
            'Invia messaggi privati',
            'Segui le attività che ti interessano'
          ]
        };
      case 'activity':
        return {
          icon: <Heart className="w-8 h-8 text-primary" />,
          title: 'Accedi per seguire questa attività',
          description: 'Registrati per seguire attività, vedere eventi e rimanere aggiornato sulle novità.',
          features: [
            'Segui le tue attività preferite',
            'Ricevi notifiche su eventi',
            'Contatta direttamente le attività',
            'Vedi orari di apertura e servizi'
          ]
        };
    }
  };
  
  const content = getPromptContent();
  
  return (
    <div className="min-h-screen">
      <div className="pt-20 pb-16">
        <div className="max-w-2xl mx-auto px-4">
          <Card className="border-2 border-primary/20">
            <CardHeader className="text-center pb-6">
              <div className="flex justify-center mb-4">
                {content.icon}
              </div>
              <CardTitle className="text-2xl mb-2">
                {title || content.title}
              </CardTitle>
              <p className="text-muted-foreground">
                {description || content.description}
              </p>
            </CardHeader>
            
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  Cosa puoi fare con un account:
                </h3>
                <ul className="space-y-2">
                  {content.features.map((feature, index) => (
                    <li key={index} className="flex items-center gap-2 text-sm">
                      <div className="w-2 h-2 bg-primary rounded-full"></div>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="space-y-3">
                <Button 
                  onClick={handleLogin}
                  className="w-full bg-gradient-hero hover:shadow-elegant"
                  size="lg"
                >
                  <UserCheck className="w-5 h-5 mr-2" />
                  Accedi o Registrati
                </Button>
                
                <div className="text-center">
                  <Button 
                    variant="ghost" 
                    onClick={() => navigate('/')}
                    className="text-muted-foreground"
                  >
                    Torna alla Home
                  </Button>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <p className="text-xs text-muted-foreground text-center">
                  🔒 La registrazione è <strong>gratuita</strong> e ti dà accesso a tutte le funzionalità di UniCircle
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default GuestPrompt;