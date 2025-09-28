import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navigation from '@/components/ui/navigation';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useMessages } from '@/hooks/useMessages';
import { useMessaging } from '@/hooks/useMessaging';
import { useAuth } from '@/hooks/useAuth';
import { useProfiles } from '@/hooks/useProfiles';
import { useConversations } from '@/hooks/useConversations';
import { ArrowLeft, Send, MoreVertical, UserX, ExternalLink, User, LogOut } from 'lucide-react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { toast } from "@/hooks/use-toast";

const Chat = () => {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { messages, loading, sendMessage, blockUser, isUserBlocked, markMessagesAsRead } = useMessages(conversationId || null);
  const { sendDirectMessage } = useMessaging();
  const { fetchUserProfile } = useProfiles();
  const { conversations, fetchConversations } = useConversations();
  
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState<any>(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Mark messages as read when chat is opened and messages are loaded
  useEffect(() => {
    if (!loading && messages.length > 0 && conversationId) {
      markMessagesAsRead().then(() => {
        // Refresh conversations to update unread count
        fetchConversations();
      });
    }
  }, [loading, messages.length, conversationId]);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }

    if (!conversationId) {
      navigate('/conversazioni');
      return;
    }

    // Get other user from conversation data
    const loadOtherUser = async () => {
      // First try to get other user ID from conversation
      const conversation = conversations.find(c => c.conversation_id === conversationId);
      let otherUserId: string | null = null;

      if (conversation) {
        otherUserId = conversation.other_user_id;
      } else if (messages.length > 0) {
        // Fallback to getting from messages
        otherUserId = messages.find(m => m.sender_id !== user.id)?.sender_id || null;
      }
      
      if (otherUserId && otherUserId !== user.id) {
        console.log('Loading profile for user:', otherUserId);
        const profile = await fetchUserProfile(otherUserId);
        console.log('Loaded profile:', profile);
        
        if (profile) {
          setOtherUser(profile);
          
          // Check if user is blocked
          const blocked = await isUserBlocked(otherUserId);
          setIsBlocked(blocked);
        } else {
          console.error('Failed to load user profile for:', otherUserId);
        }
      } else {
        console.log('No other user found in conversation');
      }
    };

    loadOtherUser();
  }, [messages, conversations, user, conversationId, navigate]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || sending || !otherUser) return;

    setSending(true);
    const messageText = newMessage.trim();
    setNewMessage('');

    try {
      // Check if this is a direct conversation and we have the other user
      if (!conversationId) {
        // Create conversation and send message using the messaging hook
        const result = await sendDirectMessage({
          recipientUserId: otherUser.user_id,
          content: messageText,
          messageType: 'text'
        });

        if (result.success && result.conversationId) {
          // Force immediate refresh of conversations list
          await fetchConversations();
          // Navigate to the new conversation
          navigate(`/chat/${result.conversationId}`);
          return;
        } else {
          throw new Error(result.error || 'Failed to send message');
        }
      }

      // Use existing sendMessage for existing conversations
      // Check if message contains a link
      const urlRegex = /(https?:\/\/[^\s]+)/g;
      const urls = messageText.match(urlRegex);

      if (urls && urls.length > 0) {
        const success = await sendMessage(messageText, 'link', urls[0], messageText);
        if (!success) {
          throw new Error('Failed to send link message');
        }
        // Refresh conversations after sending message
        await fetchConversations();
      } else {
        const success = await sendMessage(messageText);
        if (!success) {
          throw new Error('Failed to send message');
        }
        // Refresh conversations after sending message
        await fetchConversations();
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setNewMessage(messageText); // Restore message on error
      toast({
        title: "Errore",
        description: "Errore nell'invio del messaggio",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  const handleBlockUser = async () => {
    if (!otherUser) return;

    const success = await blockUser(otherUser.user_id);
    if (success) {
      setIsBlocked(true);
      toast({
        title: "Successo",
        description: "Utente bloccato"
      });
      navigate('/conversazioni');
    } else {
      toast({
        title: "Errore",
        description: "Errore nel bloccare l'utente",
        variant: "destructive"
      });
    }
  };

  const handleDeleteChat = async () => {
    if (!conversationId) return;

    try {
      const { error } = await supabase.rpc('toggle_chat_visibility', {
        conversation_id_param: conversationId,
        hide_chat: true
      });

      if (error) throw error;

      toast({
        title: "Chat eliminata",
        description: "La chat è stata rimossa dalla tua lista delle conversazioni"
      });

      navigate('/conversazioni');
    } catch (error) {
      console.error('Error deleting chat:', error);
      toast({
        title: "Errore",
        description: "Impossibile eliminare la chat",
        variant: "destructive"
      });
    }
  };

  const formatMessageTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) {
      return format(date, 'HH:mm');
    } else if (diffInDays === 1) {
      return `Ieri ${format(date, 'HH:mm')}`;
    } else {
      return format(date, 'dd/MM/yyyy HH:mm', { locale: it });
    }
  };

  const renderMessage = (message: any) => {
    const isOwn = message.sender_id === user?.id;
    
    return (
      <div key={message.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4`}>
        <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
          isOwn 
            ? 'bg-primary text-primary-foreground' 
            : 'bg-muted'
        }`}>
          {message.message_type === 'link' && message.link_url ? (
            <div className="space-y-2">
              <p className="break-words">{message.content}</p>
              <a 
                href={message.link_url} 
                target="_blank" 
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1 text-sm underline hover:no-underline ${
                  isOwn ? 'text-primary-foreground/80' : 'text-muted-foreground'
                }`}
              >
                <ExternalLink className="w-3 h-3" />
                Apri link
              </a>
            </div>
          ) : (
            <p className="break-words">{message.content}</p>
          )}
          <div className={`text-xs mt-1 ${
            isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'
          }`}>
            {formatMessageTime(message.created_at)}
          </div>
        </div>
      </div>
    );
  };

  if (!user) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="pt-20 pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            <Card className="h-[calc(100vh-200px)]">
              <CardContent className="p-6 flex items-center justify-center">
                <div className="text-center">Caricamento chat...</div>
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
      
      <main className="pt-20 pb-4">
        <div className="max-w-4xl mx-auto px-4">
          <Card className="h-[calc(100vh-120px)] flex flex-col">
            {/* Header */}
            <CardHeader className="flex-row items-center space-y-0 p-4 border-b">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/conversazioni')}
                className="mr-2"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              
              <div className="flex items-center space-x-3 flex-1">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={otherUser?.avatar_url || undefined} />
                  <AvatarFallback>
                    {otherUser?.display_name?.charAt(0)?.toUpperCase() || <User className="w-5 h-5" />}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-semibold">
                    {otherUser?.display_name || 'Utente'}
                  </h3>
                  {otherUser?.nickname && otherUser.nickname !== otherUser.display_name && (
                    <p className="text-sm text-muted-foreground">@{otherUser.nickname}</p>
                  )}
                </div>
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-background border shadow-md z-50">
                  <DropdownMenuItem onClick={() => navigate(`/profilo-utente/${otherUser?.user_id}`)}>
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Vedi profilo
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem 
                    onClick={handleDeleteChat}
                    className="text-destructive focus:text-destructive focus:bg-destructive/10"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Elimina chat
                  </DropdownMenuItem>
                  
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:text-destructive focus:bg-destructive/10">
                        <UserX className="w-4 h-4 mr-2" />
                        Blocca utente
                      </DropdownMenuItem>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Bloccare questo utente?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Non potrai più ricevere messaggi da questo utente e non potrai contattarlo.
                          Questa azione può essere annullata in seguito.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Annulla</AlertDialogCancel>
                        <AlertDialogAction onClick={handleBlockUser}>
                          Blocca
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardHeader>

            {/* Messages */}
            <CardContent className="flex-1 overflow-y-auto p-4">
              {isBlocked ? (
                <div className="text-center text-muted-foreground py-8">
                  <UserX className="w-16 h-16 mx-auto mb-4" />
                  <p>Questo utente è stato bloccato.</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  <p>Nessun messaggio ancora. Inizia la conversazione!</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {messages.map(renderMessage)}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </CardContent>

            {/* Message Input */}
            {!isBlocked && (
              <div className="border-t p-4">
                <div className="flex space-x-2">
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Scrivi un messaggio..."
                    onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                    disabled={sending}
                  />
                  <Button 
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sending}
                    size="icon"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Chat;