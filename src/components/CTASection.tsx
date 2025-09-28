import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";

const CTASection = () => {
  return (
    <section className="py-20 bg-background">
      {/* Divisore sottile in alto */}
      <div className="w-full h-px bg-border mb-16" />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="space-y-8 text-center">
          <h2 className="text-5xl sm:text-6xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-8">
            Cos'è UniCircle
          </h2>
          
          <div className="text-left space-y-6 text-black leading-relaxed max-w-3xl mx-auto text-lg">
            <p>
              UniCircle è la community universitaria nata a Milano per connettere studenti, attività locali e tutor in un'unica piattaforma digitale.
            </p>
            
            <p>
              Crediamo che l'università non sia solo lezioni ed esami, ma soprattutto relazioni, esperienze e opportunità di crescita. Per questo abbiamo creato uno spazio dove ogni studente può conoscere nuove persone, partecipare a eventi e costruire collaborazioni utili per il futuro.
            </p>
            
            <p>
              Con UniCircle, le attività del territorio – come bar, club, palestre e associazioni – possono avvicinarsi al mondo universitario, offrendo eventi e iniziative pensate per gli studenti, creando così un legame autentico e duraturo.
            </p>
            
            <p>
              Allo stesso tempo, mettiamo a disposizione tutor qualificati e gruppi di studio per supportare chi vuole migliorare il proprio percorso accademico.
            </p>
            
            <p>
              Il nostro obiettivo è semplice: rendere l'esperienza universitaria più ricca, inclusiva e memorabile, dentro e fuori dall'aula.
            </p>
          </div>
        </div>
      </div>
      
      {/* Divisore sottile in basso */}
      <div className="w-full h-px bg-border mt-16" />
    </section>
  );
};

export default CTASection;