import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface PaginatedEvent {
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
  min_participants: number;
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
  venue_mode: 'activity' | 'manual' | 'online';
  publish_status: string;
  price_type: string;
  price_amount?: number;
  start_at: string;
  end_at?: string;
  activity_name?: string;
  meeting_link?: string;
  organizer_display_name: string;
  organizer_avatar_url: string;
  participant_count: number;
  total_count: number;
}

interface PaginationFilters {
  event_type?: string;
  location_city?: string;
  is_paid?: boolean;
  date_from?: string;
  date_to?: string;
  min_participants?: number;
  max_participants?: number;
}

interface UsePaginatedEventsOptions {
  pageSize?: number;
  filters?: PaginationFilters;
  autoLoad?: boolean;
}

export function usePaginatedEvents({
  pageSize = 20,
  filters = {},
  autoLoad = true
}: UsePaginatedEventsOptions = {}) {
  const [events, setEvents] = useState<PaginatedEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  
  // Keep track of seen event IDs for real-time updates
  const seenEventIds = useRef(new Set<string>());
  const lastFilters = useRef<string>('');

  // Reset pagination when filters change
  useEffect(() => {
    const filtersString = JSON.stringify(filters);
    if (filtersString !== lastFilters.current) {
      console.log('🔄 Filters changed, resetting pagination');
      setEvents([]);
      setCurrentPage(0);
      setHasMore(true);
      setTotalCount(0);
      seenEventIds.current.clear();
      lastFilters.current = filtersString;
      
      if (autoLoad) {
        loadPage(0, true);
      }
    }
  }, [filters, autoLoad]);

  const loadPage = useCallback(async (page: number, isReset: boolean = false) => {
    if (!hasMore && !isReset && page > 0) {
      console.log('📄 No more pages to load');
      return;
    }

    try {
      console.log(`📄 Loading page ${page} with filters:`, filters);
      setLoading(true);
      setError(null);

      const offset = page * pageSize;
      
      const { data, error: rpcError } = await supabase.rpc('get_paginated_public_events', {
        page_offset: offset,
        page_limit: pageSize,
        event_type_filter: filters.event_type || null,
        location_city_filter: filters.location_city || null,
        is_paid_filter: filters.is_paid !== undefined ? filters.is_paid : null,
        date_from_filter: filters.date_from ? new Date(filters.date_from).toISOString() : null,
        date_to_filter: filters.date_to ? new Date(filters.date_to).toISOString() : null,
        min_participants_filter: filters.min_participants || null,
        max_participants_filter: filters.max_participants || null,
      });

      if (rpcError) throw rpcError;

      const newEvents = data || [];
      const newTotalCount = newEvents.length > 0 ? Number(newEvents[0].total_count) : 0;
      
      console.log(`📊 Loaded ${newEvents.length} events, total: ${newTotalCount}`);

      if (isReset) {
        setEvents(newEvents);
        seenEventIds.current = new Set(newEvents.map(e => e.id));
      } else {
        setEvents(prev => [...prev, ...newEvents]);
        newEvents.forEach(event => seenEventIds.current.add(event.id));
      }
      
      setTotalCount(newTotalCount);
      setCurrentPage(page);
      
      // Check if there are more pages
      const totalPages = Math.ceil(newTotalCount / pageSize);
      setHasMore(page + 1 < totalPages);
      
      console.log(`📈 Pagination state - page: ${page + 1}/${totalPages}, hasMore: ${page + 1 < totalPages}`);

    } catch (err: any) {
      console.error('❌ Error loading events page:', err);
      setError(err.message);
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  }, [pageSize, filters, hasMore]);

  // Load next page
  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      loadPage(currentPage + 1);
    }
  }, [currentPage, loading, hasMore, loadPage]);

  // Refresh current data (for real-time updates)
  const refresh = useCallback(async () => {
    console.log('🔄 Refreshing events...');
    await loadPage(0, true);
  }, [loadPage]);

  // Load initial page
  useEffect(() => {
    if (autoLoad && events.length === 0) {
      loadPage(0, true);
    }
  }, [autoLoad, loadPage]);

  // Set up real-time subscriptions
  useEffect(() => {
    console.log('🔔 Setting up real-time subscriptions for paginated events');
    
    // Subscribe to events table changes
    const eventsChannel = supabase
      .channel('paginated-events-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'events'
        },
        async (payload: any) => {
          console.log('🔔 REALTIME: Event change detected:', payload.eventType);
          
          if (payload.new?.title) {
            console.log(`📋 Event: \"${payload.new.title}\"`);
          }

          // Handle different types of changes
          if (payload.eventType === 'INSERT') {
            // If new event matches our filters and is public, refresh to show it
            if (payload.new?.publish_status === 'PUBLIC' && !seenEventIds.current.has(payload.new.id)) {
              console.log('🆕 New public event created, refreshing...');
              await refresh();
            }
          } else if (payload.eventType === 'UPDATE') {
            const eventId = payload.new?.id;
            const oldStatus = payload.old?.publish_status;
            const newStatus = payload.new?.publish_status;
            
            // If event became public or was updated and we have it, refresh
            if (eventId && (
              (oldStatus !== 'PUBLIC' && newStatus === 'PUBLIC') ||
              (seenEventIds.current.has(eventId))
            )) {
              console.log('🔄 Event updated or became public, refreshing...');
              await refresh();
            }
          } else if (payload.eventType === 'DELETE') {
            const eventId = payload.old?.id;
            if (eventId && seenEventIds.current.has(eventId)) {
              console.log('🗑️ Event deleted, refreshing...');
              await refresh();
            }
          }
        }
      )
      .subscribe();

    // Subscribe to event participants changes (affects participant count)
    const participantsChannel = supabase
      .channel('paginated-event-participants')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_participants'
        },
        async (payload: any) => {
          const eventId = payload.new?.event_id || payload.old?.event_id;
          if (eventId && seenEventIds.current.has(eventId)) {
            console.log('👥 Event participants changed, refreshing...');
            // Debounced refresh to avoid too many updates
            setTimeout(refresh, 1000);
          }
        }
      )
      .subscribe();

    return () => {
      console.log('🔇 Cleaning up real-time subscriptions');
      supabase.removeChannel(eventsChannel);
      supabase.removeChannel(participantsChannel);
    };
  }, [refresh]);

  return {
    events,
    loading,
    initialLoading,
    error,
    hasMore,
    totalCount,
    currentPage: currentPage + 1, // 1-indexed for UI
    totalPages: Math.ceil(totalCount / pageSize),
    loadMore,
    refresh,
  };
}
