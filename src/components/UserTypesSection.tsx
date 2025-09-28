import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GraduationCap, ChefHat, BookOpen, Users, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

const userTypes = [
  {
    icon: GraduationCap,
    title: "Per Studenti",
    subtitle: "La tua vita universitaria, potenziata",
    features: [
      "Trova eventi nella tua università",
      "Connettiti con studenti della tua facoltà",
      "Organizza gruppi di studio",
      "Partecipa ad aperitivi e tour"
    ],
    cta: "Registrati come Studente",
    gradient: "from-primary to-primary-glow"
  },
  {
    icon: ChefHat,
    title: "Per Attività Fisiche",
    subtitle: "Attira studenti nella tua location",
    features: [
      "Proponi eventi nel tuo locale",
      "Gestisci prenotazioni e pagamenti",
      "Incrementa la clientela universitaria",
      "Crea connessioni con studenti"
    ],
    cta: "Registrati come Attività Fisica",
    gradient: "from-accent to-yellow-500"
  },
  {
    icon: Users,
    title: "Per Attività Online",
    subtitle: "Raggiungi studenti ovunque",
    features: [
      "Organizza eventi virtuali",
      "Offri servizi digitali",
      "Community e piattaforme online",
      "Corsi e formazione a distanza"
    ],
    cta: "Registrati come Attività Online",
    gradient: "from-blue-500 to-purple-500"
  },
  {
    icon: BookOpen,
    title: "Per Tutor",
    subtitle: "Condividi la tua conoscenza",
    features: [
      "Offri supporto accademico",
      "Organizza lezioni private o di gruppo",
      "Costruisci la tua reputazione",
      "Guadagna aiutando altri studenti"
    ],
    cta: "Registrati come Tutor",
    gradient: "from-secondary to-purple-500"
  }
];

const UserTypesSection = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Show section only for non-logged users
  if (user) {
    return null;
  }

  const handleUserTypeSelection = (userTypeIndex: number) => {
    if (userTypeIndex === 0) { // Studente
      navigate('/auth?mode=register&type=student');
    } else if (userTypeIndex === 1) { // Attività Fisica
      navigate('/auth?mode=register&type=activity&subtype=physical');
    } else if (userTypeIndex === 2) { // Attività Online
      navigate('/auth?mode=register&type=activity&subtype=online');
    } else if (userTypeIndex === 3) { // Tutor
      navigate('/auth?mode=register&type=tutor');
    }
  };
  return (
    <section id="utenti" className="py-20 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-4 mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold">
            Scegli il Tuo Profilo
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Ogni utente ha esigenze diverse. Scopri come UniCircle può aiutarti in base al tuo ruolo.
          </p>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {userTypes.map((userType, index) => {
            const IconComponent = userType.icon;
            return (
              <Card key={index} className="group hover:shadow-elegant transition-all duration-500 border-0 bg-gradient-card relative overflow-hidden">
                <div className={`absolute inset-0 bg-gradient-to-br ${userType.gradient} opacity-5 group-hover:opacity-10 transition-opacity duration-500`} />
                
                <CardHeader className="text-center pb-6 relative">
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${userType.gradient} mx-auto flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                    <IconComponent className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold mt-4">{userType.title}</h3>
                  <p className="text-muted-foreground">{userType.subtitle}</p>
                </CardHeader>
                
                <CardContent className="space-y-6 relative">
                  <ul className="space-y-3">
                    {userType.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start space-x-3">
                        <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                        <span className="text-sm leading-relaxed">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <Button 
                    className={`w-full bg-gradient-to-r ${userType.gradient} hover:shadow-elegant group`}
                    onClick={() => handleUserTypeSelection(index)}
                  >
                    {userType.cta}
                    <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default UserTypesSection;