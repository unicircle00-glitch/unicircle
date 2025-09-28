import React from 'react';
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
import { NewOpeningHoursDisplay } from '@/components/OpeningHours/NewOpeningHoursDisplay';
import { NewOpeningHoursBadge } from '@/components/OpeningHours/NewOpeningHoursBadge';
import { useOrganizationOpeningHours } from '@/hooks/useOrganizationOpeningHours';
import VerifiedBadge from '@/components/VerifiedBadge';
import { useUserEvents } from '@/hooks/useUserEvents';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { useProfileImageSync } from '@/hooks/useProfileImageSync';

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
  
  const colorMap: Record<string, string> = {
    'Bar/Pub': 'bg-amber-100 text-amber-800',
    'Ristorante': 'bg-red-100 text-red-800',
    'Pizzeria': 'bg-orange-100 text-orange-800',
    'Caffetteria': 'bg-yellow-100 text-yellow-800',
    'Palestra/Fitness': 'bg-green-100 text-green-800',
    'Centro Sportivo': 'bg-emerald-100 text-emerald-800',
    'Piscina': 'bg-blue-100 text-blue-800',
    'Biblioteca': 'bg-purple-100 text-purple-800',
    'Coworking': 'bg-indigo-100 text-indigo-800',
    'Aula Studio': 'bg-violet-100 text-violet-800',
    'Discoteca/Club': 'bg-pink-100 text-pink-800',
    'Locale Notturno': 'bg-rose-100 text-rose-800',
    'Eventi': 'bg-cyan-100 text-cyan-800',
    'Negozio': 'bg-teal-100 text-teal-800',
    'Libreria': 'bg-slate-100 text-slate-800',
    'Cartoleria': 'bg-gray-100 text-gray-800',
    'Servizi Online': 'bg-sky-100 text-sky-800',
    'Piattaforma Digitale': 'bg-indigo-100 text-indigo-800',
    'App/Software': 'bg-blue-100 text-blue-800',
    'Altro': 'bg-muted text-muted-foreground'
  };
  
  return colorMap[category] || 'bg-muted text-muted-foreground';
};

