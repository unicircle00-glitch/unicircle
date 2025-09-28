import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface AllEventsOptions {
  filters?: {
    event_type?: string;
    location_city?: string;
    is_paid?: boolean;
    date_from?: string;
    date_to?: string;
    min_participants?: number;
    max_participants?: number;
  };
}

export function useAllEvents({ filters = {} }: AllEventsOptions = {}) {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    
    const fetchAllEvents = async () => {
      try {
        console.log('🗺️ Fetching ALL events for map view...');
        setLoading(true);
        
        // Use a high limit to get all events for the map
        const { data, error: rpcError } = await supabase.rpc('get_paginated_public_events', {
          page_offset: 0,
          page_limit: 10000, // Large number to get all events
          event_type_filter: filters.event_type || null,
          location_city_filter: filters.location_city || null,
          is_paid_filter: filters.is_paid !== undefined ? filters.is_paid : null,
          date_from_filter: filters.date_from ? new Date(filters.date_from).toISOString() : null,
          date_to_filter: filters.date_to ? new Date(filters.date_to).toISOString() : null,
          min_participants_filter: filters.min_participants || null,
          max_participants_filter: filters.max_participants || null,
        });

        if (rpcError) throw rpcError;

        const allEvents = data || [];
        console.log(`🗺️ Loaded ${allEvents.length} events for map`);

        if (mounted) {
          setEvents(allEvents);
          setError(null);
        }
      } catch (err: any) {
        console.error('❌ Error loading all events:', err);
        if (mounted) {
          setError(err.message);
          setEvents([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    
    fetchAllEvents();
    
    // Set up real-time subscriptions for map events
    const eventsChannel = supabase
      .channel('all-events-map-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'events'
        },
        async (payload: any) => {
          console.log('🔔 MAP REALTIME: Event change detected:', payload.eventType);
          
          // Refresh all events for map when changes occur
          if (payload.eventType === 'INSERT' && payload.new?.publish_status === 'PUBLIC') {
            console.log('🆕 MAP: New public event, refreshing map...');
            await fetchAllEvents();
          } else if (payload.eventType === 'UPDATE') {
            console.log('🔄 MAP: Event updated, refreshing map...');
            await fetchAllEvents();
          } else if (payload.eventType === 'DELETE') {
            console.log('🗑️ MAP: Event deleted, refreshing map...');
            await fetchAllEvents();
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(eventsChannel);
    };
  }, [JSON.stringify(filters)]);

  return { events, loading, error };
}