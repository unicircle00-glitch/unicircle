import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface OrganizerEvent {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string | null;
  location_name: string;
  location_address: string;
  event_type: string;
  cover_image_url: string | null;
  max_participants: number | null;
  min_participants: number | null;
  is_paid: boolean;
  ticket_price: number | null;
  payment_method: string | null;
  payment_instructions: string | null;
  event_status: string | null;
  enable_group_chat: boolean | null;
  created_at: string;
  updated_at: string;
  confirmed_count: number;
  pending_count: number;
  waitlist_count: number;
  total_requests: number;
}

export const useOrganizerEvents = () => {
  const [events, setEvents] = useState<OrganizerEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const isEventActive = (event: any) => {
    const now = new Date();
    const endDate = event.end_date ? new Date(event.end_date) : null;
    const startDate = new Date(event.start_date);
    
    // Se ha end_date, è attivo se end_date non è ancora passata
    if (endDate) {
      return endDate >= now;
    }
    
    // Se non ha end_date, è attivo se non è ancora passato il giorno successivo all'inizio
    const dayAfterStart = new Date(startDate);
    dayAfterStart.setDate(dayAfterStart.getDate() + 1);
    dayAfterStart.setHours(0, 0, 0, 0); // Inizio del giorno successivo
    
    return now < dayAfterStart;
  };

  const fetchEvents = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Get events created by the user
      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select('*')
        .eq('user_id', user.id)
        .order('start_date', { ascending: true });

      if (eventsError) throw eventsError;

      // Filter only active events (not finished)
      const activeEvents = (eventsData || []).filter(isEventActive);

      // For each active event, get participant counts
      const eventsWithCounts = await Promise.all(
        activeEvents.map(async (event) => {
          const { data: participants, error: participantsError } = await supabase
            .from('event_participants')
            .select('status')
            .eq('event_id', event.id);

          if (participantsError) throw participantsError;

          // Count participants by status - confirmed includes both 'confirmed' and 'going'
          const confirmed_count = participants?.filter(p => ['confirmed', 'going', 'confirmed_paid'].includes(p.status)).length || 0;
          const pending_count = participants?.filter(p => p.status === 'pending_confirm').length || 0;
          const waitlist_count = participants?.filter(p => p.status === 'waitlist').length || 0;
          const total_requests = participants?.length || 0;

          return {
            ...event,
            confirmed_count,
            pending_count,
            waitlist_count,
            total_requests
          };
        })
      );

      setEvents(eventsWithCounts);
    } catch (error) {
      console.error('Error fetching organizer events:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [user]);

  // Realtime: refresh on event updates/deletions for this organizer
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('organizer-events-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'events', filter: `user_id=eq.${user.id}` },
        (payload) => {
          console.log('🔔 REALTIME: Event change detected for organizer');
          const et = (payload as any).eventType;
          if (et === 'UPDATE' || et === 'DELETE' || et === 'INSERT') {
            fetchEvents();
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'event_participants', filter: `user_id=eq.${user.id}` },
        () => {
          console.log('🔔 REALTIME: Event participants change detected');
          fetchEvents();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'event_activity_requests', filter: `requested_by=eq.${user.id}` },
        (payload) => {
          console.log('🔔 REALTIME: Hosting request response detected');
          // Refresh events when hosting requests are responded to
          fetchEvents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return { events, loading, refetch: fetchEvents };
};