import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, UserMinus, Loader2, Clock, Users } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface Participant {
  participant_id: string;
  user_id: string;
  nickname: string | null;
  display_name: string | null;
  avatar_url: string | null;
  status: string;
  payment_status: string;
  joined_at: string;
  amount_paid: number | null;
}

interface ParticipantManagementProps {
  eventId: string;
  onUpdate: () => void;
}

export const ParticipantManagement = ({ eventId, onUpdate }: ParticipantManagementProps) => {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchParticipants = async () => {
    try {
      // Use security definer function to bypass RLS on profiles and get enriched data
      const { data, error } = await supabase.rpc('get_event_participants', {
        event_id_param: eventId,
      });

      if (error) throw error;

      const formattedData: Participant[] = (data || []).map((item: any) => ({
        participant_id: item.user_id, // use user_id as stable key
        user_id: item.user_id,
        nickname: item.nickname || null,
        display_name: item.display_name || null,
        avatar_url: item.avatar_url || null,
        status: item.status,
        payment_status: 'not_required',
        joined_at: item.joined_at,
        amount_paid: null,
      })).sort((a, b) => {
        // Sort order: requested first, then approved, then rejected, then waitlist
        const statusPriority: Record<string, number> = {
          'requested': 1,
          'approved': 2,
          'rejected': 3,
          'waitlist': 4,
        };

        const priorityA = statusPriority[a.status] || 4;
        const priorityB = statusPriority[b.status] || 4;

        if (priorityA !== priorityB) {
          return priorityA - priorityB;
        }

        // If same priority, sort by joined_at
        return new Date(a.joined_at).getTime() - new Date(b.joined_at).getTime();
      });

      setParticipants(formattedData);
    } catch (error) {
      console.error('Error fetching participants:', error);
      toast({
        title: 'Errore',
        description: 'Impossibile caricare i partecipanti',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };
  const handleAction = async (userId: string, action: 'approve' | 'reject' | 'remove') => {
    setActionLoading(userId);
    try {
      // Use SECURITY DEFINER RPC to bypass RLS correctly
      const { data, error } = await (supabase as any).rpc('manage_event_participation', {
        event_id_param: eventId,
        participant_user_id_param: userId,
        action_param: action,
      });

      if (error) throw error;

      const result = (data || { success: false, message: 'Operazione non riuscita' }) as {
        success: boolean;
        message: string;
      };

      if (!result.success) {
        toast({ title: 'Errore', description: result.message, variant: 'destructive' });
        return;
      }

      // Optimistic UI update
      setParticipants((prev) => {
        if (action === 'approve') {
          return prev.map((p) =>
            p.user_id === userId ? { ...p, status: 'approved' } : p
          );
        }
        if (action === 'reject') {
          return prev.map((p) =>
            p.user_id === userId ? { ...p, status: 'rejected' } : p
          );
        }
        if (action === 'remove') {
          return prev.filter((p) => p.user_id !== userId);
        }
        return prev;
      });

      const titles: Record<string, string> = {
        approve: '✅ Partecipante approvato',
        reject: 'Richiesta rifiutata',
        remove: 'Partecipante rimosso',
      };
      toast({ title: titles[action], description: result.message });

      // Also refresh to be perfectly in sync (and update counters)
      await fetchParticipants();
      onUpdate();
    } catch (error) {
      console.error('Error managing participant:', error);
      toast({
        title: 'Errore',
        description: 'Impossibile completare l\'operazione, riprova',
        variant: 'destructive',
      });
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    fetchParticipants();
  }, [eventId]);

  // Subscribe to real-time changes on event_participants
  useEffect(() => {
    const channel = supabase
      .channel(`event_participants_${eventId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_participants',
          filter: `event_id=eq.${eventId}`,
        },
        () => {
          // Refetch participants when any change occurs
          fetchParticipants();
          onUpdate(); // Also update parent component counters
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId, onUpdate]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Gestione Partecipanti</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center p-4">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // Group participants by status for better organization
  const groupedParticipants = {
    pending: participants.filter(p => p.status === 'requested'),
    approved: participants.filter(p => p.status === 'approved'),
    rejected: participants.filter(p => p.status === 'rejected'),
    waitlist: participants.filter(p => p.status === 'waitlist')
  };

  const pendingCount = groupedParticipants.pending.length;
  const approvedCount = groupedParticipants.approved.length;
  const rejectedCount = groupedParticipants.rejected.length;
  const waitlistCount = groupedParticipants.waitlist.length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500 text-white">Approvato</Badge>;
      case 'requested':
        return <Badge className="bg-blue-500 text-white">In Attesa</Badge>;
      case 'rejected':
        return <Badge className="bg-red-500 text-white">Rifiutato</Badge>;
      case 'waitlist':
        return <Badge variant="outline" className="border-orange-500 text-orange-600">Lista Attesa</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getActionButtons = (participant: Participant) => {
    const isLoading = actionLoading === participant.user_id;
    
    switch (participant.status) {
      case 'requested':
        return (
          <>
            <Button
              size="sm"
              variant="default"
              onClick={() => handleAction(participant.user_id, 'approve')}
              disabled={isLoading}
              className="bg-green-600 hover:bg-green-700"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
              Approva
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => handleAction(participant.user_id, 'reject')}
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
              Rifiuta
            </Button>
          </>
        );
      case 'waitlist':
        return (
          <>
            <Button
              size="sm"
              variant="default"
              onClick={() => handleAction(participant.user_id, 'approve')}
              disabled={isLoading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
              Promuovi
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => handleAction(participant.user_id, 'reject')}
              disabled={isLoading}
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
              Rimuovi
            </Button>
          </>
        );
      case 'approved':
        return (
          <Button
            size="sm"
            variant="destructive"
            onClick={() => handleAction(participant.user_id, 'remove')}
            disabled={isLoading}
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserMinus className="h-4 w-4" />}
            Rimuovi
          </Button>
        );
      case 'rejected':
        return (
          <div className="text-xs text-muted-foreground">
            Rifiutato
          </div>
        );
      default:
        return null;
    }
  };

  const ParticipantRow = ({ participant }: { participant: Participant }) => {
    return (
      <div className="flex items-center justify-between p-3 border rounded-lg bg-card">
        <div className="flex items-center space-x-3">
          <Avatar>
            <AvatarImage src={participant.avatar_url || undefined} />
            <AvatarFallback>
              {(participant.display_name || participant.nickname || 'U').charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">
              {participant.display_name || participant.nickname || 'Utente'}
            </p>
            <p className="text-sm text-muted-foreground">
              Iscritto il {new Date(participant.joined_at).toLocaleDateString('it-IT')}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          {getStatusBadge(participant.status)}
          <div className="flex space-x-2">
            {getActionButtons(participant)}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Gestione Partecipanti</span>
          <div className="flex items-center space-x-4 text-sm">
            {approvedCount > 0 && (
              <Badge className="bg-green-500 text-white">
                Approvati: {approvedCount}
              </Badge>
            )}
            {pendingCount > 0 && (
              <Badge className="bg-blue-500 text-white">
                In Attesa: {pendingCount}
              </Badge>
            )}
            {rejectedCount > 0 && (
              <Badge className="bg-red-500 text-white">
                Rifiutati: {rejectedCount}
              </Badge>
            )}
            {waitlistCount > 0 && (
              <Badge variant="outline" className="border-orange-500 text-orange-600">
                Lista Attesa: {waitlistCount}
              </Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {participants.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">
            Nessun partecipante per questo evento
          </p>
        ) : (
          <div className="space-y-6">
            {/* Richieste in Attesa */}
            {pendingCount > 0 && (
              <div className="space-y-3">
                <h4 className="font-medium text-blue-700 flex items-center">
                  <Clock className="h-4 w-4 mr-2" />
                  Richieste in Attesa ({pendingCount})
                </h4>
              <div className="space-y-2">
                {groupedParticipants.pending.map((participant) => (
                  <ParticipantRow key={participant.participant_id} participant={participant} />
                ))}
              </div>
            </div>
          )}

          {/* Approved Participants */}
          {approvedCount > 0 && (
            <div className="space-y-3">
              <h4 className="font-medium text-green-700 flex items-center">
                <CheckCircle className="h-4 w-4 mr-2" />
                Partecipanti Approvati ({approvedCount})
              </h4>
              <div className="space-y-2">
                {groupedParticipants.approved.map((participant) => (
                  <ParticipantRow key={participant.participant_id} participant={participant} />
                ))}
              </div>
            </div>
          )}

          {/* Rejected Participants */}
          {rejectedCount > 0 && (
            <div className="space-y-3">
              <h4 className="font-medium text-red-700 flex items-center">
                <XCircle className="h-4 w-4 mr-2" />
                Richieste Rifiutate ({rejectedCount})
              </h4>
              <div className="space-y-2">
                {groupedParticipants.rejected.map((participant) => (
                  <ParticipantRow key={participant.participant_id} participant={participant} />
                ))}
              </div>
            </div>
          )}

            {/* Waitlist */}
            {waitlistCount > 0 && (
              <div className="space-y-3">
                <h4 className="font-medium text-orange-700 flex items-center">
                  <Users className="h-4 w-4 mr-2" />
                  Lista d'Attesa ({waitlistCount})
                </h4>
                <div className="space-y-2">
                  {groupedParticipants.waitlist.map((participant) => (
                    <ParticipantRow key={participant.participant_id} participant={participant} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Export both named and default for compatibility
export default ParticipantManagement;