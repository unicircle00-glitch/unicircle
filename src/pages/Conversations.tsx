import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navigation from '@/components/ui/navigation';
import BackButton from '@/components/BackButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useConversations } from '@/hooks/useConversations';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MessageCircle, Search, User, Users, Calendar, MoreVertical, EyeOff, LogOut } from 'lucide-react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

const Conversations = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { conversations, loading, fetchConversations } = useConversations();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/auth');
    }
  }, [user, navigate]);

  // Remove duplicates and filter conversations
  const uniqueConversations = conversations.reduce((acc, conv) => {
    const existingIndex = acc.findIndex(c => c.conversation_id === conv.conversation_id);
    if (existingIndex === -1) {
      acc.push(conv);
    }
    return acc;
  }, [] as typeof conversations);

  const filteredConversations = uniqueConversations.filter(conv => {
    const searchTarget = conv.conversation_type === 'group' 
      ? conv.title 
      : conv.other_user_display_name;
    return searchTarget?.toLowerCase().includes(searchQuery.toLowerCase()) || false;
  });

  const formatLastMessageTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return format(date, 'HH:mm');
    } else if (diffInHours < 7 * 24) {
      return format(date, 'EEE', { locale: it });
    } else {
      return format(date, 'dd/MM', { locale: it });
    }
  };

  const truncateMessage = (message: string, maxLength: number = 50) => {
    return message.length > maxLength ? message.substring(0, maxLength) + '...' : message;
  };

  const handleHideChat = async (conversationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      const { error } = await supabase.rpc('toggle_chat_visibility', {
        conversation_id_param: conversationId,
        hide_chat: true
      });

      if (error) throw error;

      // Refresh conversations to update UI immediately
      await fetchConversations();

      toast({
        title: "Chat eliminata",
        description: "La chat è stata rimossa dalla tua lista. Non riceverai più notifiche da questa conversazione."
      });
    } catch (error) {
      console.error('Error leaving chat:', error);
      toast({
        title: "Errore",
        description: "Impossibile abbandonare la chat",
        variant: "destructive"
      });
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      
      <main className="pt-20 pb-16">
        <div className="max-w-4xl mx-auto px-4">
          {/* Back Button */}
          <div className="mb-6">
            <BackButton showText />
          </div>
          
          {/* Header */}
          <div className="text-center space-y-4 mb-8">
            <div className="flex items-center justify-center gap-2">
              <MessageCircle className="w-8 h-8 text-primary" />
              <h1 className="text-4xl font-bold">Chat</h1>
            </div>
            <p className="text-xl text-muted-foreground">
              Le tue conversazioni
            </p>
          </div>

          {/* Search */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Cerca conversazioni..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </CardContent>
          </Card>

          {/* Conversations List */}
          {loading ? (
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center space-x-4 animate-pulse">
                      <div className="w-12 h-12 bg-muted rounded-full" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-muted rounded w-1/4" />
                        <div className="h-3 bg-muted rounded w-3/4" />
                      </div>
                      <div className="h-3 bg-muted rounded w-16" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : filteredConversations.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <MessageCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nessuna conversazione</h3>
                <p className="text-muted-foreground mb-4">
                  {searchQuery ? 'Nessun risultato trovato.' : 'Non hai ancora conversazioni attive.'}
                </p>
                {!searchQuery && (
                  <Button onClick={() => navigate('/network')}>
                    Trova persone da contattare
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Conversazioni ({filteredConversations.length})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {filteredConversations.map((conversation) => (
                    <div
                      key={conversation.conversation_id}
                      className="group flex items-center justify-between p-4 hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => {
                        const route = conversation.conversation_type === 'group' 
                          ? `/chat/group/${conversation.conversation_id}`
                          : `/chat/${conversation.conversation_id}`;
                        navigate(route);
                      }}
                    >
                      <div className="flex items-center space-x-3 flex-1">
                        <div className="relative">
                          <Avatar className="w-12 h-12">
                            {conversation.conversation_type === 'group' ? (
                              <AvatarFallback className="bg-primary/10 text-primary">
                                <Users className="w-6 h-6" />
                              </AvatarFallback>
                            ) : (
                              <>
                                <AvatarImage src={conversation.other_user_avatar_url || undefined} />
                                <AvatarFallback>
                                  {conversation.other_user_display_name?.charAt(0)?.toUpperCase() || <User className="w-6 h-6" />}
                                </AvatarFallback>
                              </>
                            )}</Avatar>
                          {conversation.unread_count > 0 && (
                            <Badge 
                              className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center text-xs bg-primary text-primary-foreground rounded-full"
                            >
                              {conversation.unread_count > 99 ? '99+' : conversation.unread_count}
                            </Badge>
                          )}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <h4 className="font-semibold truncate">
                                {conversation.conversation_type === 'group' 
                                  ? conversation.title 
                                  : conversation.other_user_display_name || 'Utente'}
                              </h4>
                              {conversation.conversation_type === 'group' && (
                                <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
                                  <Calendar className="w-3 h-3 mr-1" />
                                  Evento
                                </Badge>
                              )}
                              {conversation.conversation_type === 'group' && !conversation.is_active && (
                                <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                                  Solo lettura
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {formatLastMessageTime(conversation.last_message_created_at)}
                              </span>
                              
                              {/* Chat Actions Menu - Available for all chats */}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <MoreVertical className="h-3 w-3" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="bg-background border shadow-md z-50">
                                  <DropdownMenuItem 
                                    onClick={(e) => handleHideChat(conversation.conversation_id, e)}
                                    className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                  >
                                    <LogOut className="w-4 h-4 mr-2" />
                                    {conversation.conversation_type === 'group' ? 'Abbandona chat' : 'Elimina chat'}
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                          
                          <div className="flex items-center text-sm text-muted-foreground">
                            {conversation.last_message_sender_id === user.id && (
                              <span className="mr-1">Tu: </span>
                            )}
                             <span className="truncate">
                               {conversation.last_message_content 
                                 ? truncateMessage(conversation.last_message_content)
                                 : (conversation.conversation_type === 'group' ? 'Chat di gruppo creata' : 'Conversazione iniziata')
                               }
                             </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};

export default Conversations;