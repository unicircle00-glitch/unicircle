import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useContacts } from '@/hooks/useContacts';
import { useConversations } from '@/hooks/useConversations';
import Navigation from '@/components/ui/navigation';
import BackButton from '@/components/BackButton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Search, MessageCircle, User, MoreVertical, UserMinus } from 'lucide-react';
import { toast } from 'sonner';

const Contacts = () => {
  const { user } = useAuth();
  const { contacts, loading, removeContact } = useContacts();
  const { getOrCreateConversation } = useConversations();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  // Redirect to auth if not logged in
  if (!user) {
    navigate('/auth');
    return null;
  }

  const filteredContacts = contacts.filter(contact =>
    contact.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    contact.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    contact.nickname?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleContactClick = async (contact: any) => {
    try {
      const conversationId = await getOrCreateConversation(contact.user_id);
      if (conversationId) {
        navigate(`/chat/${conversationId}`);
      }
    } catch (error) {
      console.error('Error opening chat:', error);
      toast.error('Errore nell\'aprire la chat');
    }
  };

  const handleViewProfile = (userId: string) => {
    navigate(`/profilo-utente/${userId}`);
  };

  const handleRemoveContact = async (contact: any) => {
    const success = await removeContact(contact.user_id);
    if (success) {
      toast.success(`${contact.display_name || 'Contatto'} rimosso dalla lista contatti`);
    } else {
      toast.error('Errore nella rimozione del contatto');
    }
  };

  const getContactInitials = (contact: any) => {
    if (contact.full_name) {
      return contact.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase();
    }
    if (contact.display_name) {
      return contact.display_name.substring(0, 2).toUpperCase();
    }
    if (contact.nickname) {
      return contact.nickname.substring(0, 2).toUpperCase();
    }
    return 'U';
  };

  const getContactDisplayName = (contact: any) => {
    return contact.display_name || contact.nickname || 'Utente';
  };

  const getContactSubtitle = (contact: any) => {
    if (contact.full_name && contact.nickname) {
      return `${contact.full_name} • @${contact.nickname}`;
    }
    if (contact.full_name) {
      return contact.full_name;
    }
    if (contact.nickname) {
      return `@${contact.nickname}`;
    }
    return null;
  };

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
              I Miei Contatti
            </h1>
            <p className="text-muted-foreground">
              Gestisci la tua lista di contatti e avvia conversazioni
            </p>
          </div>

          {/* Search */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Cerca contatti..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Loading State */}
          {loading && (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Caricamento contatti...</p>
            </div>
          )}

          {/* Empty State */}
          {!loading && contacts.length === 0 && (
            <Card>
              <CardContent className="text-center py-12">
                <User className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nessun contatto</h3>
                <p className="text-muted-foreground mb-4">
                  I tuoi contatti appariranno qui quando inizierai a chattare con altri utenti.
                </p>
                <Button onClick={() => navigate('/network')}>
                  Esplora Network
                </Button>
              </CardContent>
            </Card>
          )}

          {/* No Search Results */}
          {!loading && contacts.length > 0 && filteredContacts.length === 0 && searchQuery && (
            <Card>
              <CardContent className="text-center py-8">
                <Search className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">
                  Nessun contatto trovato per "{searchQuery}"
                </p>
              </CardContent>
            </Card>
          )}

          {/* Contacts List */}
          {!loading && filteredContacts.length > 0 && (
            <div className="space-y-3">
              {filteredContacts.map((contact) => (
                <Card key={contact.user_id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div 
                        className="flex items-center space-x-4 flex-1 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => handleContactClick(contact)}
                      >
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={contact.avatar_url || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                            {getContactInitials(contact)}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-foreground truncate">
                            {getContactDisplayName(contact)}
                          </h3>
                          {getContactSubtitle(contact) && (
                            <p className="text-sm text-muted-foreground truncate">
                              {getContactSubtitle(contact)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleContactClick(contact)}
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
                            <DropdownMenuItem onClick={() => handleViewProfile(contact.user_id)}>
                              <User className="w-4 h-4 mr-2" />
                              Vedi Profilo
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleRemoveContact(contact)}
                              className="text-destructive focus:text-destructive"
                            >
                              <UserMinus className="w-4 h-4 mr-2" />
                              Rimuovi Contatto
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Contact Count */}
          {!loading && contacts.length > 0 && (
            <div className="mt-8 text-center">
              <p className="text-sm text-muted-foreground">
                {contacts.length} contatto{contacts.length !== 1 ? 'i' : ''} totale{contacts.length !== 1 ? 'i' : ''}
                {searchQuery && ` • ${filteredContacts.length} visualizzato${filteredContacts.length !== 1 ? 'i' : ''}`}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Contacts;