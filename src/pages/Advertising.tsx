import { CheckCircle, Star, Users, TrendingUp, Mail, Phone } from "lucide-react";
import Navigation from "@/components/ui/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const Advertising = () => {
  const features = [
    {
      icon: <Users className="h-6 w-6" />,
      title: "Raggiungi Studenti Universitari",
      description: "Accedi a una community attiva di studenti universitari sempre alla ricerca di nuove esperienze."
    },
    {
      icon: <TrendingUp className="h-6 w-6" />,
      title: "Promozioni Mirate",
      description: "Crea campagne pubblicitarie specifiche per eventi, offerte speciali e promozioni dedicate agli studenti."
    },
    {
      icon: <Star className="h-6 w-6" />,
      title: "Visibilità Premium",
      description: "Ottieni maggiore visibilità per la tua attività attraverso posizionamenti strategici nella piattaforma."
    }
  ];

  const packages = [
    {
      name: "Basic",
      price: "€29",
      period: "/mese",
      description: "Perfetto per piccole attività che vogliono iniziare",
      features: [
        "Profilo business verificato",
        "Pubblicazione eventi base",
        "Supporto email",
        "Analytics di base"
      ],
      popular: false
    },
    {
      name: "Premium",
      price: "€69",
      period: "/mese",
      description: "Ideale per ristoranti e bar con eventi frequenti",
      features: [
        "Tutto del piano Basic",
        "Eventi in evidenza",
        "Banner pubblicitari",
        "Analytics avanzate",
        "Supporto telefonico",
        "Promozioni push"
      ],
      popular: true
    },
    {
      name: "Enterprise",
      price: "€149",
      period: "/mese",
      description: "Per grandi catene e attività con alta frequenza",
      features: [
        "Tutto del piano Premium",
        "Campagne pubblicitarie illimitate",
        "Account manager dedicato",
        "Integrazione API",
        "Report personalizzati",
        "Consulenza marketing"
      ],
      popular: false
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="pt-24">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-primary/10 via-background to-secondary/10 py-20">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-5xl font-bold mb-6">
              Promuovi la Tua Attività
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Raggiungi migliaia di studenti universitari e fai crescere il tuo business con UniCircle
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" onClick={() => document.getElementById('packages')?.scrollIntoView()}>
                Scopri i Piani
              </Button>
              <Button size="lg" variant="outline" onClick={() => document.getElementById('contact')?.scrollIntoView()}>
                Contattaci
              </Button>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold mb-4">Perché Scegliere UniCircle</h2>
              <p className="text-lg text-muted-foreground">
                La piattaforma ideale per connettere la tua attività con gli studenti
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {features.map((feature, index) => (
                <Card key={index} className="text-center hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary mb-4">
                      {feature.icon}
                    </div>
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-base leading-relaxed">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Packages Section */}
        <section id="packages" className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold mb-4">Piani Pubblicitari</h2>
              <p className="text-lg text-muted-foreground">
                Scegli il piano più adatto alle tue esigenze
              </p>
            </div>
            <div className="grid lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {packages.map((pkg, index) => (
                <Card key={index} className={`relative hover:shadow-lg transition-shadow ${pkg.popular ? 'border-primary shadow-md' : ''}`}>
                  {pkg.popular && (
                    <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary">
                      Più Popolare
                    </Badge>
                  )}
                  <CardHeader className="text-center">
                    <CardTitle className="text-2xl">{pkg.name}</CardTitle>
                    <div className="flex items-baseline justify-center">
                      <span className="text-4xl font-bold">{pkg.price}</span>
                      <span className="text-muted-foreground">{pkg.period}</span>
                    </div>
                    <CardDescription className="text-base">
                      {pkg.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <ul className="space-y-3">
                      {pkg.features.map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-center">
                          <CheckCircle className="h-5 w-5 text-primary mr-3 flex-shrink-0" />
                          <span className="text-sm">{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Button className="w-full" variant={pkg.popular ? "default" : "outline"}>
                      Inizia Ora
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Statistics Section */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold mb-4">I Nostri Numeri</h2>
            </div>
            <div className="grid md:grid-cols-4 gap-8 text-center">
              <div>
                <div className="text-4xl font-bold text-primary mb-2">5,000+</div>
                <div className="text-muted-foreground">Studenti Attivi</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-primary mb-2">200+</div>
                <div className="text-muted-foreground">Eventi Mensili</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-primary mb-2">50+</div>
                <div className="text-muted-foreground">Partner Attivi</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-primary mb-2">95%</div>
                <div className="text-muted-foreground">Soddisfazione Cliente</div>
              </div>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section id="contact" className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-3xl font-bold mb-6">Hai Domande?</h2>
              <p className="text-lg text-muted-foreground mb-8">
                Il nostro team è pronto ad aiutarti a trovare la soluzione perfetta per la tua attività
              </p>
              <div className="grid sm:grid-cols-2 gap-6">
                <Card className="text-center hover:shadow-lg transition-shadow cursor-pointer">
                  <CardContent className="pt-6">
                    <Mail className="h-8 w-8 text-primary mx-auto mb-4" />
                    <h3 className="font-semibold mb-2">Email</h3>
                    <p className="text-sm text-muted-foreground">business@unicircle.it</p>
                  </CardContent>
                </Card>
                <Card className="text-center hover:shadow-lg transition-shadow cursor-pointer">
                  <CardContent className="pt-6">
                    <Phone className="h-8 w-8 text-primary mx-auto mb-4" />
                    <h3 className="font-semibold mb-2">Telefono</h3>
                    <p className="text-sm text-muted-foreground">+39 02 1234 5678</p>
                  </CardContent>
                </Card>
              </div>
              <Button size="lg" className="mt-8">
                Richiedi una Consulenza Gratuita
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Advertising;