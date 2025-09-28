import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import BackButton from '@/components/BackButton';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { MessageSquare, Send } from 'lucide-react';

const Feedback = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.message.trim()) {
      toast.error('Il messaggio è obbligatorio');
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.functions.invoke('send-feedback', {
        body: {
          name: formData.name || 'Anonimo',
          email: formData.email || 'Non fornita',
          message: formData.message
        }
      });

      if (error) {
        console.error('Errore invio feedback:', error);
        toast.error('Errore durante l\'invio del feedback. Riprova più tardi.');
        return;
      }

      // Reset form
      setFormData({
        name: '',
        email: '',
        message: ''
      });

      toast.success('Grazie per il tuo feedback! Il team UniCircle lo ha ricevuto.');
      
    } catch (error) {
      console.error('Errore invio feedback:', error);
      toast.error('Errore durante l\'invio del feedback. Riprova più tardi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <BackButton />
      
      <div className="mt-6">
        <Card className="border-border/40">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-primary/10 p-3">
                <MessageSquare className="h-8 w-8 text-primary" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold">Feedback</CardTitle>
            <CardDescription className="text-muted-foreground">
              Il tuo feedback è prezioso per migliorare UniCircle. Condividi con noi le tue idee, suggerimenti o segnalazioni.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="name" className="text-sm font-medium">
                  Nome (opzionale)
                </Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Il tuo nome"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="email" className="text-sm font-medium">
                  Email (opzionale)
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="la-tua-email@esempio.com"
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Fornisci la tua email se desideri ricevere una risposta
                </p>
              </div>

              <div>
                <Label htmlFor="message" className="text-sm font-medium">
                  Messaggio <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange}
                  placeholder="Scrivi il tuo feedback, suggerimento o segnalazione..."
                  className="mt-1 min-h-[120px] resize-none"
                  required
                />
              </div>

              <Button 
                type="submit" 
                className="w-full"
                disabled={isSubmitting || !formData.message.trim()}
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                    Invio in corso...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Invia Feedback
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Feedback;