export const ActivityProfileView: React.FC<ActivityProfileViewProps> = ({ 
  profile, 
  isOwnProfile = false 
}) => {
  const navigate = useNavigate();
  const { events, loading: eventsLoading, fetchUserEvents } = useUserEvents();
  const { openingHours } = useOrganizationOpeningHours(profile?.user_id);
  
  // Enable real-time profile image synchronization
  useProfileImageSync();

  // Fetch events when component mounts
  React.useEffect(() => {
    if (profile?.user_id) {
      fetchUserEvents(profile.user_id);
    }
  }, [profile?.user_id, fetchUserEvents]);

  // Parse social links
  const parseSocialLinks = (socialLinksData: any) => {
    if (!socialLinksData) return [];
    
    try {
      if (typeof socialLinksData === 'string') {
        return JSON.parse(socialLinksData);
      } else if (Array.isArray(socialLinksData)) {
        return socialLinksData;
      } else if (typeof socialLinksData === 'object') {
        return Object.entries(socialLinksData).map(([platform, url]) => ({
          platform,
          url
        }));
      }
    } catch (error) {
      console.error('Error parsing social links:', error);
    }
    
    return [];
  };

  const socialLinks = parseSocialLinks(profile.social_links);

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <Card className="overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-shrink-0">
              <Avatar className="w-32 h-32">
                <AvatarImage 
                  src={profile.avatar_url} 
                  alt={profile.activity_name}
                  className="object-cover"
                />
                <AvatarFallback className="text-2xl">
                  {profile.activity_name ? profile.activity_name.charAt(0).toUpperCase() : 'A'}
                </AvatarFallback>
              </Avatar>
            </div>
            
            <div className="flex-1 space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <h1 className="text-2xl font-bold">{profile.activity_name}</h1>
                  {profile.is_verified && <VerifiedBadge />}
                </div>
                
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  {profile.activity_category && (
                    <Badge className={getCategoryColor(profile.activity_category)}>
                      {profile.activity_category}
                    </Badge>
                  )}
                  
                  <Badge variant={profile.activity_type === 'physical' ? 'default' : 'secondary'}>
                    {profile.activity_type === 'physical' ? (
                      <><Building className="w-3 h-3 mr-1" /> Attività Fisica</>
                    ) : (
                      <><Monitor className="w-3 h-3 mr-1" /> Attività Online</>
                    )}
                  </Badge>
                  
                  {profile.activity_type === 'physical' && profile.address_city && (
                    <Badge variant="outline">
                      <MapPin className="w-3 h-3 mr-1" />
                      {profile.address_city}
                    </Badge>
                  )}
                  
                  {profile.activity_type === 'physical' && (
                    <NewOpeningHoursBadge
                      organizationId={profile.user_id}
                      openingHours={openingHours}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Description */}
      {profile.activity_description && (
        <Card>
          <CardHeader>
            <CardTitle>Descrizione</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground leading-relaxed">
              {profile.activity_description}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Events Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Eventi Organizzati
            </CardTitle>
            {isOwnProfile && (
              <Button
                onClick={() => navigate('/create-event')}
                size="sm"
              >
                Crea Evento
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {eventsLoading ? (
            <p className="text-muted-foreground">Caricamento eventi...</p>
          ) : events.length > 0 ? (
            <div className="grid gap-4">
              {events.slice(0, 3).map((event) => (
                <div 
                  key={event.id}
                  className="flex items-center justify-between p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => navigate(`/event/${event.id}`)}
                >
                  <div className="flex-1">
                    <h3 className="font-semibold">{event.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(event.start_date), 'dd MMMM yyyy - HH:mm', { locale: it })}
                    </p>
                    {event.location_name && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {event.location_name}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span>{event.participant_count || 0}</span>
                  </div>
                </div>
              ))}
              {events.length > 3 && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate('/events')}
                >
                  Vedi tutti gli eventi ({events.length})
                </Button>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground">
              {isOwnProfile ? 'Non hai ancora organizzato eventi.' : 'Nessun evento organizzato.'}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Contact Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle>Informazioni di Contatto</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {profile.contact_email && (
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-muted-foreground" />
                  <a 
                    href={`mailto:${profile.contact_email}`}
                    className="text-primary hover:underline"
                  >
                    {profile.contact_email}
                  </a>
                </div>
              )}
              
              {profile.contact_phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-muted-foreground" />
                  <a 
                    href={`tel:${profile.contact_phone}`}
                    className="text-primary hover:underline"
                  >
                    {profile.contact_phone}
                  </a>
                </div>
              )}
              
              {profile.website && (
                <div className="flex items-center gap-3">
                  <Globe className="w-5 h-5 text-muted-foreground" />
                  <a 
                    href={profile.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    {profile.website.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
              
              {socialLinks.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-muted-foreground">Social Media</h4>
                  <div className="flex flex-wrap gap-2">
                    {socialLinks.map((link, index) => (
                      <a
                        key={index}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-2 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
                      >
                        {getSocialIcon(link.platform)}
                        <span className="text-sm capitalize">{link.platform}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Location for Physical Activities */}
          {profile.activity_type === 'physical' && (profile.address_street || profile.address_city) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Posizione
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="font-medium">
                    {[profile.address_street, profile.address_number].filter(Boolean).join(' ')}
                  </p>
                  <p className="text-muted-foreground">{profile.address_city}</p>
                  
                  {profile.address_coordinates && (
                    <a
                      href={`https://maps.google.com/?q=${profile.address_coordinates.lat},${profile.address_coordinates.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline text-sm"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Visualizza su Google Maps
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Opening Hours */}
        <div className="space-y-6">
          {profile.activity_type === 'physical' && (
            <NewOpeningHoursDisplay
              organizationId={profile.user_id}
              openingHours={openingHours}
            />
          )}

          {/* Online Activity Info */}
          {profile.activity_type === 'online' && profile.website && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Monitor className="w-5 h-5" />
                  Attività Online
                </CardTitle>
              </CardHeader>
              <CardContent>
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-primary hover:underline"
                >
                  <ExternalLink className="w-4 h-4" />
                  Visita il sito web
                </a>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};