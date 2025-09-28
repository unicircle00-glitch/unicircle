import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Users, MessageSquare, Search, MapPin } from "lucide-react";
const features = [{
  icon: Calendar,
  title: "Crea Eventi",
  description: "Organizza eventi gratuiti o a pagamento con limite di posti. Gestisci tutto dalla piattaforma.",
  color: "text-primary"
}, {
  icon: Users,
  title: "Network Universitario",
  description: "Connettiti con studenti della tua università o di altre facoltà. Espandi la tua rete.",
  color: "text-secondary"
}, {
  icon: MessageSquare,
  title: "Chat di Gruppo",
  description: "Organizzati con altri partecipanti. Comunica prima, durante e dopo gli eventi.",
  color: "text-accent"
}, {
  icon: MapPin,
  title: "Partnership Ristoranti",
  description: "Collabora con ristoranti per eventi speciali. Prenota, organizza, divertiti.",
  color: "text-success"
}, {
  icon: Search,
  title: "Ricerca Avanzata",
  description: "Filtra per tipologia: eventi, gruppi studio, tour, aperitivi e molto altro.",
  color: "text-primary"
}];
const FeaturesSection = () => {
  return <section id="features" className="py-20 bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-4 mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold">
            Tutto Quello di cui hai Bisogno
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Una piattaforma completa per la vita universitaria. Eventi, networking, collaborazioni e molto altro.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => {
          const IconComponent = feature.icon;
          return <Card key={index} className="group hover:shadow-card transition-all duration-300 border-0 bg-gradient-card">
                <CardContent className="p-6 space-y-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-hero/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                    <IconComponent className={`w-6 h-6 ${feature.color}`} />
                  </div>
                  <h3 className="text-xl font-semibold">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
                </CardContent>
              </Card>;
        })}
        </div>

        <div className="text-center mt-16">
          
        </div>
      </div>
    </section>;
};
export default FeaturesSection;