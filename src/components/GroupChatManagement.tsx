import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, Users } from 'lucide-react';
import { useGroupChat } from '@/hooks/useGroupChat';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import GroupChatWindow from './GroupChatWindow';

interface GroupChatManagementProps {
  eventId: string;
  eventTitle: string;
  isOrganizer: boolean;
  enableGroupChat: boolean;
  userIsParticipating: boolean;
  userStatus: string;
}

export const GroupChatManagement = ({ 
  eventId, 
  eventTitle, 
  isOrganizer, 
  enableGroupChat,
  userIsParticipating,
  userStatus
}: GroupChatManagementProps) => {
  const { user } = useAuth();
  const { groupChat, createGroupChat, participants, loading } = useGroupChat(eventId);
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateGroupChat = async () => {
    if (!user || !isOrganizer) return;
    
    setIsCreating(true);
    try {
      const success = await createGroupChat();
      if (success) {
        toast({
          title: "Chat di gruppo creata!",
          description: `La chat per "${eventTitle}" è ora attiva per tutti i partecipanti confermati.`
        });
      }
    } catch (error) {
      console.error('Error creating group chat:', error);
      toast({
        title: "Errore",
        description: "Impossibile creare la chat di gruppo",
        variant: "destructive"
      });
    } finally {
      setIsCreating(false);
    }
  };

  // Don't show if group chat is not enabled for this event or user is not participating
  if (!enableGroupChat || !userIsParticipating || userStatus === 'waitlist') {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            Chat di Gruppo
            {groupChat && (
              <Badge variant="secondary" className="ml-2">
                <Users className="w-3 h-3 mr-1" />
                {participants?.length || 0} membri
              </Badge>
            )}
          </CardTitle>
          
          {isOrganizer && !groupChat && (
            <Button 
              onClick={handleCreateGroupChat}
              disabled={isCreating || loading}
              size="sm"
              className="bg-primary hover:bg-primary/90"
            >
              {isCreating ? 'Creazione...' : 'Crea Chat'}
            </Button>
          )}
        </div>
      </CardHeader>
      
      <CardContent>
        {groupChat ? (
          <div className="space-y-4">
            <div className="h-96">
              <GroupChatWindow conversationId={groupChat.id} eventId={eventId} />
            </div>
            
            {isOrganizer && (
              <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                <p className="font-medium mb-1">💡 Funzioni organizzatore:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Moderare i messaggi</li>
                  <li>Gestire i partecipanti</li>
                  <li>La chat si aggiorna automaticamente con nuovi iscritti confermati</li>
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8">
            <MessageCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground mb-4">
              {isOrganizer 
                ? "La chat di gruppo non è ancora stata attivata. Creala per permettere ai partecipanti di comunicare!"
                : "La chat di gruppo non è ancora stata attivata dall'organizzatore."
              }
            </p>
            {!isOrganizer && (
              <p className="text-sm text-muted-foreground">
                Riceverai una notifica quando la chat sarà disponibile.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Export both named and default for compatibility
export default GroupChatManagement;