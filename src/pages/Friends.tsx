import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useFriendships } from '@/hooks/useFriendships';
import { useMessaging } from '@/hooks/useMessaging';
import { supabase } from '@/integrations/supabase/client';
import Navigation from '@/components/ui/navigation';
import BackButton from '@/components/BackButton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { 
  Search, 
  MessageCircle, 
  User, 
  UserPlus, 
  UserMinus, 
  UserCheck, 
  UserX, 
  Clock, 
  MoreVertical,
  Users
} from 'lucide-react';
import { toast } from "@/hooks/use-toast";
import { Link } from 'react-router-dom';

const Friends = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { startConversationWithUser } = useMessaging();
  const { 
    friendships, 
    loading, 
    respondToFriendshipRequest, 
    removeFriendship, 
    getFriends, 
    getSentRequests, 
    getReceivedRequests 
  } = useFriendships();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('richieste');

  // Redirect to auth if not logged in
  useEffect(() => {
    if (!user) {
      navigate('/auth');
    }
  }, [user, navigate]);

  // Handle tab from URL params
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['richieste', 'amici', 'inviate'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  // Update URL when tab changes
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setSearchParams({ tab: value });
  };

  if (!user) return null;

  const friends = getFriends();
  const sentRequests = getSentRequests();
  const receivedRequests = getReceivedRequests();

  const filteredFriends = friends.filter(friendship =>
    friendship.other_user.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    friendship.other_user.nickname?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    friendship.other_user.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAcceptRequest = async (friendshipId: string, userName: string) => {
    const result = await respondToFriendshipRequest(friendshipId, 'accepted');
    if (result.success) {
      toast({ title: "Successo", description: `Ora sei connesso con ${userName}!` });
    } else {
      toast({ title: "Errore", description: result.message, variant: "destructive" });
    }
  };

  const handleRejectRequest = async (friendshipId: string, userName: string) => {
    const result = await respondToFriendshipRequest(friendshipId, 'rejected');
    if (result.success) {
      toast({ title: "Successo", description: `Richiesta di ${userName} rifiutata` });
    } else {
      toast({ title: "Errore", description: result.message, variant: "destructive" });
    }
  };

  const handleRemoveFriend = async (friendshipId: string, userName: string) => {
    const result = await removeFriendship(friendshipId);
    if (result.success) {
      toast({ title: "Successo", description: `${userName} rimosso dai tuoi amici` });
    } else {
      toast({ title: "Errore", description: result.message, variant: "destructive" });
    }
  };

  const handleOpenChat = async (userId: string) => {
    try {
      console.log('Opening chat with user:', userId);
      
      // Use the new upsert function to create/get conversation
      const { data: conversationId, error } = await supabase.rpc('upsert_direct_conversation', {
        other_user_id: userId
      });
      
      if (error) {
        console.error('Error creating conversation:', error);
        throw error;
      }
      
      if (conversationId) {
        console.log('Chat started successfully, navigating to:', conversationId);
        navigate(`/chat/${conversationId}`);
      } else {
        console.error('Failed to create conversation - no ID returned');
        toast({ 
          title: "Errore", 
          description: "Impossibile aprire la chat", 
          variant: "destructive" 
        });
      }
    } catch (error: any) {
      console.error('Error opening chat:', error);
      toast({ 
        title: "Errore", 
        description: error.message || "Errore nell'aprire la chat", 
        variant: "destructive" 
      });
    }
  };

  const handleViewProfile = (userId: string) => {
    navigate(`/profilo-utente/${userId}`);
  };

  const getInitials = (user: any) => {
    if (user.full_name) {
      return user.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase();
    }
    if (user.display_name) {
      return user.display_name.substring(0, 2).toUpperCase();
    }
    return 'U';
  };

  const getDisplayName = (user: any) => {
    return user.display_name || user.nickname || 'Utente';
  };

  const getSubtitle = (user: any) => {
    if (user.full_name && user.nickname) {
      return `${user.full_name} • @${user.nickname}`;
    }
    if (user.full_name) {
      return user.full_name;
    }
    if (user.nickname) {
      return `@${user.nickname}`;
    }
    return null;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('it-IT', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="pt-20 pb-8">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center py-8">
              <p className="text-muted-foreground">Caricamento...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="pt-20 pb-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="mb-6">
            <BackButton showText />
          </div>
          
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              I Miei Amici
            </h1>
            <p className="text-muted-foreground">
              Gestisci le tue connessioni e richieste di amicizia
            </p>
          </div>

          <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="richieste" className="relative">
                Richieste
                {receivedRequests.length > 0 && (
                  <Badge className="ml-2 h-5 w-5 flex items-center justify-center text-xs bg-destructive text-destructive-foreground rounded-full">
                    {receivedRequests.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="amici">
                Amici ({friends.length})
              </TabsTrigger>
              <TabsTrigger value="inviate">
                Inviate ({sentRequests.length})
              </TabsTrigger>
            </TabsList>

            {/* Received Requests Tab */}
            <TabsContent value="richieste" className="mt-6">
              {receivedRequests.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <UserPlus className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Nessuna richiesta in attesa</h3>
                    <p className="text-muted-foreground mb-4">
                      Le richieste di amicizia che ricevi appariranno qui
                    </p>
                    <Button onClick={() => navigate('/network')}>
                      Esplora Network
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {receivedRequests.map((friendship) => (
                    <Card key={friendship.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <Avatar className="w-12 h-12">
                              <AvatarImage src={friendship.other_user.avatar_url || undefined} />
                              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                                {getInitials(friendship.other_user)}
                              </AvatarFallback>
                            </Avatar>
                            
                            <div className="flex-1">
                              <h3 className="font-semibold text-foreground">
                                {getDisplayName(friendship.other_user)}
                              </h3>
                              {getSubtitle(friendship.other_user) && (
                                <p className="text-sm text-muted-foreground">
                                  {getSubtitle(friendship.other_user)}
                                </p>
                              )}
                              <p className="text-xs text-muted-foreground mt-1">
                                Richiesta inviata il {formatDate(friendship.created_at)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              onClick={() => handleAcceptRequest(friendship.id, getDisplayName(friendship.other_user))}
                            >
                              <UserCheck className="w-4 h-4 mr-2" />
                              Accetta
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRejectRequest(friendship.id, getDisplayName(friendship.other_user))}
                            >
                              <UserX className="w-4 h-4 mr-2" />
                              Rifiuta
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewProfile(friendship.other_user.user_id)}
                            >
                              <User className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Friends Tab */}
            <TabsContent value="amici" className="mt-6">
              {friends.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Non hai ancora amici su UniCircle</h3>
                    <p className="text-muted-foreground mb-4">
                      Inizia a connetterti con altri studenti e membri della community
                    </p>
                    <Button onClick={() => navigate('/network')}>
                      Cerca nel Network
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <>
                  {/* Search */}
                  <div className="relative mb-6">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      placeholder="Cerca amici..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>

                  {/* Friends List */}
                  <div className="space-y-4">
                    {filteredFriends.map((friendship) => (
                      <Card key={friendship.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div 
                              className="flex items-center space-x-4 flex-1 cursor-pointer hover:opacity-80 transition-opacity"
                              onClick={() => handleViewProfile(friendship.other_user.user_id)}
                            >
                              <Avatar className="w-12 h-12">
                                <AvatarImage src={friendship.other_user.avatar_url || undefined} />
                                <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                                  {getInitials(friendship.other_user)}
                                </AvatarFallback>
                              </Avatar>
                              
                              <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-foreground truncate">
                                  {getDisplayName(friendship.other_user)}
                                </h3>
                                {getSubtitle(friendship.other_user) && (
                                  <p className="text-sm text-muted-foreground truncate">
                                    {getSubtitle(friendship.other_user)}
                                  </p>
                                )}
                                <p className="text-xs text-muted-foreground mt-1">
                                  Amici dal {formatDate(friendship.accepted_at || friendship.updated_at)}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleOpenChat(friendship.other_user.user_id)}
                              >
                                <MessageCircle className="w-4 h-4 mr-1" />
                                Chat
                              </Button>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <MoreVertical className="w-4 h-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => handleViewProfile(friendship.other_user.user_id)}>
                                    <User className="w-4 h-4 mr-2" />
                                    Vedi Profilo
                                  </DropdownMenuItem>
                                  <DropdownMenuItem 
                                    onClick={() => handleRemoveFriend(friendship.id, getDisplayName(friendship.other_user))}
                                    className="text-destructive focus:text-destructive"
                                  >
                                    <UserMinus className="w-4 h-4 mr-2" />
                                    Rimuovi Amico
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Search Results Count */}
                  {searchQuery && (
                    <div className="mt-8 text-center">
                      <p className="text-sm text-muted-foreground">
                        {filteredFriends.length} amico{filteredFriends.length !== 1 ? 'i' : ''} trovato{filteredFriends.length !== 1 ? 'i' : ''}
                      </p>
                    </div>
                  )}
                </>
              )}
            </TabsContent>

            {/* Sent Requests Tab */}
            <TabsContent value="inviate" className="mt-6">
              {sentRequests.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Nessuna richiesta inviata</h3>
                    <p className="text-muted-foreground mb-4">
                      Le richieste di amicizia che invii appariranno qui
                    </p>
                    <Button onClick={() => navigate('/network')}>
                      Trova Persone da Connettere
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {sentRequests.map((friendship) => (
                    <Card key={friendship.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <Avatar className="w-12 h-12">
                              <AvatarImage src={friendship.other_user.avatar_url || undefined} />
                              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                                {getInitials(friendship.other_user)}
                              </AvatarFallback>
                            </Avatar>
                            
                            <div className="flex-1">
                              <h3 className="font-semibold text-foreground">
                                {getDisplayName(friendship.other_user)}
                              </h3>
                              {getSubtitle(friendship.other_user) && (
                                <p className="text-sm text-muted-foreground">
                                  {getSubtitle(friendship.other_user)}
                                </p>
                              )}
                              <div className="flex items-center mt-1">
                                <Badge variant="secondary" className="mr-2">
                                  <Clock className="w-3 h-3 mr-1" />
                                  In attesa
                                </Badge>
                                <p className="text-xs text-muted-foreground">
                                  Inviata il {formatDate(friendship.created_at)}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewProfile(friendship.other_user.user_id)}
                            >
                              <User className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default Friends;