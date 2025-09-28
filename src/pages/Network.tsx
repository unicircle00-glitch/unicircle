import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Navigation from "@/components/ui/navigation";
import Footer from "@/components/Footer";
import BackButton from "@/components/BackButton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Users, GraduationCap, MapPin, MessageCircle, Globe, BookOpen, Building, Star, CheckCircle, Eye } from "lucide-react";
import { useConversations } from '@/hooks/useConversations';
import { useAuth } from '@/hooks/useAuth';
import { toast } from "@/hooks/use-toast";
import { FriendshipButton } from "@/components/FriendshipButton";
import FollowButton from "@/components/FollowButton";
import LoginPrompt from "@/components/LoginPrompt";
import { NetworkFilters } from "@/components/NetworkFilters";
import { NetworkFiltersTest } from "@/components/NetworkFiltersTest";
import { useAdvancedSearch } from "@/hooks/useAdvancedSearch";
const mockStudents = [{
  id: 1,
  name: "Marco Rossi",
  university: "Università di Bologna",
  faculty: "Economia e Commercio",
  year: "3° Anno",
  city: "Bologna",
  interests: ["Aperitivi", "Studio", "Networking"],
  avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face",
  mutualConnections: 5,
  isOnline: true
}, {
  id: 2,
  name: "Sofia Martini",
  university: "Politecnico di Milano",
  faculty: "Ingegneria Informatica",
  year: "2° Anno",
  city: "Milano",
  interests: ["Tech", "Studio", "Coding"],
  avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=100&h=100&fit=crop&crop=face",
  mutualConnections: 3,
  isOnline: false
}, {
  id: 3,
  name: "Elena Bianchi",
  university: "Università di Firenze",
  faculty: "Storia dell'Arte",
  year: "1° Anno",
  city: "Firenze",
  interests: ["Arte", "Tour", "Cultura"],
  avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=face",
  mutualConnections: 8,
  isOnline: true
}, {
  id: 4,
  name: "Alessandro Verdi",
  university: "Università La Sapienza",
  faculty: "Medicina e Chirurgia",
  year: "4° Anno",
  city: "Roma",
  interests: ["Studio", "Sport", "Volontariato"],
  avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face",
  mutualConnections: 12,
  isOnline: true
}, {
  id: 5,
  name: "Giulia Ferrari",
  university: "Bocconi Milano",
  faculty: "Management",
  year: "2° Anno",
  city: "Milano",
  interests: ["Business", "Networking", "Aperitivi"],
  avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=face",
  mutualConnections: 7,
  isOnline: false
}, {
  id: 6,
  name: "Luca Romano",
  university: "Università di Padova",
  faculty: "Psicologia",
  year: "3° Anno",
  city: "Padova",
  interests: ["Psicologia", "Studio", "Ricerca"],
  avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=face",
  mutualConnections: 4,
  isOnline: true
}];
const Network = () => {
  const navigate = useNavigate();
  const {
    user
  } = useAuth();
  const {
    getOrCreateConversation
  } = useConversations();
  const [showTest, setShowTest] = useState(false);

  // Advanced search hook
  const {
    profiles,
    loading,
    searchQuery,
    setSearchQuery,
    filters,
    updateFilter,
    clearFilters,
    totalCount,
    filteredCount
  } = useAdvancedSearch();
  const handleProfileClick = useCallback((profile: any) => {
    // Use startTransition for immediate navigation
    navigate(`/profilo-utente/${profile.user_id}`);
  }, [navigate]);
  const handleContact = async (profile: any) => {
    if (!user) {
      toast({
        title: 'Accesso richiesto',
        description: 'Effettua il login per contattare altri utenti',
        variant: 'destructive'
      });
      return;
    }
    try {
      const conversationId = await getOrCreateConversation(profile.user_id);
      if (conversationId) {
        navigate(`/chat/${conversationId}`);
      } else {
        toast({
          title: 'Errore',
          description: 'Impossibile avviare la conversazione',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: 'Errore',
        description: "Errore nell'avviare la conversazione",
        variant: 'destructive'
      });
    }
  };
  const getUserTypeInfo = (userType: string) => {
    switch (userType) {
      case 'student':
        return {
          icon: GraduationCap,
          label: 'Studente',
          color: 'bg-blue-100 text-blue-800'
        };
      case 'tutor':
        return {
          icon: BookOpen,
          label: 'Tutor',
          color: 'bg-green-100 text-green-800'
        };
      case 'activity':
        return {
          icon: Building,
          label: 'Attività',
          color: 'bg-purple-100 text-purple-800'
        };
      case 'official':
        return {
          icon: Users,
          label: 'Ufficiale',
          color: 'bg-orange-100 text-orange-800'
        };
      default:
        return {
          icon: Users,
          label: 'Utente',
          color: 'bg-gray-100 text-gray-800'
        };
    }
  };
  const highlightText = (text: string, query: string) => {
    if (!query || !text) return text;
    const regex = new RegExp(`(${query})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, index) => regex.test(part) ? <mark key={index} className="bg-yellow-200 px-1 rounded">{part}</mark> : part);
  };
  return <div className="min-h-screen">
      <Navigation />
      
      <main className="pt-20 pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="mb-6">
            <BackButton showText />
          </div>
          
          {/* Guest User Prompt */}
          {!user && <div className="mb-8">
              <LoginPrompt title="Scopri la Community Studentesca" description="Puoi navigare e vedere tutti gli studenti, ma per connetterti e chattare devi effettuare l'accesso." actionText="Accedi per connetterti con altri studenti" />
            </div>}
          
          {/* Header */}
          <div className="text-center space-y-4 mb-8">
            <h1 className="text-4xl font-bold bg-gradient-hero bg-clip-text text-transparent">
              Network Universitario
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Connettiti con studenti, tutor, attività e profili ufficiali di tutta Italia. Trova compagni di studio, organizzatori di eventi e nuove opportunità.
            </p>
            
            {/* Test Button */}
            
          </div>

          {/* Test Component */}
          {showTest && <div className="mb-8">
              <NetworkFiltersTest />
            </div>}

          <div className="grid md:grid-cols-4 gap-8">
            {/* Filters Sidebar - Desktop */}
            <div className="md:col-span-1">
              <NetworkFilters searchQuery={searchQuery} onSearchChange={setSearchQuery} filters={filters} onFilterChange={updateFilter} onClearFilters={clearFilters} totalCount={totalCount} filteredCount={filteredCount} profiles={profiles} />
            </div>

            {/* Results */}
            <div className="md:col-span-3">{" "}

            {loading ? <div className="grid md:grid-cols-2 gap-6">
                {Array.from({
                length: 6
              }).map((_, i) => <Card key={i} className="animate-pulse">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 bg-muted rounded-full" />
                        <div className="space-y-2">
                          <div className="w-24 h-4 bg-muted rounded" />
                          <div className="w-16 h-3 bg-muted rounded" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="w-full h-3 bg-muted rounded" />
                        <div className="w-3/4 h-3 bg-muted rounded" />
                      </div>
                    </CardContent>
                  </Card>)}
              </div> : profiles.length === 0 ? <Card>
                <CardContent className="p-8 text-center">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">
                    {searchQuery && searchQuery.length >= 2 ? 'Nessun utente trovato' : 'Inizia la tua ricerca'}
                  </h3>
                  <p className="text-muted-foreground">
                    {searchQuery && searchQuery.length >= 2 ? 'Prova a modificare i termini di ricerca o i filtri.' : 'Cerca persone per nome, cognome o nickname per vedere i risultati.'}
                  </p>
                  {searchQuery && searchQuery.length < 2 && searchQuery.length > 0 && <p className="text-sm text-muted-foreground mt-2">
                      Digita almeno 2 caratteri per iniziare la ricerca.
                    </p>}
                </CardContent>
              </Card> : <div className="space-y-6">
                {/* Results Stats */}
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Trovati {filteredCount} risultat{filteredCount === 1 ? 'o' : 'i'}
                    {searchQuery && ` per "${searchQuery}"`}
                  </p>
                </div>

                {/* User Cards Grid */}
                <div className="grid md:grid-cols-2 gap-6">
                  {profiles.map(profile => {
                  const userTypeInfo = getUserTypeInfo(profile.user_type);
                  const UserTypeIcon = userTypeInfo.icon;
                    return <Card key={profile.user_id} className="group hover:shadow-card hover:scale-[1.02] transition-all duration-300 cursor-pointer border-border hover:border-primary/20" onClick={() => handleProfileClick(profile)}>
                         <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="w-12 h-12">
                                <AvatarImage src={profile.avatar_url || undefined} />
                                <AvatarFallback className="bg-gradient-hero text-white">
                                  {profile.display_name?.charAt(0)?.toUpperCase() || profile.nickname?.charAt(0)?.toUpperCase() || 'U'}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <h3 className="font-semibold text-base hover:text-primary transition-colors">
                                    {highlightText(profile.display_name || profile.nickname || 'Utente', searchQuery)}
                                  </h3>
                                  {profile.is_verified && <CheckCircle className="w-4 h-4 text-blue-500" />}
                                </div>
                                {profile.nickname && profile.display_name !== profile.nickname && <p className="text-sm text-muted-foreground">
                                    @{highlightText(profile.nickname, searchQuery)}
                                  </p>}
                              </div>
                            </div>
                            <Badge variant="secondary" className={`${userTypeInfo.color} flex items-center gap-1`}>
                              <UserTypeIcon className="w-3 h-3" />
                              {userTypeInfo.label}
                            </Badge>
                          </div>

                          {/* Profile Info */}
                          <div className="space-y-2 mb-4">
                            {profile.user_type === 'activity' && profile.activity_name && <div className="flex items-center gap-2 text-sm">
                                <Building className="w-4 h-4 text-muted-foreground" />
                                <span className="font-medium">{profile.activity_name}</span>
                              </div>}
                            
                            {profile.address_city && <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <MapPin className="w-4 h-4" />
                                <span>{profile.address_city}</span>
                              </div>}
                            
                            {profile.university && <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <GraduationCap className="w-4 h-4" />
                                <span className="truncate">{profile.university}</span>
                              </div>}
                            
                            {profile.faculty && <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <BookOpen className="w-4 h-4" />
                                <span className="truncate">{profile.faculty}</span>
                              </div>}

                            {profile.offers_online_lessons && <div className="flex items-center gap-2 text-sm text-green-600">
                                <Globe className="w-4 h-4" />
                                <span>Lezioni online disponibili</span>
                              </div>}
                          </div>

                          {/* Subjects for tutors */}
                          {profile.subjects_taught && profile.subjects_taught.length > 0 && <div className="flex flex-wrap gap-1 mb-4">
                              {profile.subjects_taught.slice(0, 3).map((subject: string, index: number) => <Badge key={index} variant="outline" className="text-xs">
                                  {subject}
                                </Badge>)}
                              {profile.subjects_taught.length > 3 && <Badge variant="outline" className="text-xs">
                                  +{profile.subjects_taught.length - 3}
                                </Badge>}
                            </div>}

                          {profile.bio && <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                              {profile.bio}
                            </p>}

                          {/* Stats */}
                          {profile.followers_count > 0 && <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                              <Star className="w-4 h-4" />
                              <span>{profile.followers_count} follower{profile.followers_count === 1 ? '' : 's'}</span>
                            </div>}

                          {/* Action Buttons */}
                          <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                            {user ? profile.user_type === 'student' ? <FriendshipButton userId={profile.user_id} className="flex-1" /> : <FollowButton activityUserId={profile.user_id} className="flex-1" /> : <Button variant="outline" className="flex-1" onClick={e => {
                          e.stopPropagation();
                          toast({
                            title: 'Accesso richiesto',
                            description: 'Effettua il login per connetterti con altri utenti',
                            variant: 'destructive'
                          });
                        }}>
                                {profile.user_type === 'student' ? 'Connetti' : 'Segui'}
                              </Button>}
                            
                          </div>
                        </CardContent>
                      </Card>;
                })}
                </div>
              </div>}
          </div>
        </div>

        </div>
      </main>

      <Footer />
    </div>;
};
export default Network;