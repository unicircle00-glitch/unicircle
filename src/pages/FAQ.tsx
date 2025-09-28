import Navigation from "@/components/ui/navigation";
import BackButton from "@/components/BackButton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mail, MessageCircle } from "lucide-react";

const FAQ = () => {
  const faqSections = [
    {
      category: "Registrazione e Account",
      badge: "account",
      questions: [
        {
          question: "Come posso registrarmi su UniCircle?",
          answer: "Puoi registrarti facilmente cliccando su 'Accedi' nella barra di navigazione e selezionando 'Registrati'. Inserisci la tua email universitaria, crea una password sicura e completa il tuo profilo con le informazioni richieste."
        },
        {
          question: "Posso cambiare il mio nickname dopo la registrazione?",
          answer: "Sì, puoi modificare il tuo nickname e altre informazioni del profilo accedendo alla sezione 'Profilo' dal menu utente. Ricorda che il nickname deve essere unico sulla piattaforma."
        },
        {
          question: "Come posso recuperare la mia password?",
          answer: "Nella pagina di login, clicca su 'Password dimenticata?' e inserisci la tua email. Riceverai un link per reimpostare la password. Se non ricevi l'email, controlla la cartella spam."
        },
        {
          question: "Posso eliminare il mio account?",
          answer: "Sì, puoi eliminare il tuo account andando nelle impostazioni del profilo e selezionando 'Elimina Account'. Questa azione è irreversibile e cancellerà tutti i tuoi dati."
        }
      ]
    },
    {
      category: "Eventi e Attività",
      badge: "eventi",
      questions: [
        {
          question: "Come posso creare un evento?",
          answer: "Clicca su 'Crea Evento' nella barra di navigazione. Compila tutti i campi richiesti: titolo, descrizione, data, luogo, numero massimo di partecipanti e categoria dell'evento. Una volta pubblicato, gli altri studenti potranno visualizzarlo e partecipare."
        },
        {
          question: "Posso modificare un evento dopo averlo creato?",
          answer: "Sì, puoi modificare i dettagli del tuo evento fino a 24 ore prima dell'inizio. Vai nella sezione 'I Miei Eventi' nel tuo profilo e clicca su 'Modifica'. Le modifiche verranno notificate ai partecipanti."
        },
        {
          question: "Come faccio a partecipare a un evento?",
          answer: "Cerca l'evento che ti interessa nella sezione 'Eventi', clicca su di esso per vedere i dettagli e poi su 'Partecipa'. Riceverai una conferma via email e potrai chattare con gli altri partecipanti."
        },
        {
          question: "Come funzionano gli eventi a pagamento?",
          answer: "Per gli eventi a pagamento, il pagamento viene gestito direttamente tra l'organizzatore e i partecipanti. UniCircle facilita solo il contatto e la prenotazione. L'organizzatore comunicherà le modalità di pagamento (contanti all'ingresso, bonifico anticipato, etc.) nella descrizione dell'evento o tramite chat."
        },
        {
          question: "Posso annullare la mia partecipazione a un evento?",
          answer: "Sì, puoi annullare la tua partecipazione fino a 2 ore prima dell'inizio dell'evento. Vai nei dettagli dell'evento e clicca su 'Annulla Partecipazione'. Per eventi a pagamento, contatta direttamente l'organizzatore per eventuali rimborsi."
        }
      ]
    },
    {
      category: "Tutor e Lezioni",
      badge: "tutor",
      questions: [
        {
          question: "Come posso diventare un tutor?",
          answer: "Per diventare tutor, vai nella sezione 'Tutor' e clicca su 'Diventa Tutor'. Dovrai completare il tuo profilo con le materie che insegni, la tua esperienza e le tue tariffe. Il tuo profilo verrà verificato dal nostro team entro 24-48 ore."
        },
        {
          question: "Come funzionano i pagamenti per le lezioni?",
          answer: "I pagamenti per le lezioni vengono gestiti direttamente tra tutor e studente. UniCircle facilita il contatto e la prenotazione, ma il pagamento avviene offline secondo gli accordi presi tra le parti (contanti, bonifico, etc.). Questo permette maggiore flessibilità e tariffe più convenienti."
        },
        {
          question: "Cosa succede se devo annullare una lezione?",
          answer: "Se devi annullare una lezione, fallo almeno 24 ore prima. Lo studente riceverà un rimborso completo. Annullamenti frequenti all'ultimo minuto possono comportare la sospensione del profilo tutor."
        },
        {
          question: "Come posso lasciare una recensione a un tutor?",
          answer: "Dopo aver completato una lezione, riceverai una notifica per lasciare una recensione. Puoi valutare il tutor da 1 a 5 stelle e scrivere un commento per aiutare altri studenti nella scelta."
        }
      ]
    },
    {
      category: "Commissioni e Costi",
      badge: "pagamenti",
      questions: [
        {
          question: "Ci sono costi per utilizzare UniCircle?",
          answer: "No! UniCircle è completamente gratuito per tutti gli utenti. Non ci sono costi di registrazione, commissioni sui contatti o tariffe nascoste. Il nostro servizio è interamente gratuito per studenti, tutor e attività."
        },
        {
          question: "Come vengono gestiti i pagamenti?",
          answer: "UniCircle non gestisce transazioni monetarie né per eventi né per lezioni di tutoring. Tutti i pagamenti avvengono direttamente tra le parti interessate (studenti-tutor, partecipanti-organizzatori). Questo mantiene il servizio completamente gratuito e offre maggiore flessibilità."
        },
        {
          question: "Perché non gestite i pagamenti direttamente?",
          answer: "Abbiamo scelto di non gestire pagamenti diretti per mantenere il servizio completamente gratuito e permettere maggiore flessibilità negli accordi tra tutor e studenti. Questo elimina commissioni e costi aggiuntivi per tutti."
        },
        {
          question: "Come posso essere sicuro nelle transazioni?",
          answer: "Ti consigliamo di comunicare sempre attraverso la piattaforma UniCircle prima di incontrarti. Per le lezioni, preferisci luoghi pubblici o online. Per i pagamenti, utilizza metodi tracciabili come bonifici quando possibile."
        }
      ]
    }
  ];

  const getBadgeColor = (badge: string) => {
    const colors = {
      account: 'bg-blue-100 text-blue-800',
      eventi: 'bg-green-100 text-green-800',
      tutor: 'bg-purple-100 text-purple-800',
      pagamenti: 'bg-orange-100 text-orange-800'
    };
    return colors[badge as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-4xl mx-auto">
          {/* Back Button */}
          <div className="mb-6">
            <BackButton showText />
          </div>
          
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Centro Assistenza</h1>
            <p className="text-lg text-muted-foreground">
              Trova le risposte alle domande più frequenti su UniCircle
            </p>
          </div>

          <div className="space-y-8">
            {faqSections.map((section, sectionIndex) => (
              <Card key={sectionIndex} className="overflow-hidden">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Badge className={getBadgeColor(section.badge)}>
                      {section.category}
                    </Badge>
                    <CardTitle className="text-xl">{section.category}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    {section.questions.map((faq, faqIndex) => (
                      <AccordionItem key={faqIndex} value={`${sectionIndex}-${faqIndex}`}>
                        <AccordionTrigger className="text-left">
                          {faq.question}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground leading-relaxed">
                          {faq.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Contact Support */}
          <Card className="mt-12 bg-muted/50">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Non trovi la risposta che cerchi?</CardTitle>
              <CardDescription className="text-base">
                Il nostro team di supporto è qui per aiutarti
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <div className="text-center">
                <p className="text-lg font-medium">
                  Email: unicircle00@gmail.com
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
                Tempo di risposta medio: 2-4 ore durante gli orari lavorativi
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default FAQ;