import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Users, UserPlus, UserMinus } from "lucide-react";
import VerifiedBadge from "./VerifiedBadge";
import { useFollowOfficialProfile, useIsFollowingProfile } from "@/hooks/useOfficialProfile";
import { useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import type { OfficialProfile } from "@/hooks/useOfficialProfile";

interface OfficialProfileCardProps {
  profile: OfficialProfile;
}

const OfficialProfileCard = ({ profile }: OfficialProfileCardProps) => {
  const { followProfile, unfollowProfile } = useFollowOfficialProfile();
  const { data: isFollowing, refetch } = useIsFollowingProfile(profile.user_id);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleFollowToggle = async () => {
    setIsLoading(true);
    try {
      if (isFollowing) {
        await unfollowProfile(profile.user_id);
        toast.success("Non stai più seguendo " + profile.display_name);
      } else {
        await followProfile(profile.user_id);
        toast.success("Ora segui " + profile.display_name);
      }
      refetch();
    } catch (error) {
      toast.error("Errore nell'operazione. Riprova.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfileClick = () => {
    // Ensure we navigate to the public profile page
    console.log('Navigating to profile:', profile.user_id);
    navigate(`/profilo-utente/${profile.user_id}`);
  };

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-all duration-200 cursor-pointer group" onClick={handleProfileClick}>
      <CardContent className="p-6">
        <div className="flex items-start space-x-4">
          <Avatar className="w-16 h-16 border-2 border-primary/20 group-hover:border-primary/40 transition-colors">
            <AvatarImage 
              src={profile.avatar_url || undefined} 
              alt={profile.display_name}
            />
            <AvatarFallback className="bg-gradient-hero text-white font-semibold text-lg">
              {profile.display_name?.charAt(0) || 'U'}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="font-bold text-lg text-foreground truncate group-hover:text-primary transition-colors">
                {profile.display_name}
              </h3>
              {profile.is_verified && <VerifiedBadge size="md" />}
            </div>
            
            {profile.nickname && (
              <p className="text-muted-foreground text-sm mb-2">
                @{profile.nickname}
              </p>
            )}
            
            {profile.bio && (
              <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                {profile.bio}
              </p>
            )}
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                <span>{profile.followers_count} follower</span>
              </div>
              
              <Button
                variant={isFollowing ? "outline" : "default"}
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFollowToggle();
                }}
                disabled={isLoading}
                className="flex items-center gap-2"
              >
                {isFollowing ? (
                  <>
                    <UserMinus className="w-4 h-4" />
                    Seguito
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Segui
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default OfficialProfileCard;