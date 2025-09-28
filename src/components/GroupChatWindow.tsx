import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useMessages } from '@/hooks/useMessages';
import { useGroupChat } from '@/hooks/useGroupChat';
import { useProfiles } from '@/hooks/useProfiles';
import { useConversations } from '@/hooks/useConversations';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Send, MoreVertical, Users, Shield, Trash2, MessageSquareOff, Clock, UserMinus, Volume2, VolumeX, LogOut } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { it } from 'date-fns/locale';
import { toast } from "@/hooks/use-toast";
import { useContentModeration } from '@/hooks/useContentModeration';

interface GroupChatWindowProps {
  conversationId: string;
  eventId: string;
}

const GroupChatWindow = ({ conversationId, eventId }: GroupChatWindowProps) => {
  const { user } = useAuth();
  const { messages, loading: messagesLoading, sendMessage, markMessagesAsRead } = useMessages(conversationId);
  const { groupChat, participants, loading: chatLoading, isModerator, muteParticipant, unmuteParticipant, removeParticipant, deleteMessage, disableGroupChat } = useGroupChat(eventId);
  const { fetchUserProfile } = useProfiles();
  const { moderateText, moderating } = useContentModeration();
  const navigate = useNavigate();
  const { fetchConversations } = useConversations();
  
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [profilesMap, setProfilesMap] = useState<Record<string, any>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Mark messages as read when chat is opened and messages are loaded
  useEffect(() => {
    if (!messagesLoading && messages.length > 0) {
      markMessagesAsRead().then(() => {
        fetchConversations?.();
      });
    }
  }, [messagesLoading, messages.length, conversationId]);

  // Fetch profiles for message senders
  useEffect(() => {
    const fetchProfiles = async () => {
      const uniqueSenderIds = [...new Set(messages.map(m => m.sender_id))];
      const newProfiles: Record<string, any> = {};
      
      for (const senderId of uniqueSenderIds) {
        if (!profilesMap[senderId]) {
          try {
            const profile = await fetchUserProfile(senderId);
            if (profile) {
              newProfiles[senderId] = profile;
            }
          } catch (error) {
            console.error('Error fetching profile:', error);
          }
        }
      }
      
      if (Object.keys(newProfiles).length > 0) {
        setProfilesMap(prev => ({ ...prev, ...newProfiles }));
      }
    };

    if (messages.length > 0) {
      fetchProfiles();
    }
  }, [messages, fetchUserProfile, profilesMap]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sending || moderating) return;

    const messageContent = newMessage.trim();
    setSending(true);
    
    try {
      // Moderate message content before sending
      console.log('🛡️ Moderating chat message');
      
      const isApproved = await moderateText(messageContent, 'chat_message');
      if (!isApproved) {
        setSending(false);
        setNewMessage(''); // Clear the blocked message
        return; // Toast is shown by moderateText
      }

      console.log('✅ Message approved, sending...');
      
      const success = await sendMessage(messageContent);
      if (success) {
        setNewMessage('');
      } else {
        toast({
          title: "Errore",
          description: "Errore nell'invio del messaggio",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Errore", 
        description: "Errore nell'invio del messaggio",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  const handleMuteUser = async (userId: string, duration?: number) => {
    try {
      const success = await muteParticipant(userId, duration);
      if (success) {
        const participant = participants.find(p => p.user_id === userId);
        toast({
          title: "Successo",
          description: `${participant?.display_name || 'Utente'} silenziato${duration ? ` per ${duration} minuti` : ''}`
        });
      } else {
        toast({
          title: "Errore",
          description: "Errore nel silenziare l'utente",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error muting user:', error);
      toast({
        title: "Errore",
        description: "Errore nel silenziare l'utente",
        variant: "destructive"
      });
    }
  };

  const handleUnmuteUser = async (userId: string) => {
    try {
      const success = await unmuteParticipant(userId);
      if (success) {
        const participant = participants.find(p => p.user_id === userId);
        toast({
          title: "Successo",
          description: `${participant?.display_name || 'Utente'} riattivato`
        });
      } else {
        toast({
          title: "Errore",
          description: "Errore nel riattivare l'utente",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error unmuting user:', error);
      toast({
        title: "Errore",
        description: "Errore nel riattivare l'utente",
        variant: "destructive"
      });
    }
  };

  const handleRemoveUser = async (userId: string) => {
    try {
      const success = await removeParticipant(userId);
      if (success) {
        const participant = participants.find(p => p.user_id === userId);
        toast({
          title: "Successo",
          description: `${participant?.display_name || 'Utente'} rimosso dalla chat`
        });
      } else {
        toast({
          title: "Errore",
          description: "Errore nella rimozione dell'utente",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error removing user:', error);
      toast({
        title: "Errore",
        description: "Errore nella rimozione dell'utente",
        variant: "destructive"
      });
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      const success = await deleteMessage(messageId);
      if (success) {
        toast({
          title: "Successo",
          description: "Messaggio eliminato"
        });
      } else {
        toast({
          title: "Errore",
          description: "Errore nell'eliminazione del messaggio",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error deleting message:', error);
      toast({
        title: "Errore",
        description: "Errore nell'eliminazione del messaggio",
        variant: "destructive"
      });
    }
  };

  const handleDisableChat = async () => {
    try {
      const success = await disableGroupChat();
      if (success) {
        toast({
          title: "Successo",
          description: "Chat di gruppo disabilitata"
        });
      } else {
        toast({
          title: "Errore",
          description: "Errore nella disabilitazione della chat",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error disabling chat:', error);
      toast({
        title: "Errore",
        description: "Errore nella disabilitazione della chat",
        variant: "destructive"
      });
    }
  };

  const handleLeaveChat = async () => {
    try {
      const { error } = await supabase.rpc('toggle_chat_visibility', {
        conversation_id_param: conversationId,
        hide_chat: true
      });

      if (error) throw error;

      toast({
        title: "Chat abbandonata",
        description: "Hai abbandonato la chat di gruppo. Non riceverai più notifiche da questa conversazione."
      });

      // Navigate back to conversations
      navigate('/conversazioni');
    } catch (error) {
      console.error('Error leaving chat:', error);
      toast({
        title: "Errore",
        description: "Impossibile abbandonare la chat",
        variant: "destructive"
      });
    }
  };

  const formatMessageTime = (timestamp: string) => {
    return formatDistanceToNow(new Date(timestamp), { 
      addSuffix: true, 
      locale: it 
    });
  };

  const getMessageSenderName = (senderId: string) => {
    const profile = profilesMap[senderId];
    return profile?.display_name || profile?.nickname || 'Utente';
  };

  const getMessageSenderAvatar = (senderId: string) => {
    return profilesMap[senderId]?.avatar_url;
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  if (chatLoading || messagesLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Caricamento chat...</p>
      </div>
    );
  }

  if (!groupChat) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Chat di gruppo non trovata</p>
      </div>
    );
  }

  return (
    <Card className="h-full flex flex-col">
      {/* Header */}
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div className="flex items-center space-x-2">
          <Users className="w-5 h-5 text-primary" />
          <div>
            <CardTitle className="text-lg">{groupChat.title}</CardTitle>
            <p className="text-sm text-muted-foreground">
              Partecipanti: {participants.length}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {!groupChat.is_active && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <MessageSquareOff className="w-3 h-3" />
              Solo lettura
            </Badge>
          )}
          
          {isModerator && (
            <Badge variant="outline" className="flex items-center gap-1">
              <Shield className="w-3 h-3" />
              Moderatore
            </Badge>
          )}

          {/* Participants Dialog */}
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Users className="w-4 h-4 mr-1" />
                Partecipanti
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Partecipanti ({participants.length})</DialogTitle>
              </DialogHeader>
              
              <ScrollArea className="max-h-96">
                <div className="space-y-2">
                  {participants.map((participant) => (
                    <div key={participant.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted">
                      <div className="flex items-center space-x-3">
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={participant.avatar_url || undefined} />
                          <AvatarFallback className="text-xs">
                            {getInitials(participant.display_name || 'U')}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div>
                          <p className="font-medium text-sm">
                            {participant.display_name || 'Utente'}
                          </p>
                          {participant.is_muted && (
                            <div className="flex items-center text-xs text-muted-foreground">
                              <VolumeX className="w-3 h-3 mr-1" />
                              Silenziato
                              {participant.muted_until && (
                                <span className="ml-1">
                                  fino a {new Date(participant.muted_until).toLocaleString()}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {isModerator && participant.user_id !== user?.id && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            {participant.is_muted ? (
                              <DropdownMenuItem onClick={() => handleUnmuteUser(participant.user_id)}>
                                <Volume2 className="w-4 h-4 mr-2" />
                                Riattiva
                              </DropdownMenuItem>
                            ) : (
                              <>
                                <DropdownMenuItem onClick={() => handleMuteUser(participant.user_id, 5)}>
                                  <VolumeX className="w-4 h-4 mr-2" />
                                  Silenzia 5min
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleMuteUser(participant.user_id, 60)}>
                                  <Clock className="w-4 h-4 mr-2" />
                                  Silenzia 1h
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleMuteUser(participant.user_id)}>
                                  <VolumeX className="w-4 h-4 mr-2" />
                                  Silenzia sempre
                                </DropdownMenuItem>
                              </>
                            )}
                            <DropdownMenuItem 
                              onClick={() => handleRemoveUser(participant.user_id)}
                              className="text-destructive focus:text-destructive"
                            >
                              <UserMinus className="w-4 h-4 mr-2" />
                              Rimuovi
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </DialogContent>
          </Dialog>

          {/* User Actions Menu - Available for all users */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-background border shadow-md z-50">
              <DropdownMenuItem 
                onClick={handleLeaveChat}
                className="text-destructive focus:text-destructive focus:bg-destructive/10"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Abbandona Chat
              </DropdownMenuItem>
              
              {isModerator && (
                <DropdownMenuItem 
                  onClick={handleDisableChat}
                  className="text-destructive focus:text-destructive focus:bg-destructive/10"
                >
                  <MessageSquareOff className="w-4 h-4 mr-2" />
                  Disabilita Chat (per tutti)
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      {/* Messages */}
      <CardContent className="flex-1 flex flex-col min-h-0 p-4 pt-0">
        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  La chat di gruppo è vuota. Inizia la conversazione!
                </p>
              </div>
            ) : (
              messages.map((message) => (
                <div key={message.id} className="flex space-x-3">
                  <Avatar className="w-8 h-8 flex-shrink-0">
                    <AvatarImage src={getMessageSenderAvatar(message.sender_id) || undefined} />
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {getInitials(getMessageSenderName(message.sender_id))}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <p className="text-sm font-medium text-foreground">
                        {getMessageSenderName(message.sender_id)}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        {formatMessageTime(message.created_at)}
                      </span>
                      
                      {isModerator && message.sender_id !== user?.id && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-auto p-1 opacity-0 group-hover:opacity-100">
                              <MoreVertical className="w-3 h-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem 
                              onClick={() => handleDeleteMessage(message.id)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Elimina Messaggio
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                    
                    {message.is_deleted ? (
                      <p className="text-sm text-muted-foreground italic">
                        Messaggio eliminato
                      </p>
                    ) : (
                      <div className="bg-muted rounded-lg px-3 py-2">
                        <p className="text-sm break-words">{message.content}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Message Input */}
        {groupChat.is_active ? (
          <form onSubmit={handleSendMessage} className="flex space-x-2 pt-4 border-t">
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={moderating ? "Verifica contenuto..." : "Scrivi un messaggio alla chat di gruppo..."}
              disabled={sending || moderating}
              className="flex-1"
            />
            <Button type="submit" disabled={sending || moderating || !newMessage.trim()}>
              {moderating ? (
                <div className="w-4 h-4 animate-spin rounded-full border-2 border-background border-t-foreground" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </form>
        ) : (
          <div className="pt-4 border-t text-center">
            <p className="text-sm text-muted-foreground">
              La chat di gruppo è stata disabilitata
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default GroupChatWindow;