import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { MyEvent } from '@/hooks/useMyEvents';

interface PaginatedCreatedEventsOptions {
  pageSize?: number;
}

export const usePaginatedCreatedEvents = ({ pageSize = 10 }: PaginatedCreatedEventsOptions = {}) => {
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
    if (event.approval_status === 'rejected' || event.publish_status === 'REJECTED') return 'rejected';
    if (event.approval_status === 'pending' || event.publish_status === 'PENDING_APPROVAL') return 'pending_approval';
    return 'approved';
  };

  const transformEvent = (event: any): MyEvent => ({
    ...event,
    computed_status: computeEventStatus(event)
  });

  const loadEvents = useCallback(async (page: number, append: boolean = false) => {
    if (!user) return;

    try {
      setLoading(true);
      
      const offset = page * pageSize;
      
      // Get paginated events
      const { data: eventsData, error: eventsError } = await supabase.rpc('get_paginated_created_events', {
        user_id_param: user.id,
        page_offset: offset,
        page_limit: pageSize
      });

      if (eventsError) throw eventsError;

      // Get total count
      const { data: countData, error: countError } = await supabase.rpc('count_created_events', {
        user_id_param: user.id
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
      console.error('Error loading created events:', error);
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
      .channel('created-events-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'events',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          console.log('Created events changed, refetching...');
          refetch();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_participants'
        },
        () => {
          console.log('Event participants changed, refetching created events...');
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