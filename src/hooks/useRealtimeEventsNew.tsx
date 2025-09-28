import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useRealtimeSync } from './useRealtimeSync';

type EventWithParticipants = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  location_name: string;
  location_address: string;
  location_city: string;
  location_coordinates: any;
  event_type: string;
  start_date: string;
  end_date: string;
  max_participants: number;
  min_participants: number | null;
  is_paid: boolean;
  ticket_price: number;
  payment_method: string | null;
  payment_instructions: string | null;
  cover_image_url: string;
  created_at: string;
  updated_at: string;
  event_status: string;
  approval_status?: string | null;
  cancellation_reason: string | null;
  cancelled_at: string | null;
  enable_group_chat: boolean;
  group_chat_enabled_at: string | null;
  organizer_display_name: string;
  organizer_avatar_url: string;
  participant_count: number;
};

interface UseRealtimeEventsOptions {
  filters?: {
    event_type?: string;
    location_city?: string;
    is_paid?: boolean;
  };
}

/**
 * Hook migliorato per eventi real-time con sincronizzazione completa
 */
export function useRealtimeEventsNew({ filters = {} }: UseRealtimeEventsOptions = {}) {
  const [events, setEvents] = useState<EventWithParticipants[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let query = supabase
        .from('events')
        .select(`
          *,
          profiles (
            display_name,
            avatar_url
          )
        `)
        .eq('event_status', 'confirmed')
        .gte('start_date', new Date().toISOString())
        .order('start_date', { ascending: true });

      // Applica filtri
      if (filters.event_type) {
        query = query.eq('event_type', filters.event_type as any);
      }
      if (filters.location_city) {
        query = query.eq('location_city', filters.location_city);
      }
      if (filters.is_paid !== undefined) {
        query = query.eq('is_paid', filters.is_paid);
      }

      const { data: eventsData, error: eventsError } = await query;

      if (eventsError) throw eventsError;

      // Per ogni evento, conta i partecipanti confermati
      const eventsWithParticipants = await Promise.all(
        (eventsData || []).map(async (event: any) => {
          const { count } = await supabase
            .from('event_participants')
            .select('*', { count: 'exact', head: true })
            .eq('event_id', event.id)
            .in('status', ['confirmed', 'confirmed_paid']);

          const organizerProfile = event.profiles;
          
          return {
            ...event,
            organizer_display_name: organizerProfile?.display_name || 'Organizer',
            organizer_avatar_url: organizerProfile?.avatar_url || '',
            participant_count: count || 0
          };
        })
      );

      setEvents(eventsWithParticipants);
    } catch (err: any) {
      console.error('Error fetching events:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Setup sincronizzazione real-time per eventi e partecipanti
  useRealtimeSync({
    tables: ['events', 'event_participants', 'profiles'],
    onUpdate: (table, payload) => {
      console.log(`📡 Real-time update on ${table}:`, payload);
      fetchEvents(); // Ricarica eventi quando qualcosa cambia
    }
  });

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  return { events, loading, error, refetch: fetchEvents };
}