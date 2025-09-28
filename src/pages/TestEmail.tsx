import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { EmailNotificationSettings } from "@/components/EmailNotificationSettings";
import { useEmailSender } from "@/hooks/useEmailSender";
import { useEmailStatus } from "@/hooks/useEmailStatus";
import { useAuth } from "@/hooks/useAuth";
import { Mail, Send, Clock, CheckCircle, XCircle, AlertCircle, Eye, Mouse } from "lucide-react";
import { format } from "date-fns";
import { it } from "date-fns/locale";

export default function TestEmail() {
  const { user } = useAuth();
  const { sendEmail, sendTemplateEmail, resendFailedEmail } = useEmailSender();
  const { emailEvents, stats, loading, getStatusColor, getStatusLabel } = useEmailStatus();
  
  const [testEmail, setTestEmail] = useState("");
  const [testSubject, setTestSubject] = useState("Test Email da UniCircle");
  const [testMessage, setTestMessage] = useState("Questo è un messaggio di test per verificare il funzionamento del sistema email.");
  const [sending, setSending] = useState(false);

  const handleSendTestEmail = async () => {
    if (!testEmail || !testSubject) return;

    setSending(true);
    try {
      await sendTemplateEmail(
        testEmail,
        testSubject,
        'notification',
        {
          user_name: user?.user_metadata?.display_name || 'Test User',
          title: testSubject,
          message: testMessage,
          action_url: 'https://unicircle.it'
        },
        'test'
      );
    } finally {
      setSending(false);
    }
  };

  const handleResendEmail = async (eventId: string) => {
    await resendFailedEmail(eventId);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent':
        return <Send className="h-4 w-4" />;
      case 'delivered':
        return <CheckCircle className="h-4 w-4" />;
      case 'opened':
        return <Eye className="h-4 w-4" />;
      case 'clicked':
        return <Mouse className="h-4 w-4" />;
      case 'failed':
        return <XCircle className="h-4 w-4" />;
      case 'pending':
        return <Clock className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Accesso Richiesto</CardTitle>
            <CardDescription>
              Effettua il login per accedere al test del sistema email
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <div className="flex items-center space-x-2 mb-6">
        <Mail className="h-6 w-6 text-primary" />
        <h1 className="text-3xl font-bold">Sistema Email - Test & Monitoraggio</h1>
      </div>

      {/* Email Test */}
      <Card>
        <CardHeader>
          <CardTitle>🧪 Test Invio Email</CardTitle>
          <CardDescription>
            Invia una email di test per verificare il funzionamento del sistema
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="test-email">Email destinatario</Label>
              <Input
                id="test-email"
                type="email"
                placeholder="test@example.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="test-subject">Oggetto</Label>
              <Input
                id="test-subject"
                placeholder="Oggetto dell'email"
                value={testSubject}
                onChange={(e) => setTestSubject(e.target.value)}
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="test-message">Messaggio</Label>
            <Textarea
              id="test-message"
              placeholder="Contenuto del messaggio di test"
              value={testMessage}
              onChange={(e) => setTestMessage(e.target.value)}
              rows={3}
            />
          </div>

          <Button 
            onClick={handleSendTestEmail} 
            disabled={!testEmail || !testSubject || sending}
            className="w-full md:w-auto"
          >
            <Send className="h-4 w-4 mr-2" />
            {sending ? 'Invio in corso...' : 'Invia Email di Test'}
          </Button>
        </CardContent>
      </Card>

      {/* Email Stats */}
      <Card>
        <CardHeader>
          <CardTitle>📊 Statistiche Email</CardTitle>
          <CardDescription>
            Panoramica dello stato delle tue email
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
              <div className="text-xs text-muted-foreground">Totali</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.sent}</div>
              <div className="text-xs text-muted-foreground">Inviate</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-emerald-600">{stats.delivered}</div>
              <div className="text-xs text-muted-foreground">Consegnate</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{stats.opened}</div>
              <div className="text-xs text-muted-foreground">Aperte</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-600">{stats.clicked}</div>
              <div className="text-xs text-muted-foreground">Click</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
              <div className="text-xs text-muted-foreground">Fallite</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
              <div className="text-xs text-muted-foreground">In attesa</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-600">{stats.suppressed}</div>
              <div className="text-xs text-muted-foreground">Soppresse</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Email Events */}
      <Card>
        <CardHeader>
          <CardTitle>📧 Eventi Email Recenti</CardTitle>
          <CardDescription>
            Le tue email più recenti e il loro stato
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-pulse">Caricamento eventi email...</div>
            </div>
          ) : emailEvents.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nessuna email trovata. Invia una email di test per iniziare!
            </div>
          ) : (
            <div className="space-y-3">
              {emailEvents.slice(0, 10).map((event) => (
                <div
                  key={event.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <div className={getStatusColor(event.status)}>
                        {getStatusIcon(event.status)}
                      </div>
                      <span className="font-medium truncate">{event.subject}</span>
                    </div>
                    <div className="text-sm text-muted-foreground mb-1">
                      A: {event.email_address} • Tipo: {event.email_type}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(event.created_at), 'dd MMM yyyy HH:mm', { locale: it })}
                      {event.retry_count > 0 && ` • Retry: ${event.retry_count}/${event.max_retries}`}
                    </div>
                    {event.failure_reason && (
                      <div className="text-xs text-red-600 mt-1">
                        {event.failure_reason}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline" className={getStatusColor(event.status)}>
                      {getStatusLabel(event.status)}
                    </Badge>
                    {event.status === 'failed' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleResendEmail(event.id)}
                      >
                        Reinvia
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Email Preferences */}
      <EmailNotificationSettings />

      {/* System Info */}
      <Card>
        <CardHeader>
          <CardTitle>⚙️ Informazioni Sistema</CardTitle>
          <CardDescription>
            Dettagli tecnici del sistema email
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-medium mb-2">🔧 Configurazione</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Provider: Resend</li>
                <li>• Dominio: unicircle.it</li>
                <li>• Mittente: noreply@unicircle.it</li>
                <li>• Template engine: Interno</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">🔄 Retry & Queue</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Max retry: 3 tentativi</li>
                <li>• Backoff: 5s, 15s, 60s, 300s</li>
                <li>• Queue processing: Automatico</li>
                <li>• Tracking: Aperture e click</li>
              </ul>
            </div>
          </div>
          
          <div className="bg-muted/50 p-4 rounded-lg">
            <h4 className="font-medium mb-2">🛡️ Sicurezza & Privacy</h4>
            <ul className="space-y-1 text-sm text-muted-foreground">
              <li>• Soppressione automatica per bounce/spam</li>
              <li>• Verifica SPF/DKIM/DMARC configurata</li>
              <li>• Webhook sicuri per status updates</li>
              <li>• Rispetto delle preferenze utente</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}