import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface RealtimeEventChange {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new?: any;
  old?: any;
}

interface UseEventRealtimeOptions {
  onEventChange?: (change: RealtimeEventChange) => void;
  onEventDeleted?: (eventId: string, eventTitle: string) => void;
  onEventCancelled?: (eventId: string, eventTitle: string, reason?: string) => void;
  onEventCreated?: (eventId: string, eventTitle: string) => void;
}

export const useEventRealtime = (options: UseEventRealtimeOptions = {}) => {
  useEffect(() => {
    console.log('Setting up realtime subscription for events...');
    
    const channel = supabase
      .channel('events-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'events'
        },
        (payload) => {
          console.log('Event change received:', payload);
          
          const change: RealtimeEventChange = {
            eventType: payload.eventType as any,
            new: payload.new,
            old: payload.old
          };

          // Call the general callback
          options.onEventChange?.(change);

          // Handle specific event types
          if (payload.eventType === 'INSERT' && payload.new) {
            console.log('Event created:', payload.new.id, payload.new.title);
            options.onEventCreated?.(payload.new.id, payload.new.title);
          }

          if (payload.eventType === 'DELETE' && payload.old) {
            console.log('Event deleted:', payload.old.id, payload.old.title);
            options.onEventDeleted?.(payload.old.id, payload.old.title);
            
            // Show toast notification
            toast({
              title: "Evento eliminato",
              description: `L'evento "${payload.old.title}" è stato eliminato dall'organizzatore.`,
              variant: "destructive"
            });
          }

          if (payload.eventType === 'UPDATE' && payload.old && payload.new) {
            // Check if event was cancelled
            if (payload.old.event_status !== 'cancelled' && payload.new.event_status === 'cancelled') {
              console.log('Event cancelled:', payload.new.id, payload.new.title);
              options.onEventCancelled?.(payload.new.id, payload.new.title, payload.new.cancellation_reason);
              
              // Show toast notification
              toast({
                title: "Evento annullato",
                description: `L'evento "${payload.new.title}" è stato annullato dall'organizzatore.`,
                variant: "destructive"
              });
            }
          }
        }
      )
      .subscribe((status) => {
        console.log('Events realtime subscription status:', status);
      });

    return () => {
      console.log('Cleaning up events realtime subscription');
      supabase.removeChannel(channel);
    };
  }, []);
};