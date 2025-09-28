import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface EventAddressSync {
  eventId: string;
  activityId?: string;
  isParticipant?: boolean;
}

export const useRealtimeEventAddressSync = ({ eventId, activityId, isParticipant }: EventAddressSync) => {
  const [lastAddressSync, setLastAddressSync] = useState<Date | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!eventId) return;

    // Subscribe to activity profile changes if we have an activity linked
    const activityChannel = activityId ? supabase
      .channel(`activity-address-sync-${activityId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${activityId}`
        },
        (payload) => {
          const newProfile = payload.new;
          const oldProfile = payload.old;

          // Check if address-related fields changed
          const addressChanged = 
            newProfile.full_address !== oldProfile.full_address ||
            JSON.stringify(newProfile.address_coordinates) !== JSON.stringify(oldProfile.address_coordinates);

          if (addressChanged) {
            console.log('🔄 Activity address changed, event should be updated');
            setLastAddressSync(new Date());
            
            // Show notification to participants
            if (isParticipant) {
              toast({
                title: "Indirizzo evento aggiornato",
                description: `Nuovo indirizzo: ${newProfile.full_address}`,
              });
            }
          }
        }
      )
      .subscribe() : null;

    // Subscribe to direct event changes
    const eventChannel = supabase
      .channel(`event-address-sync-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'events',
          filter: `id=eq.${eventId}`
        },
        (payload) => {
          const newEvent = payload.new;
          const oldEvent = payload.old;

          // Check if location fields changed
          const locationChanged = 
            newEvent.location_address !== oldEvent.location_address ||
            newEvent.activity_address !== oldEvent.activity_address ||
            newEvent.lat !== oldEvent.lat ||
            newEvent.lng !== oldEvent.lng ||
            newEvent.activity_lat !== oldEvent.activity_lat ||
            newEvent.activity_lng !== oldEvent.activity_lng;

          if (locationChanged) {
            console.log('🔄 Event location updated in real-time');
            setLastAddressSync(new Date());
          }
        }
      )
      .subscribe();

    return () => {
      if (activityChannel) supabase.removeChannel(activityChannel);
      supabase.removeChannel(eventChannel);
    };
  }, [eventId, activityId, isParticipant, toast]);

  return {
    lastAddressSync
  };
};