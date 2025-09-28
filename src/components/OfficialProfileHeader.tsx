import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Users } from "lucide-react";
import VerifiedBadge from "./VerifiedBadge";
import { useFollowOfficialProfile, useIsFollowingProfile, useGetFollowersCount } from "@/hooks/useOfficialProfile";
import { useState } from "react";
import { toast } from "sonner";
import { QuickMessageDialog } from "./QuickMessageDialog";
import { useAuth } from "@/hooks/useAuth";

interface OfficialProfileHeaderProps {
  profile: {
    user_id: string;
    display_name: string;
    nickname?: string;
    bio?: string;
    avatar_url?: string;
    is_verified: boolean;
    followers_count: number;
  };
}

const OfficialProfileHeader = ({ profile }: OfficialProfileHeaderProps) => {
  const { user } = useAuth();
  const { followProfile, unfollowProfile } = useFollowOfficialProfile();
  const { data: isFollowing, refetch } = useIsFollowingProfile(profile.user_id);
  const { data: followersCount } = useGetFollowersCount(profile.user_id);
  const [isLoading, setIsLoading] = useState(false);

  const handleFollowToggle = async () => {
    setIsLoading(true);
    try {
      if (isFollowing) {
        await unfollowProfile(profile.user_id);
        toast.success(`Non stai più seguendo ${profile.display_name}`);
      } else {
        await followProfile(profile.user_id);
        toast.success(`Ora segui ${profile.display_name}`);
      }
      refetch();
    } catch (error) {
      toast.error("Errore nell'operazione. Riprova.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-primary-glow/10 to-accent/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-background/60 to-transparent" />
      
      {/* Content */}
      <div className="relative p-8">
        <div className="flex flex-col md:flex-row md:items-start gap-6">
          {/* Avatar and basic info */}
          <div className="flex flex-col items-center md:items-start">
            <Avatar className="w-24 h-24 border-4 border-white/50 shadow-elegant">
              <AvatarImage 
                src={profile.avatar_url || undefined} 
                alt={profile.display_name}
              />
              <AvatarFallback className="bg-gradient-hero text-white font-bold text-2xl">
                {profile.display_name?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            
            <div className="text-center md:text-left mt-4">
              <div className="flex items-center gap-2 justify-center md:justify-start mb-2">
                <h1 className="text-3xl font-bold text-foreground">
                  {profile.display_name}
                </h1>
                {profile.is_verified && <VerifiedBadge size="lg" />}
              </div>
              
              {profile.nickname && (
                <p className="text-lg text-muted-foreground mb-2">
                  @{profile.nickname}
                </p>
              )}
              
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                Profilo ufficiale
              </Badge>
            </div>
          </div>

          {/* Bio and actions */}
          <div className="flex-1 space-y-4">
            {profile.bio && (
              <div className="bg-background/80 backdrop-blur-sm rounded-lg p-4">
                <p className="text-foreground leading-relaxed">
                  {profile.bio}
                </p>
              </div>
            )}

            {/* Stats and actions */}
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="flex items-center gap-1 text-sm text-muted-foreground bg-background/80 backdrop-blur-sm rounded-full px-3 py-1">
                <Users className="w-4 h-4" />
                <span className="font-medium">
                  {followersCount || profile.followers_count} follower
                </span>
              </div>

              <div className="flex gap-2">
                {user && user.id !== profile.user_id && (
                  <Button
                    variant={isFollowing ? "outline" : "default"}
                    onClick={handleFollowToggle}
                    disabled={isLoading}
                    className="flex items-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    {isFollowing ? "Seguito" : "Segui"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfficialProfileHeader;