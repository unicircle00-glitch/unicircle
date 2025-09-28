import { Button } from '@/components/ui/button';
import { Heart, UserPlus, UserMinus, Users } from 'lucide-react';
import { useActivityFollow } from '@/hooks/useActivityFollow';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

interface FollowButtonProps {
  activityUserId: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  showFollowersCount?: boolean;
  className?: string;
}

const FollowButton = ({ 
  activityUserId, 
  variant = 'default', 
  size = 'default',
  showFollowersCount = false,
  className 
}: FollowButtonProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { isFollowing, followersCount, loading, actionLoading, toggleFollow } = useActivityFollow(activityUserId);

  const handleClick = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    const success = await toggleFollow();
    if (success) {
      if (isFollowing) {
        toast.success('Non segui più questa attività');
      } else {
        toast.success('Ora segui questa attività!');
      }
    } else {
      toast.error('Errore durante l\'operazione');
    }
  };

  if (loading) {
    return (
      <Button
        variant={variant}
        size={size}
        disabled
        className={className}
      >
        Caricamento...
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant={isFollowing ? 'outline' : variant}
        size={size}
        onClick={handleClick}
        disabled={actionLoading}
        className={`${className} ${isFollowing ? 'border-red-200 text-red-600 hover:bg-red-50' : ''}`}
      >
        {actionLoading ? (
          'Elaborazione...'
        ) : isFollowing ? (
          <>
            <UserMinus className="w-4 h-4 mr-2" />
            Non seguire più
          </>
        ) : (
          <>
            <UserPlus className="w-4 h-4 mr-2" />
            Segui
          </>
        )}
      </Button>
      
      {showFollowersCount && (
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Users className="w-4 h-4" />
          <span>{followersCount} follower{followersCount !== 1 ? 's' : ''}</span>
        </div>
      )}
    </div>
  );
};

export default FollowButton;