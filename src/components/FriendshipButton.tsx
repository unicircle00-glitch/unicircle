import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { UserPlus, UserCheck, Clock, UserMinus, ChevronDown } from 'lucide-react';
import { useFriendships, FriendshipStatus } from '@/hooks/useFriendships';
import { toast } from "@/hooks/use-toast";

interface FriendshipButtonProps {
  userId: string;
  className?: string;
}

export const FriendshipButton = ({ userId, className }: FriendshipButtonProps) => {
  const { friendships, sendFriendshipRequest, removeFriendship, getFriendshipStatus } = useFriendships();
  const [status, setStatus] = useState<FriendshipStatus>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const checkStatus = async () => {
      const friendshipStatus = await getFriendshipStatus(userId);
      setStatus(friendshipStatus);
    };
    checkStatus();
  }, [userId, getFriendshipStatus]);

  // Keep button state in sync with realtime updates
  useEffect(() => {
    const f = friendships.find((f) => f.other_user.user_id === userId);
    if (f) {
      setStatus({ status: f.status, friendship_id: f.id, is_requester: f.is_requester });
    } else {
      setStatus({});
    }
  }, [friendships, userId]);

  const handleSendRequest = async () => {
    const prevStatus = status;
    // Optimistic update to PENDING
    setStatus({ status: 'pending', is_requester: true });
    setLoading(true);
    try {
      const result = await sendFriendshipRequest(userId);
      if (result.success) {
        toast({ title: "Successo", description: result.message });
        // Attach friendship_id if returned; realtime will sync the rest
        if ('friendship_id' in result && result.friendship_id) {
          setStatus((s) => ({ ...s, friendship_id: result.friendship_id }));
        }
      } else {
        // Rollback on failure
        setStatus(prevStatus);
        toast({ title: "Errore", description: result.message, variant: "destructive" });
      }
    } catch (error) {
      setStatus(prevStatus);
      toast({ title: "Errore", description: "Errore durante l'invio della richiesta", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFriendship = async () => {
    if (!status.friendship_id) return;
    
    setLoading(true);
    try {
      const result = await removeFriendship(status.friendship_id);
      if (result.success) {
        toast({ title: "Successo", description: result.message });
        // Update status locally
        setStatus({});
      } else {
        toast({ title: "Errore", description: result.message, variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Errore", description: "Errore durante la rimozione della connessione", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // No connection exists
  if (!status.status) {
    return (
      <Button
        onClick={handleSendRequest}
        disabled={loading}
        className={className}
        size="sm"
      >
        <UserPlus className="w-4 h-4 mr-2" />
        {loading ? 'Invio...' : 'Connetti'}
      </Button>
    );
  }

  // Pending request sent by current user
  if (status.status === 'pending' && status.is_requester) {
    return (
      <Button
        disabled
        variant="outline"
        className={className}
        size="sm"
      >
        <Clock className="w-4 h-4 mr-2" />
        Richiesta inviata
      </Button>
    );
  }

  // Pending request received by current user
  if (status.status === 'pending' && !status.is_requester) {
    return (
      <Button
        disabled
        variant="outline"
        className={className}
        size="sm"
      >
        <Clock className="w-4 h-4 mr-2" />
        Richiesta ricevuta
      </Button>
    );
  }

  // Accepted friendship
  if (status.status === 'accepted') {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className={className}
            size="sm"
            disabled={loading}
          >
            <UserCheck className="w-4 h-4 mr-2" />
            Connesso
            <ChevronDown className="w-4 h-4 ml-2" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem 
            onClick={handleRemoveFriendship}
            className="text-destructive focus:text-destructive"
          >
            <UserMinus className="w-4 h-4 mr-2" />
            Rimuovi connessione
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  // Rejected - show connect button again
  if (status.status === 'rejected') {
    return (
      <Button
        onClick={handleSendRequest}
        disabled={loading}
        className={className}
        size="sm"
      >
        <UserPlus className="w-4 h-4 mr-2" />
        {loading ? 'Invio...' : 'Connetti'}
      </Button>
    );
  }

  return null;
};