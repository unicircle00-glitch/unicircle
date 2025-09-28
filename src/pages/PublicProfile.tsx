import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useProfiles } from '@/hooks/useProfiles';
import { useUserEvents } from '@/hooks/useUserEvents';
import { useConversations } from '@/hooks/useConversations';
import { useAuth } from '@/hooks/useAuth';
import { ArrowLeft, MessageCircle, UserPlus, MapPin, GraduationCap, Users, Calendar, Clock, Euro, Phone, Mail, Globe, Building, Monitor, Instagram, Facebook, Twitter, Linkedin, Youtube, ExternalLink } from 'lucide-react';
import Navigation from '@/components/ui/navigation';
import Footer from '@/components/Footer';
import { StartChatButton } from '@/components/StartChatButton';
import { QuickMessageDialog } from '@/components/QuickMessageDialog';
import FollowButton from '@/components/FollowButton';
import { FriendshipButton } from '@/components/FriendshipButton';
import OfficialProfileHeader from '@/components/OfficialProfileHeader';
import OfficialAnnouncementsSection from '@/components/OfficialAnnouncementsSection';
import OfficialEventsSection from '@/components/OfficialEventsSection';
import VerifiedBadge from '@/components/VerifiedBadge';
import { useRealtimeActivityProfile } from '@/hooks/useRealtimeActivityProfile';
import { ActivityProfileView } from '@/components/profile/ActivityProfileView';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import GuestPrompt from '@/components/GuestPrompt';
const PublicProfile = () => {
  const {
    userId
  } = useParams<{
    userId: string;
  }>();
  const navigate = useNavigate();
  const {
    user
  } = useAuth();
  const {
    fetchUserProfile
  } = useProfiles();
  const {
    events,
    loading: eventsLoading,
    fetchUserEvents
  } = useUserEvents();
  const {
    getOrCreateConversation
  } = useConversations();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Get realtime profile data for activities
  const {
    profile: realtimeProfile
  } = useRealtimeActivityProfile(userId);

  // Use realtime profile if available and it's an activity
  const displayProfile = (realtimeProfile?.user_type === 'activity' ? realtimeProfile : profile) || profile;

  // Protect this page - require authentication
  const {
    shouldShowContent
  } = useAuthGuard({
    requireAuth: true,
    onRedirect: () => {
      console.log('Redirecting to auth from profile view');
    }
  });
  useEffect(() => {
    if (userId) {
      loadProfile();
    }
  }, [userId]);
  const loadProfile = async () => {
    try {
      setLoading(true);
      const userData = await fetchUserProfile(userId!);
      if (userData) {
        setProfile(userData);
        // Fetch user's events
        fetchUserEvents(userId!);
      } else {
        toast.error('Profilo non trovato');
        navigate('/network');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      toast.error('Errore nel caricamento del profilo');
      navigate('/network');
    } finally {
      setLoading(false);
    }
  };

  // Real-time profile updates
  useEffect(() => {
    if (!userId) return;
    const channel = supabase.channel('profile-updates').on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'profiles',
      filter: `user_id=eq.${userId}`
    }, () => {
      // Reload profile when updated
      loadProfile();
    }).subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  // Real-time events updates
  useEffect(() => {
    if (!userId) return;
    const eventsChannel = supabase.channel('user-events-updates').on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'events',
      filter: `user_id=eq.${userId}`
    }, () => {
      // Reload user events when their events are updated
      fetchUserEvents(userId);
    }).on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'event_participants',
      filter: `user_id=eq.${userId}`
    }, () => {
      // Reload user events when their participation changes
      fetchUserEvents(userId);
    }).subscribe();
    return () => {
      supabase.removeChannel(eventsChannel);
    };
  }, [userId, fetchUserEvents]);
  const getSocialIcon = (platform: string) => {
    const platformLower = platform.toLowerCase();
    switch (platformLower) {
      case 'instagram':
        return <Instagram className="w-4 h-4" />;
      case 'facebook':
        return <Facebook className="w-4 h-4" />;
      case 'twitter':
      case 'x':
        return <Twitter className="w-4 h-4" />;
      case 'linkedin':
        return <Linkedin className="w-4 h-4" />;
      case 'youtube':
        return <Youtube className="w-4 h-4" />;
      default:
        return <ExternalLink className="w-4 h-4" />;
    }
  };
  const getCategoryColor = (category: string | null) => {
    if (!category) return 'bg-muted text-muted-foreground';
    const colors: Record<string, string> = {
      'Bar/Pub': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
      'Ristorante': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      'Pizzeria': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      'Caffetteria': 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
      'Palestra/Fitness': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      'Centro Sportivo': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      'Piscina': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200',
      'Biblioteca': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      'Coworking': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      'Discoteca/Club': 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
      'Negozio': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      'Servizi Online': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
      'Altro': 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
    };
    return colors[category] || colors['Altro'];
  };
  const handleContact = async () => {
    if (!profile) return;
    try {
      const conversationId = await getOrCreateConversation(profile.user_id);
      if (conversationId) {
        navigate(`/chat/${conversationId}`);
      } else {
        toast.error('Impossibile avviare la conversazione');
      }
    } catch (error) {
      toast.error('Errore nell\'avviare la conversazione');
    }
  };

  // Don't show content if authentication is required but user is not authenticated
  if (!shouldShowContent) {
    // Check if this is an activity profile to show appropriate prompt
    const isActivityProfile = displayProfile?.user_type === 'activity';
    return <GuestPrompt type={isActivityProfile ? "activity" : "profile"} returnPath={`/profilo-utente/${userId}`} title={isActivityProfile && displayProfile?.activity_name ? `Profilo completo di ${displayProfile.activity_name}` : undefined} />;
  }
  if (loading) {
    return <div className="min-h-screen">
        <Navigation />
        <div className="pt-20 pb-16">
          <div className="max-w-4xl mx-auto px-4">
            <Card>
              <CardContent className="p-8">
                <div className="text-center">Caricamento profilo...</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>;
  }
  if (!profile) {
    return <div className="min-h-screen">
        <Navigation />
        <div className="pt-20 pb-16">
          <div className="max-w-4xl mx-auto px-4">
            <Card>
              <CardContent className="p-8">
                <div className="text-center">
                  <p className="text-muted-foreground mb-4">Profilo non trovato</p>
                  <Button onClick={() => navigate('/network')}>
                    Torna al Network
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>;
  }

  // Check if this is an official profile
  const isOfficialProfile = profile.is_official && profile.user_type === 'official';
  if (isOfficialProfile) {
    return <div className="min-h-screen">
        <Navigation />
        
        <main className="pt-20 pb-16">
          <div className="max-w-4xl mx-auto px-4 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <Button variant="ghost" onClick={() => navigate('/network')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Torna al Network
              </Button>
            </div>

            {/* Official Profile Header */}
            <OfficialProfileHeader profile={profile} />

            {/* Content Grid */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Left Column - Events */}
              <div className="lg:col-span-2">
                <OfficialEventsSection events={events} loading={eventsLoading} profileName={profile.display_name || profile.nickname || 'UniCircle'} />
              </div>
              
              {/* Right Column - Announcements */}
              <div className="lg:col-span-1">
                <OfficialAnnouncementsSection profileUserId={profile.user_id} profileName={profile.display_name || profile.nickname || 'UniCircle'} />
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>;
  }
  return <div className="min-h-screen">
      <Navigation />
      
      <main className="pt-20 pb-16">
        <div className="max-w-4xl mx-auto px-4 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => navigate('/network')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Torna al Network
            </Button>
          </div>

          {/* Activity Profile - Enhanced */}
          {displayProfile.user_type === 'activity' ? <div className="space-y-6">
              {/* Follow Button for Activities */}
              <div className="flex justify-end">
                <FollowButton activityUserId={displayProfile.user_id} showFollowersCount={true} variant="default" size="default" />
              </div>
              
              {/* Complete Activity Profile View */}
              <ActivityProfileView profile={displayProfile} isOwnProfile={false} />
            </div> : (/* Standard User Profile */
        <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <Avatar className="w-20 h-20">
                      <AvatarImage src={profile.avatar_url || undefined} alt={`Foto profilo di ${profile.display_name || profile.nickname || 'Utente'}`} className="object-cover" />
                      <AvatarFallback className="text-lg">
                        {profile.display_name?.charAt(0)?.toUpperCase() || profile.nickname?.charAt(0)?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-2xl mb-1">
                          {profile.display_name || profile.nickname || 'Utente'}
                        </CardTitle>
                        {profile.is_verified && <VerifiedBadge size="md" />}
                      </div>
                      <p className="text-muted-foreground">
                        {profile.nickname && profile.display_name !== profile.nickname && `@${profile.nickname}`}
                      </p>
                      {profile.first_name && profile.last_name && <p className="text-sm text-muted-foreground">
                          {profile.first_name} {profile.last_name}
                        </p>}
                      <p className="text-sm text-muted-foreground">
                        {profile.user_type === 'student' && 'Studente'}
                        {profile.user_type === 'tutor' && 'Tutor'}
                        {profile.user_type === 'activity' && 'Attività'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {user && user.id !== profile.user_id && (profile.user_type === 'student' || profile.user_type === 'tutor') && <>
                        <FriendshipButton userId={profile.user_id} className="text-sm" />
                        <QuickMessageDialog targetUserId={profile.user_id} targetUserName={profile.display_name || profile.nickname || 'questo utente'} targetUserAvatar={profile.avatar_url || undefined} triggerButton={<Button size="sm" className="bg-gradient-hero hover:shadow-elegant">
                              <MessageCircle className="w-4 h-4 mr-1" />
                              Contatta
                            </Button>} />
                      </>}
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {/* Profile Info */}
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Left Column */}
                  

                  {/* Right Column */}
                  <div className="space-y-4">
                    {profile.specialization && <div className="flex items-center gap-2 text-sm">
                        <span className="font-medium">Specializzazione:</span>
                        <span>{profile.specialization}</span>
                      </div>}

                    {profile.hourly_rate && <div className="flex items-center gap-2 text-sm">
                        <span className="font-medium">Tariffa oraria:</span>
                        <span>€{profile.hourly_rate}/h</span>
                      </div>}
                  </div>
                </div>

                {/* Bio */}
                {profile.bio && <div>
                    <h3 className="font-semibold mb-2">Bio</h3>
                    <p className="text-sm text-muted-foreground">{profile.bio}</p>
                  </div>}

                {/* Interests */}
                {profile.interests && profile.interests.length > 0 && <div>
                    <h3 className="font-semibold mb-2">Interessi</h3>
                    <div className="flex flex-wrap gap-2">
                      {profile.interests.map((interest: string, index: number) => <Badge key={index} variant="secondary" className="text-xs">
                          {interest}
                        </Badge>)}
                    </div>
                  </div>}

                {/* Social Contact */}
                {profile.social_contact && <div>
                    <h3 className="font-semibold mb-2">Contatto Social</h3>
                    <p className="text-sm text-muted-foreground">{profile.social_contact}</p>
                  </div>}

                {/* Tutor Section */}
                {profile.is_tutor_active && <div className="border-t pt-6">
                    <h3 className="font-semibold mb-4 flex items-center gap-2">
                      <GraduationCap className="w-5 h-5" />
                      Sezione Tutor
                    </h3>
                    
                    <div className="space-y-4">
                      {profile.subjects_taught && profile.subjects_taught.length > 0 && <div>
                          <h4 className="font-medium mb-2">Materie insegnate</h4>
                          <div className="flex flex-wrap gap-2">
                            {profile.subjects_taught.map((subject: string, index: number) => <Badge key={index} variant="outline" className="text-sm">
                                {subject}
                              </Badge>)}
                          </div>
                        </div>}

                      <div className="grid md:grid-cols-2 gap-4">
                        {profile.tutor_university && <div className="flex items-center gap-2 text-sm">
                            <Users className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium">Università:</span>
                            <span>{profile.tutor_university}</span>
                          </div>}

                        {profile.tutor_degree && <div className="flex items-center gap-2 text-sm">
                            <GraduationCap className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium">Laurea:</span>
                            <span>{profile.tutor_degree}</span>
                          </div>}

                        {profile.tutor_hourly_rate && <div className="flex items-center gap-2 text-sm">
                            <Euro className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium">Tariffa:</span>
                            <span>€{profile.tutor_hourly_rate}/h</span>
                          </div>}

                        {profile.price_range && <div className="flex items-center gap-2 text-sm">
                            <span className="font-medium">Range di prezzo:</span>
                            <span>{profile.price_range}</span>
                          </div>}
                      </div>

                      {profile.tutor_bio && <div>
                          <h4 className="font-medium mb-2">Presentazione come tutor</h4>
                          <p className="text-sm text-muted-foreground">{profile.tutor_bio}</p>
                        </div>}

                      {profile.tutor_social_contact && <div>
                          <h4 className="font-medium mb-2">Contatto per lezioni</h4>
                          <p className="text-sm text-muted-foreground">{profile.tutor_social_contact}</p>
                        </div>}
                    </div>
                  </div>}
              </CardContent>
            </Card>)}

          {/* Events Section for non-activity profiles */}
          {profile.user_type !== 'activity' && <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Eventi
                </CardTitle>
              </CardHeader>
              <CardContent>
                {eventsLoading ? <div className="space-y-4">
                    {Array.from({
                length: 3
              }).map((_, i) => <div key={i} className="animate-pulse">
                        <div className="h-4 bg-muted rounded mb-2" />
                        <div className="h-3 bg-muted rounded w-3/4" />
                      </div>)}
                  </div> : events.length === 0 ? <p className="text-muted-foreground text-center py-8">
                    Nessun evento disponibile
                  </p> : <div className="space-y-4">
                    {events.filter(event => {
                const now = new Date();
                const eventEnd = event.end_date ? new Date(event.end_date) : new Date(event.start_date);
                return eventEnd > now; // Show only active events
              }).slice(0, 6).map(event => <div key={event.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors cursor-pointer" onClick={() => navigate(`/eventi/${event.id}`)}>
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-semibold text-primary hover:underline">
                              {event.title}
                            </h4>
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {event.description}
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {format(new Date(event.start_date), 'dd/MM/yyyy', {
                          locale: it
                        })}
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {format(new Date(event.start_date), 'HH:mm', {
                          locale: it
                        })}
                              </div>
                              <div className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {event.location_name}
                              </div>
                              <div className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {event.participant_count} partecipanti
                              </div>
                            </div>
                          </div>
                          
                          {event.cover_image_url && <div className="ml-4">
                              <img src={event.cover_image_url} alt={event.title} className="w-16 h-16 rounded-lg object-cover" />
                            </div>}
                        </div>
                      </div>)}
                    
                    {events.length > 6 && <div className="text-center pt-4">
                        <Button variant="outline" onClick={() => navigate('/eventi')}>
                          Vedi tutti gli eventi
                        </Button>
                      </div>}
                  </div>}
              </CardContent>
            </Card>}
        </div>
      </main>

      <Footer />
    </div>;
};
export default PublicProfile;