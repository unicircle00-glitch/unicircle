import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface OptimizedEvent {
  id: string;
  title: string;
  event_type: string;
  start_date: string;
  location_name: string;
  location_city: string;
  lat: number;
  lng: number;
  is_paid: boolean;
  ticket_price?: number;
  max_participants?: number;
  participant_count: number;
  cover_image_url?: string;
  organizer_display_name: string;
  event_status: string;
  cluster_count: number;
}

export interface MapFilters {
  event_type?: string;
  location_city?: string;
  is_paid?: boolean;
}

interface UseOptimizedEventMapOptions {
  initialBounds?: MapBounds;
  initialZoom?: number;
  maxEvents?: number;
  debounceMs?: number;
  enableRealtime?: boolean;
  filters?: MapFilters;
}

interface MapState {
  bounds: MapBounds | null;
  zoom: number;
  center: { lat: number; lng: number } | null;
}

interface RealtimeUpdate {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  event: OptimizedEvent;
  timestamp: number;
}

export const useOptimizedEventMap = (options: UseOptimizedEventMapOptions = {}) => {
  const {
    initialBounds,
    initialZoom = 10,
    maxEvents = 1000,
    debounceMs = 300,
    enableRealtime = true,
    filters = {}
  } = options;

  // State management
  const [events, setEvents] = useState<OptimizedEvent[]>([]);
  const [previousEvents, setPreviousEvents] = useState<OptimizedEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [mapState, setMapState] = useState<MapState>({
    bounds: initialBounds || null,
    zoom: initialZoom,
    center: null
  });

  // Performance optimization refs
  const debounceRef = useRef<NodeJS.Timeout>();
  const abortControllerRef = useRef<AbortController>();
  const lastQueryHashRef = useRef<string>('');
  const realtimeChannelRef = useRef<any>();
  const realtimeUpdatesRef = useRef<RealtimeUpdate[]>([]);
  const batchProcessTimeoutRef = useRef<NodeJS.Timeout>();

  // Memoized query hash for deduplication
  const queryHash = useMemo(() => {
    if (!mapState.bounds) return '';
    
    const { bounds, zoom } = mapState;
    const filterStr = JSON.stringify(filters);
    
    return `${bounds.north}_${bounds.south}_${bounds.east}_${bounds.west}_${zoom}_${filterStr}`;
  }, [mapState, filters]);

  // Cancel previous request if still pending
  const cancelPendingRequest = useCallback(() => {
    try {
      if (abortControllerRef.current && !abortControllerRef.current.signal.aborted) {
        abortControllerRef.current.abort();
      }
    } catch (error) {
      console.log('AbortController already aborted');
    }
    abortControllerRef.current = new AbortController();
  }, []);

  // Create bounds with buffer for prefetching
  const createBufferedBounds = useCallback((bounds: MapBounds, zoom: number): MapBounds => {
    const bufferRatio = zoom < 8 ? 0.5 : zoom < 12 ? 0.3 : 0.1;
    const latBuffer = (bounds.north - bounds.south) * bufferRatio;
    const lngBuffer = (bounds.east - bounds.west) * bufferRatio;

    return {
      north: bounds.north + latBuffer,
      south: bounds.south - latBuffer,
      east: bounds.east + lngBuffer,
      west: bounds.west - lngBuffer
    };
  }, []);

  // Fetch events in bounds with intelligent caching
  const fetchEventsInBounds = useCallback(async (
    bounds: MapBounds,
    zoom: number,
    forceRefresh = false
  ) => {
    if (!bounds) return;

    // Skip if same query and not forced refresh
    const currentHash = queryHash;
    if (!forceRefresh && currentHash === lastQueryHashRef.current && events.length > 0) {
      console.log('🔄 Skipping duplicate query:', currentHash);
      return;
    }

    try {
      cancelPendingRequest();
      
      // Only show loading on initial load or when no events exist
      if (events.length === 0 || forceRefresh) {
        setLoading(true);
      }
      setError(null);

      console.log('🗺️ Fetching events for bounds:', bounds, 'zoom:', zoom);
      console.log('🔍 Applied filters:', filters);

      // Use buffered bounds for prefetching
      const bufferedBounds = createBufferedBounds(bounds, zoom);
      console.log('📊 Buffered bounds:', bufferedBounds);

      const { data, error } = await supabase.rpc('get_events_in_bounds', {
        north_lat: bufferedBounds.north,
        south_lat: bufferedBounds.south,
        east_lng: bufferedBounds.east,
        west_lng: bufferedBounds.west,
        zoom_level: zoom,
        max_events: maxEvents,
        event_type_filter: filters.event_type || null,
        city_filter: filters.location_city || null,
        is_paid_filter: filters.is_paid !== undefined ? filters.is_paid : null
      });

      console.log('🔄 Database response:', { data: data?.length || 0, error });

      if (error) throw error;

      // Get total count for this area
      const { data: countData, error: countError } = await supabase.rpc('count_events_in_bounds', {
        north_lat: bounds.north,
        south_lat: bounds.south,
        east_lng: bounds.east,
        west_lng: bounds.west,
        event_type_filter: filters.event_type || null,
        city_filter: filters.location_city || null,
        is_paid_filter: filters.is_paid !== undefined ? filters.is_paid : null
      });

      if (countError) console.warn('Error getting count:', countError);

      const optimizedEvents: OptimizedEvent[] = (data || []).map(event => ({
        id: event.id,
        title: event.title,
        event_type: event.event_type,
        start_date: event.start_date,
        location_name: event.location_name,
        location_city: event.location_city,
        lat: event.lat,
        lng: event.lng,
        is_paid: event.is_paid,
        ticket_price: event.ticket_price,
        max_participants: event.max_participants,
        participant_count: event.participant_count,
        cover_image_url: event.cover_image_url,
        organizer_display_name: event.organizer_display_name,
        event_status: event.event_status,
        cluster_count: event.cluster_count
      }));

      setEvents(optimizedEvents);
      setTotalCount(countData || 0);
      lastQueryHashRef.current = currentHash;
      setInitialLoading(false);

      console.log(`✅ Loaded ${optimizedEvents.length} events (${countData} total in area)`);

      // Show warning if too many events
      if (countData && countData > 5000) {
        toast.info('⚠️ Area con molti eventi - zooma per maggiori dettagli');
      }

    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('Error fetching events:', error);
        setError(error.message || 'Errore nel caricamento eventi');
        toast.error('Errore nel caricamento della mappa');
      }
    } finally {
      setLoading(false);
    }
  }, [queryHash, events.length, maxEvents, filters, createBufferedBounds, cancelPendingRequest]);

  // Debounced fetch function
  const debouncedFetch = useCallback((bounds: MapBounds, zoom: number) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      fetchEventsInBounds(bounds, zoom);
    }, debounceMs);
  }, [fetchEventsInBounds, debounceMs]);

  // Update map bounds and trigger fetch
  const updateMapBounds = useCallback((
    bounds: MapBounds, 
    zoom: number, 
    center?: { lat: number; lng: number }
  ) => {
    console.log('🔄 Map bounds updated:', { bounds, zoom, center });
    
    setMapState({
      bounds,
      zoom,
      center: center || null
    });

    // Use debounced fetch to avoid too many requests
    debouncedFetch(bounds, zoom);
  }, [debouncedFetch]);

  // Process batched realtime updates
  const processBatchedUpdates = useCallback(() => {
    if (realtimeUpdatesRef.current.length === 0) return;

    console.log(`🔄 Processing ${realtimeUpdatesRef.current.length} realtime updates`);

    setEvents(currentEvents => {
      let updatedEvents = [...currentEvents];

      realtimeUpdatesRef.current.forEach(update => {
        switch (update.type) {
          case 'INSERT':
            // Only add if not already present and within bounds
            if (!updatedEvents.find(e => e.id === update.event.id)) {
              updatedEvents.push(update.event);
            }
            break;
          case 'UPDATE':
            const updateIndex = updatedEvents.findIndex(e => e.id === update.event.id);
            if (updateIndex !== -1) {
              updatedEvents[updateIndex] = update.event;
            }
            break;
          case 'DELETE':
            updatedEvents = updatedEvents.filter(e => e.id !== update.event.id);
            break;
        }
      });

      return updatedEvents;
    });

    // Clear processed updates
    realtimeUpdatesRef.current = [];
  }, []);

  // Setup realtime subscription
  useEffect(() => {
    if (!enableRealtime) return;

    console.log('🔄 Setting up realtime event subscription');

    realtimeChannelRef.current = supabase
      .channel('events-map-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'events',
          filter: `publish_status=eq.PUBLIC`
        },
        (payload) => {
          console.log('🆕 New event inserted:', payload.new.title);
          
          // Add to batch updates
          realtimeUpdatesRef.current.push({
            type: 'INSERT',
            event: payload.new as OptimizedEvent,
            timestamp: Date.now()
          });

          // Process batch after delay
          if (batchProcessTimeoutRef.current) {
            clearTimeout(batchProcessTimeoutRef.current);
          }
          batchProcessTimeoutRef.current = setTimeout(processBatchedUpdates, 500);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'events',
          filter: `publish_status=eq.PUBLIC`
        },
        (payload) => {
          console.log('📝 Event updated:', payload.new.title);
          
          realtimeUpdatesRef.current.push({
            type: 'UPDATE',
            event: payload.new as OptimizedEvent,
            timestamp: Date.now()
          });

          if (batchProcessTimeoutRef.current) {
            clearTimeout(batchProcessTimeoutRef.current);
          }
          batchProcessTimeoutRef.current = setTimeout(processBatchedUpdates, 500);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'events'
        },
        (payload) => {
          console.log('🗑️ Event deleted:', payload.old.id);
          
          realtimeUpdatesRef.current.push({
            type: 'DELETE',
            event: payload.old as OptimizedEvent,
            timestamp: Date.now()
          });

          if (batchProcessTimeoutRef.current) {
            clearTimeout(batchProcessTimeoutRef.current);
          }
          batchProcessTimeoutRef.current = setTimeout(processBatchedUpdates, 500);
        }
      )
      .subscribe();

    return () => {
      console.log('🧹 Cleaning up realtime subscription');
      if (realtimeChannelRef.current) {
        supabase.removeChannel(realtimeChannelRef.current);
      }
      if (batchProcessTimeoutRef.current) {
        clearTimeout(batchProcessTimeoutRef.current);
      }
    };
  }, [enableRealtime, processBatchedUpdates]);

  // Force refresh data
  const refreshEvents = useCallback(() => {
    if (mapState.bounds) {
      console.log('🔄 Force refreshing events');
      fetchEventsInBounds(mapState.bounds, mapState.zoom, true);
    }
  }, [mapState, fetchEventsInBounds]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      try {
        if (abortControllerRef.current && !abortControllerRef.current.signal.aborted) {
          abortControllerRef.current.abort();
        }
      } catch (error) {
        console.log('AbortController already aborted');
      }
      if (batchProcessTimeoutRef.current) {
        clearTimeout(batchProcessTimeoutRef.current);
      }
    };
  }, []);

  // Initialize with bounds if provided
  useEffect(() => {
    if (initialBounds) {
      console.log('🗺️ Setting initial bounds from options:', initialBounds);
      console.log('🗺️ Current mapState:', mapState);
      updateMapBounds(initialBounds, initialZoom);
    } else {
      console.log('❌ No initial bounds provided');
    }
  }, []); // Run only once on mount

  // Fetch events when map state changes
  useEffect(() => {
    if (mapState.bounds) {
      console.log('🗺️ MapState changed, fetching events:', mapState);
      fetchEventsInBounds(mapState.bounds, mapState.zoom);
    }
  }, [mapState.bounds?.north, mapState.bounds?.south, mapState.bounds?.east, mapState.bounds?.west, mapState.zoom, fetchEventsInBounds]);

  // Debug logging for events
  useEffect(() => {
    console.log('📊 Events state updated:', {
      eventsCount: events.length,
      loading,
      error,
      mapState,
      filters
    });
  }, [events, loading, error, mapState]);

  return {
    // Data
    events,
    previousEvents,
    loading,
    initialLoading,
    error,
    totalCount,
    mapState,
    
    // Actions
    updateMapBounds,
    refreshEvents,
    
    // Utils
    isClusteringEnabled: mapState.zoom < 12,
    shouldShowZoomMessage: totalCount > 5000 && mapState.zoom < 10
  };
};