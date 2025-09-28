import { Helmet } from 'react-helmet';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useUserFollowedProfiles, type FollowedProfile } from '@/hooks/useActivityFollow';
import Navigation from '@/components/ui/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Heart, MapPin, UserMinus, Users, Building, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { it } from 'date-fns/locale';
import VerifiedBadge from '@/components/VerifiedBadge';

const FollowedActivities = () => {
  const { user } = useAuth();
  const { followedProfiles, loading, unfollowProfile, refetch } = useUserFollowedProfiles();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  // Redirect to auth if not logged in
  if (!user) {
    navigate('/auth');
    return null;
  }

  const getDisplayName = (profile: FollowedProfile) => {
    if (profile.user_type === 'activity') {
      return profile.activity_name || profile.display_name;
    }
    return profile.display_name;
  };

  const getDescription = (profile: FollowedProfile) => {
    if (profile.user_type === 'activity') {
      return profile.activity_description;
    }
    return profile.bio;
  };

  const getTypeLabel = (profile: FollowedProfile) => {
    switch (profile.user_type) {
      case 'activity':
        return 'Attività';
      case 'official':
        return 'Ufficiale';
      case 'tutor':
        return 'Tutor';
      case 'student':
        return 'Studente';
      default:
        return 'Profilo';
    }
  };

  const getTypeColor = (profile: FollowedProfile) => {
    switch (profile.user_type) {
      case 'activity':
        return 'bg-blue-100 text-blue-800';
      case 'official':
        return 'bg-green-100 text-green-800';
      case 'tutor':
        return 'bg-purple-100 text-purple-800';
      case 'student':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryColor = (category: string | null) => {
    if (!category) return 'bg-muted text-muted-foreground';
    
    switch (category.toLowerCase()) {
      case 'bar': return 'bg-orange-100 text-orange-800';
      case 'ristorante': return 'bg-red-100 text-red-800';
      case 'club': return 'bg-purple-100 text-purple-800';
      case 'palestra': return 'bg-blue-100 text-blue-800';
      case 'centro_culturale': return 'bg-green-100 text-green-800';
      case 'negozio': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryLabel = (category: string | null) => {
    if (!category) return 'Attività';
    
    const labels: Record<string, string> = {
      'bar': 'Bar',
      'ristorante': 'Ristorante',
      'club': 'Club',
      'palestra': 'Palestra',
      'centro_culturale': 'Centro Culturale',
      'negozio': 'Negozio'
    };
    
    return labels[category] || category;
  };

  const filteredProfiles = followedProfiles.filter(profile => {
    const displayName = getDisplayName(profile);
    const description = getDescription(profile);
    const searchTerm = searchQuery.toLowerCase();
    
    return (
      displayName?.toLowerCase().includes(searchTerm) ||
      description?.toLowerCase().includes(searchTerm) ||
      profile.activity_category?.toLowerCase().includes(searchTerm) ||
      profile.address_city?.toLowerCase().includes(searchTerm) ||
      getTypeLabel(profile).toLowerCase().includes(searchTerm)
    );
  });

  const handleUnfollow = async (profileUserId: string, profileName: string) => {
    const success = await unfollowProfile(profileUserId);
    if (success) {
      toast.success(`Non segui più ${profileName}`);
      refetch();
    } else {
      toast.error('Errore durante l\'operazione. Riprova.');
    }
  };

  const handleViewProfile = (profileUserId: string) => {
    navigate(`/profilo-utente/${profileUserId}`);
  };

  const getProfileInitials = (profile: FollowedProfile) => {
    const name = getDisplayName(profile);
    return name ? name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : 'P';
  };

  return (
    <>
      <Helmet>
        <title>Profili Seguiti - UniCircle</title>
        <meta 
          name="description" 
          content="Gestisci i profili e le attività che segui su UniCircle. Rimani aggiornato sui tuoi interessi e scopri nuovi contenuti." 
        />
      </Helmet>

      <div className="min-h-screen bg-background">
        <Navigation />
        
        <main className="pt-20 pb-8">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-foreground mb-2">
                Profili Seguiti
              </h1>
              <p className="text-muted-foreground">
                Gestisci tutti i profili e le attività che segui
              </p>
            </div>

            {/* Search */}
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Cerca tra i profili seguiti..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Loading State */}
            {loading && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Caricamento profili...</p>
              </div>
            )}

            {/* Empty State */}
            {!loading && followedProfiles.length === 0 && (
              <Card>
                <CardContent className="text-center py-12">
                  <Heart className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Nessun profilo seguito</h3>
                  <p className="text-muted-foreground mb-4">
                    Non segui ancora nessun profilo. Inizia esplorando le attività e i profili ufficiali.
                  </p>
                  <div className="space-x-2">
                    <Button onClick={() => navigate('/attivita')}>
                      Esplora Attività
                    </Button>
                    <Button variant="outline" onClick={() => navigate('/profili-ufficiali')}>
                      Profili Ufficiali
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* No Search Results */}
            {!loading && followedProfiles.length > 0 && filteredProfiles.length === 0 && searchQuery && (
              <Card>
                <CardContent className="text-center py-8">
                  <Search className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">
                    Nessun profilo trovato per "{searchQuery}"
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Profiles List */}
            {!loading && filteredProfiles.length > 0 && (
              <div className="space-y-4">
                {filteredProfiles.map((profile) => (
                  <Card key={profile.followed_user_id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start space-x-4">
                        <div 
                          className="flex items-start space-x-4 flex-1 cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => handleViewProfile(profile.followed_user_id)}
                        >
                          <Avatar className="w-16 h-16 border-2 border-border">
                            <AvatarImage src={profile.avatar_url || undefined} />
                            <AvatarFallback className="bg-primary/10 text-primary font-semibold text-lg">
                              {getProfileInitials(profile)}
                            </AvatarFallback>
                          </Avatar>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <h3 className="font-semibold text-lg text-foreground">
                                    {getDisplayName(profile) || 'Profilo'}
                                  </h3>
                                  {profile.is_verified && <VerifiedBadge size="sm" />}
                                </div>
                                
                                <div className="flex items-center gap-2 mb-2">
                                  <Badge 
                                    variant="secondary" 
                                    className={getTypeColor(profile)}
                                  >
                                    {profile.user_type === 'official' && <CheckCircle className="w-3 h-3 mr-1" />}
                                    {profile.user_type === 'activity' && <Building className="w-3 h-3 mr-1" />}
                                    {getTypeLabel(profile)}
                                  </Badge>
                                  
                                  {profile.activity_category && (
                                    <Badge 
                                      variant="outline" 
                                      className={getCategoryColor(profile.activity_category)}
                                    >
                                      {getCategoryLabel(profile.activity_category)}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>

                            {getDescription(profile) && (
                              <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                                {getDescription(profile)}
                              </p>
                            )}

                            <div className="flex items-center justify-between text-sm text-muted-foreground">
                              {profile.address_city && (
                                <div className="flex items-center">
                                  <MapPin className="w-4 h-4 mr-1" />
                                  {profile.address_city}
                                </div>
                              )}

                              <div className="flex items-center space-x-4">
                                <div className="flex items-center">
                                  <Users className="w-4 h-4 mr-1" />
                                  {profile.followers_count} follower{profile.followers_count !== 1 ? 's' : ''}
                                </div>
                                
                                <span>
                                  Seguito {formatDistanceToNow(new Date(profile.followed_at), { 
                                    addSuffix: true, 
                                    locale: it 
                                  })}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Buttons Section */}
                      <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewProfile(profile.followed_user_id)}
                        >
                          Vedi Profilo
                        </Button>

                        <Button
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleUnfollow(profile.followed_user_id, getDisplayName(profile) || 'questo profilo')}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <UserMinus className="w-4 h-4 mr-1" />
                          Non seguire più
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Profile Count */}
            {!loading && followedProfiles.length > 0 && (
              <div className="mt-8 text-center">
                <p className="text-sm text-muted-foreground">
                  {followedProfiles.length} profil{followedProfiles.length !== 1 ? 'i seguiti' : 'o seguito'}
                  {searchQuery && ` • ${filteredProfiles.length} visualizzat${filteredProfiles.length !== 1 ? 'i' : 'o'}`}
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  );
};

export default FollowedActivities;