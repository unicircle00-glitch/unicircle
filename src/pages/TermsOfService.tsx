import Navigation from "@/components/ui/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const TermsOfService = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Termini di Servizio</h1>
            <p className="text-lg text-muted-foreground">
              Ultima modifica: 11 Gennaio 2025
            </p>
          </div>

          <div className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>1. Accettazione dei Termini</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  Utilizzando UniCircle ("il Servizio"), accetti di essere vincolato da questi Termini di Servizio ("Termini"). 
                  Se non accetti tutti i termini e le condizioni di questo accordo, non potrai utilizzare il Servizio.
                </p>
                <p>
                  UniCircle è gestita da UniCircle ("Società", "noi", "nostro"). Il Servizio è offerto 
                  subordinatamente alla tua accettazione senza modifiche dei termini, condizioni e avvisi qui contenuti.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>2. Descrizione del Servizio</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  UniCircle è una piattaforma digitale che connette studenti universitari, tutor e attività commerciali 
                  per facilitare l'organizzazione di eventi, sessioni di tutoring e networking sociale.
                </p>
                <p>
                  Il Servizio include:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Creazione e partecipazione a eventi studenteschi</li>
                  <li>Prenotazione e offerta di servizi di tutoring</li>
                  <li>Networking e messaggistica tra utenti</li>
                  <li>Promozione di attività commerciali partner</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>3. Registrazione e Account</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  Per utilizzare il Servizio, devi:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Avere almeno 18 anni o essere uno studente universitario maggiorenne</li>
                  <li>Fornire informazioni accurate e complete durante la registrazione</li>
                  <li>Mantenere aggiornate le tue informazioni di account</li>
                  <li>Essere responsabile della sicurezza della tua password</li>
                  <li>Notificare immediatamente qualsiasi uso non autorizzato del tuo account</li>
                </ul>
                <p>
                  Ci riserviamo il diritto di sospendere o terminare account che violano questi termini.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>4. Condotta degli Utenti</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  Gli utenti si impegnano a:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Utilizzare il Servizio in modo legale e rispettoso</li>
                  <li>Non pubblicare contenuti offensivi, discriminatori o inappropriati</li>
                  <li>Non utilizzare il Servizio per scopi commerciali non autorizzati</li>
                  <li>Rispettare i diritti di proprietà intellettuale di terzi</li>
                  <li>Non tentare di violare la sicurezza del sistema</li>
                </ul>
                <p>
                  È vietato:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Creare account multipli o falsi</li>
                  <li>Molestare o intimorire altri utenti</li>
                  <li>Pubblicare spam o contenuti non pertinenti</li>
                  <li>Utilizzare bot o sistemi automatizzati</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>5. Servizi di Tutoring</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  I servizi di tutoring sono forniti direttamente dai tutor registrati. UniCircle facilita la connessione 
                  ma non è responsabile per la qualità o l'efficacia delle lezioni.
                </p>
                <p>
                  Termini specifici per tutor:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Devono possedere le competenze dichiarate nelle materie insegnate</li>
                  <li>Sono responsabili del contenuto e della qualità delle lezioni</li>
                  <li>Devono rispettare gli orari concordati</li>
                  <li>Accettano una commissione del 10% sui pagamenti ricevuti</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>6. Pagamenti e Rimborsi</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  I pagamenti sono elaborati attraverso fornitori di servizi di pagamento terzi sicuri. 
                  UniCircle non memorizza informazioni di pagamento sensibili.
                </p>
                <p>
                  Politica rimborsi:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Rimborso completo per annullamenti entro 24 ore dalla prenotazione</li>
                  <li>Rimborso parziale per annullamenti da parte del tutor con meno di 24 ore di preavviso</li>
                  <li>Nessun rimborso per mancata partecipazione senza preavviso</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>7. Proprietà Intellettuale</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  Il Servizio e tutti i suoi contenuti, caratteristiche e funzionalità sono di proprietà di UniCircle 
                  e sono protetti da copyright, marchi registrati e altre leggi sulla proprietà intellettuale.
                </p>
                <p>
                  Gli utenti mantengono i diritti sui contenuti che pubblicano, ma concedono a UniCircle 
                  una licenza non esclusiva per utilizzare, modificare e distribuire tali contenuti nell'ambito del Servizio.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>8. Limitazione di Responsabilità</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  UniCircle non sarà responsabile per danni diretti, indiretti, incidentali o consequenziali 
                  derivanti dall'uso del Servizio, inclusi ma non limitati a:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Perdita di dati o profitti</li>
                  <li>Interruzioni del servizio</li>
                  <li>Comportamenti di altri utenti</li>
                  <li>Contenuti di terze parti</li>
                </ul>
                <p>
                  La nostra responsabilità totale non supererà l'importo pagato negli ultimi 12 mesi.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>9. Modifiche ai Termini</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  Ci riserviamo il diritto di modificare questi Termini in qualsiasi momento. 
                  Le modifiche saranno effettive immediatamente dopo la pubblicazione sulla piattaforma.
                </p>
                <p>
                  L'uso continuato del Servizio dopo le modifiche costituisce accettazione dei nuovi Termini.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>10. Contatti</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  Per domande sui Termini di Servizio, contattaci a:
                </p>
                <div className="space-y-2">
                  <p><strong>Email:</strong> legal@unicircle.it</p>
                  <p><strong>Indirizzo:</strong> Via delle Università 123, 20100 Milano, Italia</p>
                  <p><strong>Telefono:</strong> +39 02 1234 5678</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default TermsOfService;