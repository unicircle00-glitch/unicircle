import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface UserEvent {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string | null;
  location_name: string;
  event_type: string;
  cover_image_url: string | null;
  participant_count: number;
  is_creator: boolean;
}

export const useUserEvents = () => {
  const [events, setEvents] = useState<UserEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUserEvents = async (userId: string) => {
    try {
      setLoading(true);
      
      // Get events created by user
      const { data: createdEvents, error: createdError } = await supabase
        .from('events')
        .select('*')
        .eq('user_id', userId);

      if (createdError) throw createdError;

      // Get events user is participating in
      const { data: participatingData, error: participatingError } = await supabase
        .from('event_participants')
        .select(`
          event_id,
          status
        `)
        .eq('user_id', userId)
        .eq('status', 'confirmed');

      if (participatingError) throw participatingError;

      // Get the actual event details for participating events
      let participatingEvents = [];
      if (participatingData && participatingData.length > 0) {
        const eventIds = participatingData.map(p => p.event_id);
        const { data: eventDetails, error: eventDetailsError } = await supabase
          .from('events')
          .select('*')
          .in('id', eventIds);
        
        if (eventDetailsError) throw eventDetailsError;
        participatingEvents = eventDetails || [];
      }

      // Combine and format events
      const allEvents: UserEvent[] = [];

      // Add created events
      if (createdEvents) {
        for (const event of createdEvents) {
          // Get participant count
          const { count } = await supabase
            .from('event_participants')
            .select('*', { count: 'exact' })
            .eq('event_id', event.id)
            .eq('status', 'confirmed');

          allEvents.push({
            id: event.id,
            title: event.title,
            description: event.description,
            start_date: event.start_date,
            end_date: event.end_date,
            location_name: event.location_name,
            event_type: event.event_type,
            cover_image_url: event.cover_image_url,
            participant_count: count || 0,
            is_creator: true
          });
        }
      }

      // Add participating events
      if (participatingEvents) {
        for (const event of participatingEvents) {
          if (event && !allEvents.find(e => e.id === event.id)) {
            // Get participant count
            const { count } = await supabase
              .from('event_participants')
              .select('*', { count: 'exact' })
              .eq('event_id', event.id)
              .eq('status', 'confirmed');

            allEvents.push({
              id: event.id,
              title: event.title,
              description: event.description,
              start_date: event.start_date,
              end_date: event.end_date,
              location_name: event.location_name,
              event_type: event.event_type,
              cover_image_url: event.cover_image_url,
              participant_count: count || 0,
              is_creator: event.user_id === userId
            });
          }
        }
      }

      // Sort by date (upcoming first)
      allEvents.sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());
      
      setEvents(allEvents);
    } catch (error) {
      console.error('Error fetching user events:', error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  return {
    events,
    loading,
    fetchUserEvents
  };
};