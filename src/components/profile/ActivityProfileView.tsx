import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { 
  MapPin, 
  Mail, 
  Phone, 
  Globe, 
  Instagram, 
  Facebook, 
  Twitter, 
  Linkedin, 
  Youtube, 
  ExternalLink,
  Building,
  Monitor,
  Calendar,
  Clock,
  Users
} from 'lucide-react';
import { OpeningHoursDisplay } from '@/components/OpeningHours/OpeningHoursDisplay';
import { OpeningHoursBadge } from '@/components/OpeningHours/OpeningHoursBadge';
import VerifiedBadge from '@/components/VerifiedBadge';
import { useUserEvents } from '@/hooks/useUserEvents';
import { useRealtimeActivityProfile } from '@/hooks/useRealtimeActivityProfile';
import { useProfileImageSync } from '@/hooks/useProfileImageSync';
import { useProfileImageUrl } from '@/hooks/useProfileImageUrl';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

interface ActivityProfileViewProps {
  profile: any;
  isOwnProfile?: boolean;
}

const getSocialIcon = (platform: string) => {
  const platformLower = platform.toLowerCase();
  switch (platformLower) {
    case 'instagram': return <Instagram className="w-4 h-4" />;
    case 'facebook': return <Facebook className="w-4 h-4" />;
    case 'twitter': case 'x': return <Twitter className="w-4 h-4" />;
    case 'linkedin': return <Linkedin className="w-4 h-4" />;
    case 'youtube': return <Youtube className="w-4 h-4" />;
    default: return <ExternalLink className="w-4 h-4" />;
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

export const ActivityProfileView: React.FC<ActivityProfileViewProps> = ({ 
  profile: initialProfile, 
  isOwnProfile = false 
}) => {
  const navigate = useNavigate();
  const { events, loading: eventsLoading, fetchUserEvents } = useUserEvents();
  
  // Use realtime profile data if available, fallback to initial profile
  const { profile: realtimeProfile } = useRealtimeActivityProfile(
    isOwnProfile ? undefined : initialProfile?.user_id
  );
  
  // Use realtime profile if available, otherwise use initial profile
  const profile = realtimeProfile || initialProfile;

  // Enable real-time profile image synchronization
  useProfileImageSync();

  // Use profile image URL with cache-buster for activity
  const { imageUrl: profileImageUrl, handleImageError } = useProfileImageUrl({
    userId: profile?.user_id,
    currentImageUrl: profile?.avatar_url,
    fallbackUrl: undefined
  });

  // Fetch events when component loads
  useEffect(() => {
    if (profile?.user_id) {
      fetchUserEvents(profile.user_id);
    }
  }, [profile?.user_id, fetchUserEvents]);

  // Parse social links
  const socialLinks = React.useMemo(() => {
    if (!profile?.social_links) return {};
    try {
      return typeof profile.social_links === 'string' 
        ? JSON.parse(profile.social_links) 
        : profile.social_links;
    } catch {
      return {};
    }
  }, [profile?.social_links]);

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent" />
        <CardHeader className="-mt-16 relative">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="w-24 h-24 border-4 border-background shadow-lg">
                <AvatarImage 
                  src={profileImageUrl || ''} 
                  alt={`Logo di ${profile?.activity_name || profile?.display_name || 'Attività'}`}
                  className="object-cover"
                  onError={handleImageError}
                />
                <AvatarFallback className="text-xl bg-primary/10 text-primary">
                  <Building className="w-12 h-12" />
                </AvatarFallback>
              </Avatar>
              <div className="pt-12">
                <div className="flex items-center gap-2 mb-2">
                  <h1 className="text-3xl font-bold">
                    {profile?.activity_name || profile?.display_name || 'Attività'}
                  </h1>
                  {profile?.is_verified && <VerifiedBadge size="lg" />}
                </div>
                <div className="flex items-center gap-3 mb-2">
                  {profile?.activity_category && (
                    <Badge 
                      variant="secondary" 
                      className={`${getCategoryColor(profile.activity_category)} text-sm`}
                    >
                      <Building className="w-4 h-4 mr-1" />
                      {profile.activity_category}
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-sm">
                    {profile?.activity_type === 'online' ? (
                      <>
                        <Monitor className="w-4 h-4 mr-1" />
                        Attività Online
                      </>
                    ) : (
                      <>
                        <Building className="w-4 h-4 mr-1" />
                        Attività Fisica
                      </>
                    )}
                  </Badge>
                  {profile?.activity_type === 'physical' && profile?.opening_hours && (
                    <OpeningHoursBadge 
                      openingHours={profile.opening_hours} 
                      profileUserId={profile.user_id}
                    />
                  )}
                </div>
                {profile?.address_city && (
                  <p className="text-muted-foreground flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {profile.address_city}
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          {profile?.activity_description && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Descrizione</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {profile.activity_description}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Events Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Eventi Organizzati
                {isOwnProfile && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate('/eventi/crea')}
                    className="ml-auto"
                  >
                    Crea Evento
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {eventsLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-muted rounded mb-2" />
                      <div className="h-3 bg-muted rounded w-3/4" />
                    </div>
                  ))}
                </div>
              ) : events.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">
                    {isOwnProfile ? 'Non hai ancora creato eventi' : 'Nessun evento organizzato'}
                  </p>
                  {isOwnProfile && (
                    <Button onClick={() => navigate('/eventi/crea')}>
                      Crea il tuo primo evento
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {events.slice(0, 6).map((event) => (
                    <div 
                      key={event.id} 
                      className="border rounded-lg p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                      onClick={() => navigate(`/eventi/${event.id}`)}
                    >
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
                              {format(new Date(event.start_date), 'dd/MM/yyyy', { locale: it })}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {format(new Date(event.start_date), 'HH:mm', { locale: it })}
                            </div>
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {event.location_name}
                            </div>
                            <div className="flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {event.participant_count || 0} partecipanti
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {events.length > 6 && (
                    <div className="text-center pt-4">
                      <Button 
                        variant="outline" 
                        onClick={() => navigate('/eventi')}
                      >
                        Vedi tutti gli eventi ({events.length})
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Contatti</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {profile?.contact_email && (
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <a 
                    href={`mailto:${profile.contact_email}`}
                    className="text-primary hover:underline break-all"
                  >
                    {profile.contact_email}
                  </a>
                </div>
              )}
              
              {profile?.contact_phone && (
                <div className="flex items-center gap-3 text-sm">
                  <Phone className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <a 
                    href={`tel:${profile.contact_phone}`}
                    className="text-primary hover:underline"
                  >
                    {profile.contact_phone}
                  </a>
                </div>
              )}
              
              {profile?.website && (
                <div className="flex items-center gap-3 text-sm">
                  <Globe className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <a 
                    href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline break-all"
                  >
                    {profile.website}
                  </a>
                </div>
              )}
              
              {/* Social Links */}
              {Object.keys(socialLinks).length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Social & Collegamenti</h4>
                  <div className="space-y-2">
                    {Object.entries(socialLinks).map(([platform, url]) => (
                      <div key={platform} className="flex items-center gap-3 text-sm">
                        {getSocialIcon(platform)}
                        <a 
                          href={String(url).startsWith('http') ? String(url) : `https://${url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline capitalize break-all"
                        >
                          {platform}
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Location for Physical Activities */}
          {profile?.activity_type === 'physical' && (
            profile?.full_address || (profile?.address_street && profile?.address_city)
          ) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Dove siamo
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  {profile.full_address || 
                   `${profile.address_street || ''} ${profile.address_number || ''}`.trim()}
                </p>
                {profile.address_city && (
                  <p className="text-sm font-medium">
                    {profile.address_city}
                  </p>
                )}
                {profile.full_address && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const query = encodeURIComponent(profile.full_address);
                      window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                    }}
                    className="w-full"
                  >
                    <MapPin className="w-4 h-4 mr-2" />
                    Visualizza su Google Maps
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {/* Opening Hours for Physical Activities */}
          {profile?.activity_type === 'physical' && profile?.opening_hours && (
            <OpeningHoursDisplay 
              openingHours={profile.opening_hours} 
              profileUserId={profile.user_id}
            />
          )}

          {/* Online Activity Badge */}
          {profile?.activity_type === 'online' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Monitor className="w-5 h-5" />
                  Attività Online
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Questa è un'attività che opera principalmente online.
                </p>
                {profile.website && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(
                      profile.website.startsWith('http') ? profile.website : `https://${profile.website}`,
                      '_blank'
                    )}
                    className="w-full"
                  >
                    <Globe className="w-4 h-4 mr-2" />
                    Visita il sito
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};