import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface RealtimeParticipantUpdatesOptions {
  eventId?: string;
  onParticipantJoined?: (participantName: string) => void;
  onParticipantLeft?: (participantName: string) => void;
  onParticipantCountChanged?: (newCount: number) => void;
}

export const useRealtimeParticipantUpdates = (options: RealtimeParticipantUpdatesOptions = {}) => {
  const { eventId, onParticipantJoined, onParticipantLeft, onParticipantCountChanged } = options;

  useEffect(() => {
    if (!eventId) return;

    console.log('Setting up realtime participant updates for event:', eventId);
    
    const channel = supabase
      .channel(`event-participants-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'event_participants',
          filter: `event_id=eq.${eventId}`
        },
        async (payload) => {
          const participation = payload.new as any;
          console.log('New participant joined:', participation);
          
          // Get participant info
          const { data: participant } = await supabase
            .from('profiles')
            .select('display_name')
            .eq('user_id', participation.user_id)
            .single();
          
          const participantName = participant?.display_name || 'Un utente';
          
          onParticipantJoined?.(participantName);
          
          // Get updated participant count
          const { count } = await supabase
            .from('event_participants')
            .select('*', { count: 'exact', head: true })
            .eq('event_id', eventId);
          
          if (count !== null) {
            onParticipantCountChanged?.(count);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'event_participants',
          filter: `event_id=eq.${eventId}`
        },
        async (payload) => {
          const participation = payload.old as any;
          console.log('Participant left:', participation);
          
          // Get participant info
          const { data: participant } = await supabase
            .from('profiles')
            .select('display_name')
            .eq('user_id', participation.user_id)
            .single();
          
          const participantName = participant?.display_name || 'Un utente';
          
          onParticipantLeft?.(participantName);
          
          // Get updated participant count
          const { count } = await supabase
            .from('event_participants')
            .select('*', { count: 'exact', head: true })
            .eq('event_id', eventId);
          
          if (count !== null) {
            onParticipantCountChanged?.(count);
          }
        }
      )
      .subscribe();

    return () => {
      console.log('Cleaning up participant updates subscription');
      supabase.removeChannel(channel);
    };
  }, [eventId, onParticipantJoined, onParticipantLeft, onParticipantCountChanged]);
};