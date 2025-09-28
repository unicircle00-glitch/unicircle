import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import BackButton from "@/components/BackButton";
import Navigation from "@/components/ui/navigation";
import Footer from "@/components/Footer";
import { 
  Store, 
  Users, 
  Calendar, 
  MessageCircle, 
  TrendingUp, 
  Target, 
  Heart, 
  Coffee,
  CheckCircle,
  ArrowRight,
  Star
} from "lucide-react";

const GuideActivities = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="pt-20 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Header */}
          <div className="mb-8">
            <BackButton />
            <div className="mt-6 text-center">
              <h1 className="text-4xl font-bold bg-gradient-hero bg-clip-text text-transparent mb-4">
                Guida per Attività
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Scopri come la tua attività può crescere e connettersi con la community universitaria di UniCircle
              </p>
            </div>
          </div>

          {/* Come iniziare */}
          <section className="mb-12">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-2xl">
                  <Store className="w-7 h-7 text-primary" />
                  Come usare la piattaforma
                </CardTitle>
                <CardDescription>
                  Guida passo-passo per iniziare su UniCircle
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                
                {/* Step 1 */}
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <Badge className="w-8 h-8 rounded-full flex items-center justify-center bg-primary text-primary-foreground">
                      1
                    </Badge>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold mb-2">Registrazione come attività</h3>
                    <p className="text-muted-foreground leading-relaxed">
                      Crea il tuo account selezionando "Registrati come Attività" durante la registrazione. 
                      Completa il profilo con informazioni dettagliate sulla tua attività, location, orari 
                      di apertura e tipologia di servizi offerti.
                    </p>
                  </div>
                </div>

                <Separator />

                {/* Step 2 */}
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <Badge className="w-8 h-8 rounded-full flex items-center justify-center bg-primary text-primary-foreground">
                      2
                    </Badge>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold mb-2">Creazione e gestione eventi</h3>
                    <div className="text-muted-foreground leading-relaxed space-y-2">
                      <p>
                        Accedi alla sezione "Crea Evento" per organizzare:
                      </p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>Aperitivi e happy hour</li>
                        <li>Serate a tema e feste</li>
                        <li>Tornei sportivi</li>
                        <li>Eventi culturali e musicali</li>
                        <li>Promozioni speciali per studenti</li>
                      </ul>
                      <p>
                        Ogni evento può essere personalizzato con descrizione, immagini, orari e modalità di partecipazione.
                      </p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Step 3 */}
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <Badge className="w-8 h-8 rounded-full flex items-center justify-center bg-primary text-primary-foreground">
                      3
                    </Badge>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold mb-2">Interazione con studenti</h3>
                    <p className="text-muted-foreground leading-relaxed">
                      Utilizza il sistema di messaggistica per comunicare direttamente con gli studenti, 
                      rispondere alle loro domande, confermare prenotazioni e costruire relazioni durature 
                      con la community universitaria.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Vantaggi */}
          <section className="mb-12">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-2xl">
                  <Star className="w-7 h-7 text-accent" />
                  Vantaggi per la tua attività
                </CardTitle>
                <CardDescription>
                  Perché scegliere UniCircle per la crescita del tuo business
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  
                  {/* Vantaggio 1 */}
                  <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-card/50">
                    <TrendingUp className="w-6 h-6 text-success flex-shrink-0 mt-1" />
                    <div>
                      <h3 className="font-semibold text-lg mb-2">Maggiore visibilità</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        Raggiungi direttamente migliaia di studenti universitari nella tua zona. 
                        La tua attività apparirà nelle ricerche e nei feed personalizzati degli utenti interessati.
                      </p>
                    </div>
                  </div>

                  {/* Vantaggio 2 */}
                  <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-card/50">
                    <Calendar className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
                    <div>
                      <h3 className="font-semibold text-lg mb-2">Promozione eventi</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        Organizza e promuovi eventi targettizzati per studenti: aperitivi, serate a tema, 
                        tornei sportivi. Aumenta l'affluenza e crea buzz intorno alla tua attività.
                      </p>
                    </div>
                  </div>

                  {/* Vantaggio 3 */}
                  <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-card/50">
                    <Users className="w-6 h-6 text-secondary flex-shrink-0 mt-1" />
                    <div>
                      <h3 className="font-semibold text-lg mb-2">Connessioni dirette</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        Stabilisci relazioni personali con i tuoi clienti. Il sistema di messaggistica 
                        ti permette di comunicare direttamente e creare un rapporto di fiducia.
                      </p>
                    </div>
                  </div>

                  {/* Vantaggio 4 */}
                  <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-card/50">
                    <Heart className="w-6 h-6 text-accent flex-shrink-0 mt-1" />
                    <div>
                      <h3 className="font-semibold text-lg mb-2">Fidelizzazione clientela</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        Gli studenti diventano clienti abituali quando si sentono parte di una community. 
                        Crea loyalty attraverso eventi ricorrenti e offerte esclusive.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Call to Action */}
          <section>
            <Card className="shadow-elegant bg-gradient-to-r from-primary/5 via-secondary/5 to-accent/5 border-primary/20">
              <CardContent className="text-center py-12">
                <Coffee className="w-16 h-16 text-primary mx-auto mb-6" />
                <h2 className="text-3xl font-bold mb-4">Pronto a far crescere la tua attività?</h2>
                <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
                  Unisciti a UniCircle oggi stesso e inizia a connetterti con la community universitaria. 
                  È gratuito e potrai vedere i primi risultati già dalla prima settimana.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <a 
                    href="/auth?mode=register" 
                    className="inline-flex items-center justify-center px-8 py-4 bg-gradient-hero text-white font-semibold rounded-lg shadow-elegant hover:shadow-lg transition-all duration-300 group"
                  >
                    Registra la tua attività
                    <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                  </a>
                  <a 
                    href="/contatti" 
                    className="inline-flex items-center justify-center px-8 py-4 border border-border bg-card text-foreground font-semibold rounded-lg hover:bg-muted transition-colors"
                  >
                    <MessageCircle className="w-5 h-5 mr-2" />
                    Contattaci per info
                  </a>
                </div>
              </CardContent>
            </Card>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default GuideActivities;