import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface ParticipatingEvent {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string | null;
  location_name: string;
  location_address: string;
  event_type: string;
  event_status?: string;
  cover_image_url: string | null;
  is_paid: boolean;
  ticket_price: number | null;
  enable_group_chat: boolean;
  organizer_id: string;
  organizer_name: string;
  organizer_avatar: string | null;
  participation_status: string;
  joined_at: string;
}

export const useParticipatingEvents = () => {
  const [events, setEvents] = useState<ParticipatingEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const fetchEvents = async () => {
    if (!user) {
      setEvents([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // First, get user's event participations
      const { data: participations, error: participationError } = await supabase
        .from('event_participants')
        .select('event_id, status, joined_at')
        .eq('user_id', user.id)
        .in('status', ['confirmed', 'confirmed_paid', 'pending_confirm', 'waitlist'])
        .order('joined_at', { ascending: false });

      if (participationError) {
        console.error('Error fetching participations:', participationError);
        throw participationError;
      }

      if (!participations || participations.length === 0) {
        setEvents([]);
        setLoading(false);
        return;
      }

      // Get event details for participated events
      const eventIds = participations.map(p => p.event_id);
      const { data: eventDetails, error: eventsError } = await supabase
        .from('events')
        .select(`
          id,
          title,
          description,
          start_date,
          end_date,
          location_name,
          location_address,
          event_type,
          event_status,
          cover_image_url,
          is_paid,
          ticket_price,
          enable_group_chat,
          user_id
        `)
        .in('id', eventIds);

      if (eventsError) {
        console.error('Error fetching event details:', eventsError);
        throw eventsError;
      }

      // Get organizer profiles
      const organizerIds = eventDetails?.map(event => event.user_id).filter(Boolean) || [];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, display_name, avatar_url')
        .in('user_id', organizerIds);

      const profilesMap = new Map(profiles?.map(p => [p.user_id, p]) || []);
      const participationsMap = new Map(participations.map(p => [p.event_id, p]));

      const formattedEvents: ParticipatingEvent[] = (eventDetails || []).map((event) => {
        const participation = participationsMap.get(event.id);
        return {
          id: event.id,
          title: event.title,
          description: event.description,
          start_date: event.start_date,
          end_date: event.end_date,
          location_name: event.location_name,
          location_address: event.location_address,
          event_type: event.event_type,
          event_status: event.event_status,
          cover_image_url: event.cover_image_url,
          is_paid: event.is_paid,
          ticket_price: event.ticket_price,
          enable_group_chat: event.enable_group_chat,
          organizer_id: event.user_id,
          organizer_name: profilesMap.get(event.user_id)?.display_name || 'Organizzatore',
          organizer_avatar: profilesMap.get(event.user_id)?.avatar_url,
          participation_status: participation?.status || 'unknown',
          joined_at: participation?.joined_at || new Date().toISOString()
        };
      });

      setEvents(formattedEvents);
    } catch (error) {
      console.error('Error fetching participating events:', error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  // Real-time updates
  useEffect(() => {
    if (!user) return;

    fetchEvents();

    // Listen for changes in event_participants table for this user
    const participantsChannel = supabase
      .channel('user-event-participants')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_participants',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          console.log('Participation change:', payload);
          
          // Handle different types of changes
          if (payload.eventType === 'DELETE') {
            // User was removed from event or cancelled participation
            setEvents(prev => prev.filter(event => event.id !== payload.old?.event_id));
          } else if (payload.eventType === 'UPDATE') {
            // Status changed (e.g., waitlist -> confirmed, pending -> confirmed)
            const newStatus = payload.new?.status;
            const eventId = payload.new?.event_id;
            
            if (newStatus && eventId) {
              if (['confirmed', 'confirmed_paid', 'pending_confirm', 'waitlist'].includes(newStatus)) {
                // Update status in current list
                setEvents(prev => prev.map(event => 
                  event.id === eventId 
                    ? { ...event, participation_status: newStatus }
                    : event
                ));
              } else {
                // Status changed to rejected/cancelled - remove from list
                setEvents(prev => prev.filter(event => event.id !== eventId));
              }
            }
          } else if (payload.eventType === 'INSERT') {
            // New participation added - refresh to get full event details
            setTimeout(fetchEvents, 500); // Small delay to ensure data is fully committed
          }
        }
      )
      .subscribe();

    // Listen for changes in events table (event details might change)
    const eventsChannel = supabase
      .channel('participating-events-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'events',
        },
        (payload) => {
          const eventId = payload.new?.id;
          if (eventId && events.some(event => event.id === eventId)) {
            console.log('Event details updated:', payload);
            // Refresh events to get updated details
            fetchEvents();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'events',
        },
        (payload) => {
          const eventId = payload.old?.id;
          if (eventId) {
            console.log('Event deleted from events table:', eventId);
            // Remove from participating events list
            setEvents(prev => prev.filter(event => event.id !== eventId));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(participantsChannel);
      supabase.removeChannel(eventsChannel);
    };
  }, [user]);

  const cancelParticipation = async (eventId: string) => {
    if (!user) return { success: false, message: 'Non autenticato' };

    try {
      const { data, error } = await supabase.rpc('toggle_event_participation', {
        event_id_param: eventId
      });

      if (error) throw error;

      // The real-time listener will handle removing the event from the list
      // No need to call fetchEvents here as it will be handled by the DELETE event
      
      // Type guard to ensure data is an object with the expected structure
      if (data && typeof data === 'object' && 'success' in data && 'message' in data) {
        return data as { success: boolean; message: string };
      }
      
      return { success: true, message: 'Operazione completata' };
    } catch (error) {
      console.error('Error canceling participation:', error);
      return { success: false, message: 'Errore durante la cancellazione' };
    }
  };

  return {
    events,
    loading,
    refetch: fetchEvents,
    cancelParticipation
  };
};