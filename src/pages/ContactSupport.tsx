import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Send, Mail, Phone, Clock, MapPin } from "lucide-react";
import Navigation from "@/components/ui/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const ContactSupport = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    category: '',
    subject: '',
    message: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Simulate form submission
    toast.success("Messaggio inviato! Ti risponderemo entro 24 ore.");
    
    // Reset form
    setFormData({
      name: '',
      email: '',
      category: '',
      subject: '',
      message: ''
    });
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const contactMethods = [
    {
      icon: <Mail className="h-6 w-6" />,
      title: "Email",
      description: "Per domande generali e supporto",
      contact: "support@unicircle.it",
      responseTime: "Risposta entro 4-6 ore"
    },
    {
      icon: <Phone className="h-6 w-6" />,
      title: "Telefono",
      description: "Per urgenze e supporto immediato",
      contact: "+39 02 1234 5678",
      responseTime: "Lun-Ven 9:00-18:00"
    },
    {
      icon: <Clock className="h-6 w-6" />,
      title: "Chat Live",
      description: "Chat in tempo reale con il nostro team",
      contact: "Disponibile sul sito",
      responseTime: "Tempo reale"
    }
  ];

  const faqLinks = [
    { title: "Come creare un evento", href: "/faq#eventi" },
    { title: "Problemi con i pagamenti", href: "/faq#pagamenti" },
    { title: "Gestione account", href: "/faq#account" },
    { title: "Servizi di tutoring", href: "/faq#tutor" }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Contatta il Supporto</h1>
            <p className="text-lg text-muted-foreground">
              Siamo qui per aiutarti. Scegli il metodo di contatto più adatto alle tue esigenze.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">Invia un Messaggio</CardTitle>
                <CardDescription>
                  Compila il modulo sottostante e ti risponderemo il prima possibile
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Nome Completo</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        placeholder="Il tuo nome"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        placeholder="la.tua@email.com"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Categoria</Label>
                    <Select value={formData.category} onValueChange={(value) => handleInputChange('category', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleziona una categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="account">Problemi con l'account</SelectItem>
                        <SelectItem value="events">Eventi e prenotazioni</SelectItem>
                        <SelectItem value="tutoring">Servizi di tutoring</SelectItem>
                        <SelectItem value="payments">Pagamenti e rimborsi</SelectItem>
                        <SelectItem value="technical">Problemi tecnici</SelectItem>
                        <SelectItem value="business">Partnership aziendali</SelectItem>
                        <SelectItem value="other">Altro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="subject">Oggetto</Label>
                    <Input
                      id="subject"
                      value={formData.subject}
                      onChange={(e) => handleInputChange('subject', e.target.value)}
                      placeholder="Breve descrizione del problema"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message">Messaggio</Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      onChange={(e) => handleInputChange('message', e.target.value)}
                      placeholder="Descrivi in dettaglio il tuo problema o domanda..."
                      rows={5}
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full">
                    <Send className="h-4 w-4 mr-2" />
                    Invia Messaggio
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Contact Methods and Info */}
            <div className="space-y-8">
              {/* Contact Methods */}
              <div className="space-y-6">
                <h3 className="text-2xl font-semibold">Altri Modi per Contattarci</h3>
                <div className="space-y-4">
                  {contactMethods.map((method, index) => (
                    <Card key={index} className="hover:shadow-md transition-shadow">
                      <CardContent className="pt-6">
                        <div className="flex items-start space-x-4">
                          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary flex-shrink-0">
                            {method.icon}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold mb-1">{method.title}</h4>
                            <p className="text-sm text-muted-foreground mb-2">{method.description}</p>
                            <p className="font-medium">{method.contact}</p>
                            <p className="text-xs text-muted-foreground">{method.responseTime}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* FAQ Quick Links */}
              <Card>
                <CardHeader>
                  <CardTitle>Domande Frequenti</CardTitle>
                  <CardDescription>
                    Forse la risposta che cerchi è già nelle nostre FAQ
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {faqLinks.map((link, index) => (
                      <Button
                        key={index}
                        variant="ghost"
                        className="w-full justify-start text-left"
                        onClick={() => navigate(link.href)}
                      >
                        {link.title}
                      </Button>
                    ))}
                  </div>
                  <Button 
                    className="w-full mt-4" 
                    variant="outline"
                    onClick={() => navigate('/faq')}
                  >
                    Visualizza Tutte le FAQ
                  </Button>
                </CardContent>
              </Card>

              {/* Office Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Informazioni Ufficio</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-start space-x-3">
                    <MapPin className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
                    <div>
                      <p className="font-medium">UniCircle</p>
                      <p className="text-sm text-muted-foreground">
                        Via delle Università 123<br />
                        20100 Milano, Italia
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        Orari: Lunedì - Venerdì, 9:00 - 18:00
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ContactSupport;