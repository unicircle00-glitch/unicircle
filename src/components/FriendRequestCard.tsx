import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { UserCheck, UserX, User } from 'lucide-react';
import { Friendship } from '@/hooks/useFriendships';

interface FriendRequestCardProps {
  friendship: Friendship;
  onAccept: (friendshipId: string, userName: string) => Promise<void>;
  onReject: (friendshipId: string, userName: string) => Promise<void>;
  onViewProfile: (userId: string) => void;
}

export const FriendRequestCard = ({ friendship, onAccept, onReject, onViewProfile }: FriendRequestCardProps) => {
  const [isProcessing, setIsProcessing] = useState(false);

  const getInitials = (user: any) => {
    if (user.full_name) {
      return user.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase();
    }
    if (user.display_name) {
      return user.display_name.substring(0, 2).toUpperCase();
    }
    return 'U';
  };

  const getDisplayName = (user: any) => {
    return user.display_name || user.nickname || 'Utente';
  };

  const getSubtitle = (user: any) => {
    if (user.full_name && user.nickname) {
      return `${user.full_name} • @${user.nickname}`;
    }
    if (user.full_name) {
      return user.full_name;
    }
    if (user.nickname) {
      return `@${user.nickname}`;
    }
    return null;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('it-IT', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const handleAccept = async () => {
    setIsProcessing(true);
    try {
      await onAccept(friendship.id, getDisplayName(friendship.other_user));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    setIsProcessing(true);
    try {
      await onReject(friendship.id, getDisplayName(friendship.other_user));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Avatar className="w-12 h-12">
              <AvatarImage src={friendship.other_user.avatar_url || undefined} />
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {getInitials(friendship.other_user)}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">
                {getDisplayName(friendship.other_user)}
              </h3>
              {getSubtitle(friendship.other_user) && (
                <p className="text-sm text-muted-foreground">
                  {getSubtitle(friendship.other_user)}
                </p>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                Richiesta inviata il {formatDate(friendship.created_at)}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Button
              size="sm"
              onClick={handleAccept}
              disabled={isProcessing}
            >
              <UserCheck className="w-4 h-4 mr-2" />
              Accetta
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleReject}
              disabled={isProcessing}
            >
              <UserX className="w-4 h-4 mr-2" />
              Rifiuta
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onViewProfile(friendship.other_user.user_id)}
            >
              <User className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};