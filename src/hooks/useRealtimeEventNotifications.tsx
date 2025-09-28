import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

interface RealtimeEventNotificationsOptions {
  enableNewEventNotifications?: boolean;
  enableEventUpdateNotifications?: boolean;
  enableParticipantNotifications?: boolean;
}

export const useRealtimeEventNotifications = (options: RealtimeEventNotificationsOptions = {}) => {
  const { user } = useAuth();
  const {
    enableNewEventNotifications = true,
    enableEventUpdateNotifications = true,
    enableParticipantNotifications = true
  } = options;

  useEffect(() => {
    if (!user) return;

    console.log('Setting up realtime event notifications...');
    
    const channels: any[] = [];

    // Listen for new events
    if (enableNewEventNotifications) {
      const eventsChannel = supabase
        .channel('new-events-notifications')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'events'
          },
          (payload) => {
            const newEvent = payload.new as any;
            
            // Don't notify about user's own events
            if (newEvent.user_id === user.id) return;
            
            console.log('New event created by another user:', newEvent);
            
            toast.info(`🎉 Nuovo evento: ${newEvent.title}`, {
              description: `in ${newEvent.location_city || 'una città'} - Clicca per vedere tutti gli eventi`,
              action: {
                label: 'Visualizza',
                onClick: () => window.location.href = '/eventi'
              }
            });
          }
        )
        .subscribe();
      
      channels.push(eventsChannel);
    }

    // Listen for event updates (cancellations, modifications)
    if (enableEventUpdateNotifications) {
      const updatesChannel = supabase
        .channel('event-updates-notifications')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'events'
          },
          async (payload) => {
            const updatedEvent = payload.new as any;
            const oldEvent = payload.old as any;
            
            // Check if user is participating in this event
            const { data: participation } = await supabase
              .from('event_participants')
              .select('id')
              .eq('event_id', updatedEvent.id)
              .eq('user_id', user.id)
              .single();
            
            if (!participation) return;
            
            // Check for cancellation
            if (oldEvent.event_status !== 'cancelled' && updatedEvent.event_status === 'cancelled') {
              toast.error(`❌ Evento annullato: ${updatedEvent.title}`, {
                description: updatedEvent.cancellation_reason || 'L\'organizzatore ha annullato l\'evento'
              });
            }
            
            // Check for important updates
            if (oldEvent.start_date !== updatedEvent.start_date || 
                oldEvent.location_address !== updatedEvent.location_address) {
              toast.warning(`📅 Evento modificato: ${updatedEvent.title}`, {
                description: 'Data o luogo dell\'evento sono stati aggiornati'
              });
            }
          }
        )
        .subscribe();
      
      channels.push(updatesChannel);
    }

    // Listen for new participants in user's events
    if (enableParticipantNotifications) {
      const participantsChannel = supabase
        .channel('event-participants-notifications')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'event_participants'
          },
          async (payload) => {
            const participation = payload.new as any;
            
            // Check if this is for user's event
            const { data: event } = await supabase
              .from('events')
              .select('title, user_id')
              .eq('id', participation.event_id)
              .single();
            
            if (!event || event.user_id !== user.id || participation.user_id === user.id) return;
            
            // Get participant info
            const { data: participant } = await supabase
              .from('profiles')
              .select('display_name')
              .eq('user_id', participation.user_id)
              .single();
            
            toast.success(`👥 Nuovo partecipante: ${participant?.display_name || 'Utente'}`, {
              description: `si è iscritto al tuo evento "${event.title}"`
            });
          }
        )
        .subscribe();
      
      channels.push(participantsChannel);
    }

    return () => {
      console.log('Cleaning up event notifications subscriptions');
      channels.forEach(channel => supabase.removeChannel(channel));
    };
  }, [user, enableNewEventNotifications, enableEventUpdateNotifications, enableParticipantNotifications]);
};