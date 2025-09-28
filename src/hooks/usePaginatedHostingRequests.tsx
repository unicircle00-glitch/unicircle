import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { MyEvent } from '@/hooks/useMyEvents';

interface PaginatedHostingRequestsOptions {
  pageSize?: number;
}

export const usePaginatedHostingRequests = ({ pageSize = 10 }: PaginatedHostingRequestsOptions = {}) => {
  const { user } = useAuth();
  const [events, setEvents] = useState<MyEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);

  const computeEventStatus = (event: any) => {
    const now = new Date();
    const eventStart = new Date(event.start_date);
    const eventEnd = event.end_date ? new Date(event.end_date) : new Date(event.start_date);
    
    const isArchived = eventEnd < now;
    
    if (event.event_status === 'cancelled') return 'cancelled';
    if (isArchived) return 'archived';
    if (event.hosting_request_status === 'pending') return 'pending_approval';
    if (event.hosting_request_status === 'approved') return 'approved';
    if (event.hosting_request_status === 'rejected') return 'rejected';
    return 'approved';
  };

  const transformEvent = (event: any): MyEvent => ({
    ...event,
    confirmed_count: 0,
    pending_count: 0,
    waitlist_count: 0,
    created_at: event.request_created_at || event.created_at,
    computed_status: computeEventStatus(event)
  });

  const loadEvents = useCallback(async (page: number, append: boolean = false) => {
    if (!user) return;

    try {
      setLoading(true);
      
      const offset = page * pageSize;
      
      // Get paginated events
      const { data: eventsData, error: eventsError } = await supabase.rpc('get_paginated_hosting_requests', {
        activity_id_param: user.id,
        page_offset: offset,
        page_limit: pageSize
      });

      if (eventsError) throw eventsError;

      // Get total count
      const { data: countData, error: countError } = await supabase.rpc('count_hosting_requests', {
        activity_id_param: user.id
      });

      if (countError) throw countError;

      const transformedEvents = (eventsData || []).map(transformEvent);
      
      if (append) {
        setEvents(prev => [...prev, ...transformedEvents]);
      } else {
        setEvents(transformedEvents);
      }
      
      setTotalCount(countData || 0);
      setHasMore(transformedEvents.length === pageSize && (offset + pageSize) < (countData || 0));
      
    } catch (error) {
      console.error('Error loading hosting requests:', error);
    } finally {
      setLoading(false);
    }
  }, [user, pageSize]);

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      loadEvents(nextPage, true);
    }
  }, [currentPage, loading, hasMore, loadEvents]);

  const refetch = useCallback(() => {
    setCurrentPage(0);
    loadEvents(0, false);
  }, [loadEvents]);

  useEffect(() => {
    if (user) {
      refetch();
    }
  }, [user, refetch]);

  // Real-time updates
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('hosting-requests-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_activity_requests',
          filter: `activity_id=eq.${user.id}`
        },
        () => {
          console.log('Hosting requests changed, refetching...');
          refetch();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'events'
        },
        () => {
          console.log('Events changed, refetching hosting requests...');
          refetch();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, refetch]);

  return {
    events,
    loading,
    hasMore,
    totalCount,
    loadMore,
    refetch
  };
};