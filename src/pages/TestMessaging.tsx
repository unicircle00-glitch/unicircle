import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useMessaging } from '@/hooks/useMessaging';
import { useConversations } from '@/hooks/useConversations';
import Navigation from '@/components/ui/navigation';
import { StartChatButton } from '@/components/StartChatButton';
import { QuickMessageDialog } from '@/components/QuickMessageDialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, Users, Send } from 'lucide-react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

const TestMessaging = () => {
  const { user } = useAuth();
  const { sendDirectMessage, sending } = useMessaging();
  const { conversations, loading, getTotalUnreadCount } = useConversations();
  const [testUserId, setTestUserId] = useState('');
  const [testMessage, setTestMessage] = useState('Ciao! Questo è un messaggio di test.');

  const handleDirectSend = async () => {
    if (!testUserId || !testMessage) return;

    const result = await sendDirectMessage({
      recipientUserId: testUserId,
      content: testMessage
    });

    if (result.success) {
      alert('Messaggio inviato con successo!');
      setTestMessage('');
    } else {
      alert(`Errore: ${result.error}`);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="pt-20 pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardContent className="p-8 text-center">
                <p>Devi essere autenticato per testare il sistema di messaggistica</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      
      <main className="pt-20 pb-16 px-4">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="text-center">
            <h1 className="text-3xl font-bold mb-2">Test Sistema Messaggistica</h1>
            <p className="text-muted-foreground">
              Testa le funzionalità di chat e messaggistica del sistema
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Test Direct Messaging */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Send className="w-5 h-5" />
                  Test Invio Diretto
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium">ID Utente Destinatario</label>
                  <Input 
                    placeholder="Inserisci l'ID dell'utente destinatario"
                    value={testUserId}
                    onChange={(e) => setTestUserId(e.target.value)}
                  />
                </div>
                
                <div>
                  <label className="text-sm font-medium">Messaggio</label>
                  <Textarea 
                    placeholder="Inserisci il messaggio di test"
                    value={testMessage}
                    onChange={(e) => setTestMessage(e.target.value)}
                    rows={3}
                  />
                </div>

                <Button 
                  onClick={handleDirectSend}
                  disabled={!testUserId || !testMessage || sending}
                  className="w-full"
                >
                  {sending ? 'Invio...' : 'Invia Messaggio Test'}
                </Button>
              </CardContent>
            </Card>

            {/* Test Components */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageCircle className="w-5 h-5" />
                  Test Componenti
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">StartChatButton</label>
                  <StartChatButton
                    targetUserId={testUserId || 'test-user-id'}
                    targetUserName="Utente Test"
                    variant="outline"
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">QuickMessageDialog</label>
                  <QuickMessageDialog
                    targetUserId={testUserId || 'test-user-id'}
                    targetUserName="Utente Test"
                    variant="default"
                    size="sm"
                  />
                </div>

                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    <strong>Il tuo ID utente:</strong> {user.id}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Conversations Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Le Tue Conversazioni
                </div>
                <Badge variant="secondary">
                  {getTotalUnreadCount()} non letti
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center text-muted-foreground">Caricamento conversazioni...</p>
              ) : conversations.length === 0 ? (
                <p className="text-center text-muted-foreground">Nessuna conversazione trovata</p>
              ) : (
                <div className="space-y-3">
                  {conversations.slice(0, 5).map((conv) => (
                    <div 
                      key={conv.conversation_id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium">
                          {conv.conversation_type === 'group' 
                            ? conv.title 
                            : conv.other_user_display_name || 'Utente'
                          }
                        </p>
                        <p className="text-sm text-muted-foreground truncate">
                          {conv.last_message_content || 'Nessun messaggio'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(conv.last_message_created_at), 'dd/MM/yyyy HH:mm', { locale: it })}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {conv.unread_count > 0 && (
                          <Badge variant="default" className="text-xs">
                            {conv.unread_count}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-xs">
                          {conv.conversation_type}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {conversations.length > 5 && (
                    <p className="text-center text-sm text-muted-foreground">
                      ... e altre {conversations.length - 5} conversazioni
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Instructions */}
          <Card>
            <CardHeader>
              <CardTitle>Come testare</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p><strong>1.</strong> Copia il tuo ID utente mostrato sopra</p>
              <p><strong>2.</strong> Aprdi un'altra finestra/tab in incognito e registra un altro utente</p>
              <p><strong>3.</strong> Usa l'ID del primo utente nel campo "ID Utente Destinatario"</p>
              <p><strong>4.</strong> Testa l'invio di messaggi tra i due utenti</p>
              <p><strong>5.</strong> Verifica che le chat appaiano in tempo reale nell'elenco conversazioni</p>
              <p><strong>6.</strong> Testa i badge di notifica e i messaggi non letti</p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default TestMessaging;