import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MapPin, Users, Phone, Globe, Building, Monitor, Smartphone, CheckCircle, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useActivityFollow } from '@/hooks/useActivityFollow';
import { ActivityProfile } from '@/hooks/useAdvancedActivityFilters';
import { useProfileImageSync } from '@/hooks/useProfileImageSync';
import { useProfileImageUrl } from '@/hooks/useProfileImageUrl';
import { useAuthRedirectHandler } from '@/hooks/useAuthGuard';
interface ActivityCardProps {
  activity: ActivityProfile;
  onFollowStatusChange?: (activityUserId: string, isFollowing: boolean) => void;
}
const ActivityCard: React.FC<ActivityCardProps> = ({
  activity,
  onFollowStatusChange
}) => {
  const navigate = useNavigate();
  const {
    user
  } = useAuth();
  const {
    isFollowing,
    followersCount,
    actionLoading,
    toggleFollow
  } = useActivityFollow(activity.user_id);
  const {
    redirectToProfile
  } = useAuthRedirectHandler();

  // Enable real-time profile image synchronization
  useProfileImageSync();

  // Use profile image URL with cache-buster for activity
  const { imageUrl: activityImageUrl, handleImageError } = useProfileImageUrl({
    userId: activity.user_id,
    currentImageUrl: activity.avatar_url,
    fallbackUrl: undefined
  });
  const handleViewProfile = () => {
    if (!user) {
      redirectToProfile(activity.user_id);
      return;
    }
    navigate(`/profilo-utente/${activity.user_id}`);
  };
  const handleFollowToggle = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    const success = await toggleFollow();
    if (success && onFollowStatusChange) {
      onFollowStatusChange(activity.user_id, !isFollowing);
    }
  };
  const getCategoryColor = (category: string | null) => {
    if (!category) return 'bg-muted text-muted-foreground';
    const colors: Record<string, string> = {
      'bar': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
      'ristorante': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      'pizzeria': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      'caffetteria': 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
      'palestra': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      'centro_sportivo': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      'piscina': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200',
      'biblioteca': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      'coworking': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      'discoteca': 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
      'negozio': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      'servizi_online': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
      'altro': 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
    };
    return colors[category] || colors['altro'];
  };
  const getCategoryLabel = (category: string | null) => {
    if (!category) return 'Attività';
    const labels: Record<string, string> = {
      'bar': 'Bar/Pub',
      'ristorante': 'Ristorante',
      'pizzeria': 'Pizzeria',
      'caffetteria': 'Caffetteria',
      'palestra': 'Palestra/Fitness',
      'centro_sportivo': 'Centro Sportivo',
      'piscina': 'Piscina',
      'biblioteca': 'Biblioteca',
      'coworking': 'Coworking',
      'aula_studio': 'Aula Studio',
      'discoteca': 'Discoteca/Club',
      'locale_notturno': 'Locale Notturno',
      'eventi': 'Eventi',
      'negozio': 'Negozio',
      'libreria': 'Libreria',
      'cartoleria': 'Cartoleria',
      'servizi_online': 'Servizi Online',
      'piattaforma_digitale': 'Piattaforma Digitale',
      'app_software': 'App/Software',
      'altro': 'Altro'
    };
    return labels[category] || category.charAt(0).toUpperCase() + category.slice(1);
  };
  const getActivityInitials = (name: string | null) => {
    if (!name) return 'A';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };
  const getActivityTypeIcon = (type: string | null) => {
    if (type === 'online') {
      return <Monitor className="w-3 h-3" />;
    }
    return <Building className="w-3 h-3" />;
  };
  const getActivityTypeLabel = (type: string | null) => {
    if (type === 'online') return 'Online';
    return 'Fisica';
  };
  return <Card className="hover:shadow-lg transition-all duration-300 group">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3 flex-1">
            <Avatar className="w-12 h-12 border-2 border-border">
              <AvatarImage 
                src={activityImageUrl || undefined} 
                alt={`Logo di ${activity.activity_name || activity.display_name}`}
                className="object-cover"
                onError={handleImageError}
              />
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                <Building className="w-6 h-6" />
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <CardTitle className="text-lg truncate">
                  {activity.activity_name || activity.display_name || 'Attività'}
                </CardTitle>
                {activity.is_verified && <CheckCircle className="w-4 h-4 text-blue-500 flex-shrink-0" />}
              </div>
              
              <div className="flex items-center gap-2 flex-wrap">
                {activity.activity_category && <Badge variant="secondary" className={`text-xs ${getCategoryColor(activity.activity_category)}`}>
                    <Building className="w-3 h-3 mr-1" />
                    {getCategoryLabel(activity.activity_category)}
                  </Badge>}
                
                {activity.activity_type && <Badge variant="outline" className="text-xs">
                    {getActivityTypeIcon(activity.activity_type)}
                    <span className="ml-1">{getActivityTypeLabel(activity.activity_type)}</span>
                  </Badge>}
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Description */}
        {activity.activity_description && <p className="text-muted-foreground text-sm line-clamp-3">
            {activity.activity_description}
          </p>}

        {/* Location */}
        {activity.address_city && <div className="flex items-center text-sm text-muted-foreground">
            <MapPin className="w-4 h-4 mr-2 flex-shrink-0" />
            <span className="truncate">
              {activity.address_street && activity.address_number && `${activity.address_street} ${activity.address_number}, `}
              {activity.address_city}
            </span>
          </div>}

        {/* Stats and Contact Info */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center">
            <Users className="w-4 h-4 mr-1" />
            <span>{followersCount} follower{followersCount !== 1 ? 's' : ''}</span>
          </div>
          
          <div className="flex items-center space-x-2">
            {activity.contact_phone && <Phone className="w-4 h-4" />}
            {activity.website && <Globe className="w-4 h-4" />}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-center pt-4 border-t px-2">
          <Button variant="outline" size="sm" onClick={handleViewProfile} className="flex items-center gap-2">
            <Eye className="w-4 h-4" />
            {!user ? 'Login per dettagli' : 'Vedi Profilo'}
          </Button>

          
        </div>
      </CardContent>
    </Card>;
};
export default ActivityCard;