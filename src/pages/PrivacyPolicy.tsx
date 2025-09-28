import Navigation from "@/components/ui/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>
            <div className="flex items-center justify-center gap-4">
              <p className="text-lg text-muted-foreground">
                Ultima modifica: 11 Gennaio 2025
              </p>
              <Badge>GDPR Compliant</Badge>
            </div>
          </div>

          <div className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Introduzione</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  UniCircle ("noi", "nostro", "UniCircle") rispetta la tua privacy e si impegna a proteggere 
                  i tuoi dati personali. Questa Privacy Policy spiega come raccogliamo, utilizziamo e proteggiamo 
                  le tue informazioni quando utilizzi il nostro servizio.
                </p>
                <p>
                  Questa policy è conforme al Regolamento Generale sulla Protezione dei Dati (GDPR) dell'Unione Europea 
                  e alle normative italiane sulla privacy.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>1. Titolare del Trattamento</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p><strong>UniCircle</strong></p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>2. Dati Raccolti</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <h4 className="font-semibold text-foreground">Dati forniti direttamente:</h4>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Nome, cognome, nickname</li>
                  <li>Indirizzo email (preferibilmente universitario)</li>
                  <li>Numero di telefono</li>
                  <li>Università e corso di studio</li>
                  <li>Foto profilo e biografia</li>
                  <li>Informazioni sui servizi di tutoring offerti</li>
                </ul>

                <h4 className="font-semibold text-foreground">Dati raccolti automaticamente:</h4>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Indirizzo IP e informazioni del dispositivo</li>
                  <li>Dati di navigazione e utilizzo della piattaforma</li>
                  <li>Log delle attività e interazioni</li>
                  <li>Cookies e tecnologie simili</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>3. Finalità del Trattamento</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>Utilizziamo i tuoi dati per:</p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><strong>Fornitura del servizio:</strong> Gestione account, eventi, messaggistica</li>
                  <li><strong>Pagamenti:</strong> Elaborazione transazioni per servizi di tutoring</li>
                  <li><strong>Comunicazioni:</strong> Notifiche, aggiornamenti, supporto clienti</li>
                  <li><strong>Sicurezza:</strong> Prevenzione frodi e protezione della piattaforma</li>
                  <li><strong>Miglioramento:</strong> Analytics per ottimizzare l'esperienza utente</li>
                  <li><strong>Marketing:</strong> Solo con consenso esplicito</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>4. Base Giuridica</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>Il trattamento dei dati si basa su:</p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><strong>Contratto:</strong> Per la fornitura dei servizi richiesti</li>
                  <li><strong>Interesse legittimo:</strong> Per la sicurezza e il miglioramento del servizio</li>
                  <li><strong>Consenso:</strong> Per marketing e cookies non essenziali</li>
                  <li><strong>Obbligo legale:</strong> Per adempimenti fiscali e normativi</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>5. Condivisione dei Dati</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>I tuoi dati possono essere condivisi con:</p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><strong>Altri utenti:</strong> Informazioni di profilo pubbliche (nome, bio, università)</li>
                  <li><strong>Fornitori di servizi:</strong> Provider di pagamento, hosting, analytics</li>
                  <li><strong>Autorità competenti:</strong> Solo se richiesto per legge</li>
                </ul>
                <p className="mt-4">
                  <strong>Non vendiamo mai i tuoi dati a terze parti per scopi commerciali.</strong>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>6. Cookies</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>Utilizziamo diversi tipi di cookies:</p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><strong>Essenziali:</strong> Necessari per il funzionamento del sito</li>
                  <li><strong>Prestazioni:</strong> Per analytics e miglioramento dell'esperienza</li>
                  <li><strong>Funzionalità:</strong> Per ricordare le tue preferenze</li>
                  <li><strong>Marketing:</strong> Solo con tuo consenso</li>
                </ul>
                <p>
                  Puoi gestire le preferenze sui cookies nelle impostazioni del tuo browser 
                  o tramite il nostro banner di consenso.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>7. I Tuoi Diritti</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>Ai sensi del GDPR, hai diritto a:</p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><strong>Accesso:</strong> Ottenere copia dei tuoi dati personali</li>
                  <li><strong>Rettifica:</strong> Correggere dati inesatti o incompleti</li>
                  <li><strong>Cancellazione:</strong> Richiedere l'eliminazione dei tuoi dati</li>
                  <li><strong>Limitazione:</strong> Limitare il trattamento in certe circostanze</li>
                  <li><strong>Portabilità:</strong> Ricevere i tuoi dati in formato strutturato</li>
                  <li><strong>Opposizione:</strong> Opporti al trattamento per marketing</li>
                  <li><strong>Revoca consenso:</strong> Revocare il consenso in qualsiasi momento</li>
                </ul>
                <p className="mt-4">
                  Per esercitare questi diritti, contattaci a: <strong>privacy@unicircle.it</strong>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>8. Sicurezza dei Dati</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>Implementiamo misure di sicurezza appropriate:</p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Crittografia SSL/TLS per le comunicazioni</li>
                  <li>Hashing delle password con algoritmi sicuri</li>
                  <li>Accesso limitato ai dati da parte del personale</li>
                  <li>Backup regolari e disaster recovery</li>
                  <li>Monitoraggio continuo per attività sospette</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>9. Conservazione dei Dati</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>Conserviamo i tuoi dati per:</p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><strong>Account attivi:</strong> Fino alla cancellazione dell'account</li>
                  <li><strong>Dati di fatturazione:</strong> 10 anni per obblighi fiscali</li>
                  <li><strong>Log di sicurezza:</strong> 2 anni per sicurezza del sistema</li>
                  <li><strong>Dati anonimi:</strong> Indefinitamente per analytics</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>10. Trasferimenti Internazionali</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  I tuoi dati sono principalmente elaborati all'interno dell'UE. 
                  Eventuali trasferimenti verso paesi terzi avvengono solo con adeguate garanzie 
                  (Standard Contractual Clauses, Adequacy Decisions).
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>11. Modifiche alla Policy</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>
                  Possiamo aggiornare questa Privacy Policy periodicamente. 
                  Le modifiche significative saranno notificate tramite email o notifica sulla piattaforma.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>12. Contatti</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-muted-foreground">
                <p>Per qualsiasi domanda sulla privacy:</p>
                <div className="space-y-2">
                  <p><strong>Email:</strong> unicircle00@gmail.com</p>
                </div>
                <p className="mt-4">
                  Hai anche il diritto di presentare reclamo al Garante per la Protezione dei Dati Personali 
                  se ritieni che il trattamento dei tuoi dati violi la normativa sulla privacy.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PrivacyPolicy;