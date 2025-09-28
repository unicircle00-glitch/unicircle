import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ActivityAddressUpdate {
  activityId: string;
  oldAddress?: string;
  newAddress: string;
  newCoordinates: { lat: number; lng: number };
  newFullAddress: string;
}

export const useActivityAddressSync = () => {
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);

  // Function to update all events when activity address changes
  const syncEventsWithActivityAddress = async (update: ActivityAddressUpdate) => {
    setIsUpdating(true);
    
    try {
      console.log('🔄 Syncing events with activity address update:', update);

      // Get all events linked to this activity
      const { data: events, error: eventsError } = await supabase
        .from('events')
        .select('id, title, user_id')
        .eq('activity_id', update.activityId)
        .gte('start_date', new Date().toISOString()); // Only future events

      if (eventsError) throw eventsError;

      if (!events || events.length === 0) {
        console.log('✅ No events to update for activity:', update.activityId);
        return;
      }

      console.log(`📍 Updating ${events.length} event(s) with new address`);

      // Update all related events with new address
      const { error: updateError } = await supabase
        .from('events')
        .update({
          activity_address: update.newFullAddress,
          activity_lat: update.newCoordinates.lat,
          activity_lng: update.newCoordinates.lng,
          location_address: update.newFullAddress,
          lat: update.newCoordinates.lat,
          lng: update.newCoordinates.lng,
          updated_at: new Date().toISOString()
        })
        .eq('activity_id', update.activityId)
        .gte('start_date', new Date().toISOString());

      if (updateError) throw updateError;

      // Send notifications to event participants about address change
      await sendAddressChangeNotifications(events, update);

      toast({
        title: "Indirizzo aggiornato",
        description: `Aggiornati ${events.length} eventi collegati con il nuovo indirizzo`,
      });

      console.log('✅ Successfully synced events with activity address');
      
    } catch (error) {
      console.error('❌ Error syncing events with activity address:', error);
      toast({
        title: "Errore sincronizzazione",
        description: "Impossibile aggiornare tutti gli eventi collegati",
        variant: "destructive"
      });
    } finally {
      setIsUpdating(false);
    }
  };

  // Send notifications to participants about address change
  const sendAddressChangeNotifications = async (
    events: Array<{ id: string; title: string; user_id: string }>,
    update: ActivityAddressUpdate
  ) => {
    try {
      for (const event of events) {
        // Get all participants for this event
        const { data: participants, error: participantsError } = await supabase
          .from('event_participants')
          .select('user_id')
          .eq('event_id', event.id)
          .eq('status', 'confirmed');

        if (participantsError) {
          console.error('Error fetching participants:', participantsError);
          continue;
        }

        if (!participants || participants.length === 0) continue;

        // Create notifications for each participant
        const notifications = participants.map(participant => ({
          user_id: participant.user_id,
          title: "Cambio indirizzo evento",
          message: `L'indirizzo dell'evento "${event.title}" è stato aggiornato: ${update.newAddress}`,
          type: "event_location_change",
          data: {
            event_id: event.id,
            old_address: update.oldAddress,
            new_address: update.newAddress,
            coordinates: update.newCoordinates
          }
        }));

        // Insert notifications
        const { error: notificationError } = await supabase
          .from('notifications')
          .insert(notifications);

        if (notificationError) {
          console.error('Error creating notifications:', notificationError);
        }
      }
    } catch (error) {
      console.error('Error sending address change notifications:', error);
    }
  };

  return {
    syncEventsWithActivityAddress,
    isUpdating
  };
};