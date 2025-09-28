import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { PublishStatus } from './useEventStateMachine';

// Tipo aggiornato per gli eventi con state machine
type EventWithStateMachine = {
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
  is_paid: boolean;
  ticket_price: number;
  cover_image_url: string;
  created_at: string;
  updated_at: string;
  event_status: string;
  approval_status?: string | null;
  organizer_display_name: string;
  organizer_avatar_url: string;
  participant_count: number;
  enable_group_chat: boolean;
  
  // Nuovi campi state machine
  venue_mode: 'activity' | 'manual' | 'online';
  publish_status: PublishStatus;
  price_type: 'free' | 'paid';
  price_amount?: number;
  start_at: string;
  end_at?: string;
  activity_name?: string;
  meeting_link?: string;
};

interface UseRealtimeEventsOptions {
  filters?: {
    event_type?: string;
    location_city?: string;
    is_paid?: boolean;
    venue_mode?: 'activity' | 'manual' | 'online';
  };
  includeStatuses?: PublishStatus[];
}

export function useRealtimeEventsStateMachine({ 
  filters = {}, 
  includeStatuses = ['PUBLIC'] 
}: UseRealtimeEventsOptions = {}) {
  const [events, setEvents] = useState<EventWithStateMachine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    
    const fetchEvents = async () => {
      try {
        console.log('🔄 Fetching events with state machine from get_secure_public_events...');
        setLoading(true);
        
        const { data, error } = await supabase.rpc('get_secure_public_events');
        
        if (error) {
          console.error('❌ Error fetching events:', error);
          throw error;
        }
        
        console.log('📊 Raw events fetched:', data?.length || 0);
        
        let filteredData = data || [];
        
        // Filtrare per stati inclusi
        filteredData = filteredData.filter(event => 
          includeStatuses.includes(event.publish_status as PublishStatus)
        );
        
        console.log('🔍 Events by publish status:', {
          total: data?.length || 0,
          public: filteredData.filter(e => e.publish_status === 'PUBLIC').length,
          pending: data?.filter(e => e.publish_status === 'PENDING_APPROVAL').length || 0,
          approved: data?.filter(e => e.publish_status === 'APPROVED').length || 0,
          rejected: data?.filter(e => e.publish_status === 'REJECTED').length || 0,
          cancelled: data?.filter(e => e.publish_status === 'CANCELLED').length || 0,
          archived: data?.filter(e => e.publish_status === 'ARCHIVED').length || 0,
        });
        
        // Applicare filtri aggiuntivi
        if (filters.event_type) {
          filteredData = filteredData.filter(event => event.event_type === filters.event_type);
          console.log('🔍 After event_type filter:', filteredData.length);
        }
        if (filters.location_city) {
          filteredData = filteredData.filter(event => 
            event.location_city?.toLowerCase().includes(filters.location_city!.toLowerCase())
          );
          console.log('🔍 After location_city filter:', filteredData.length);
        }
        if (filters.is_paid !== undefined) {
          filteredData = filteredData.filter(event => event.is_paid === filters.is_paid);
          console.log('🔍 After is_paid filter:', filteredData.length);
        }
        if (filters.venue_mode) {
          filteredData = filteredData.filter(event => event.venue_mode === filters.venue_mode);
          console.log('🔍 After venue_mode filter:', filteredData.length);
        }
        
        console.log('📍 Events with coordinates:', filteredData.filter(e => e.location_coordinates).length);
        console.log('✨ Final filtered events for display:', filteredData.length);
        
        if (mounted) {
          setEvents(filteredData as EventWithStateMachine[]);
          setError(null);
        }
      } catch (err: any) {
        console.error('❌ Unexpected error fetching events:', err);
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
    
    fetchEvents();
    
    // Set up realtime subscription per eventi con state machine
    const eventsChannel = supabase
      .channel('realtime-events-state-machine')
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
            console.log(`📋 Event: "${payload.new.title}"`);
          }
          
          if (payload.new?.publish_status) {
            console.log(`📊 Status: ${payload.old?.publish_status || 'NEW'} → ${payload.new.publish_status}`);
          }
          
          // Log transizioni di stato importanti
          if (payload.eventType === 'UPDATE') {
            const oldStatus = payload.old?.publish_status;
            const newStatus = payload.new?.publish_status;
            
            if (oldStatus !== newStatus) {
              if (newStatus === 'PUBLIC') {
                console.log('✅ REALTIME: Event published and now public:', payload.new?.title || 'Unknown event');
              } else if (newStatus === 'APPROVED') {
                console.log('👍 REALTIME: Event approved:', payload.new?.title || 'Unknown event');
              } else if (newStatus === 'REJECTED') {
                console.log('👎 REALTIME: Event rejected:', payload.new?.title || 'Unknown event');
              } else if (newStatus === 'CANCELLED') {
                console.log('🚫 REALTIME: Event cancelled:', payload.new?.title || 'Unknown event');
              }
            }
          }
          
          if (payload.eventType === 'INSERT' && payload.new?.publish_status === 'PUBLIC') {
            console.log('🆕 REALTIME: New public event created:', payload.new?.title || 'Unknown event');
          }
          
          // Refresh eventi quando ci sono cambiamenti
          await fetchEvents();
        }
      )
      .subscribe();
      
    // Set up realtime subscription per partecipanti (affects participant count)
    const participantsChannel = supabase
      .channel('realtime-event-participants')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_participants'
        },
        async () => {
          console.log('🔔 REALTIME: Event participants changed');
          await fetchEvents();
        }
      )
      .subscribe();
    
    return () => {
      mounted = false;
      supabase.removeChannel(eventsChannel);
      supabase.removeChannel(participantsChannel);
    };
  }, [JSON.stringify(filters), JSON.stringify(includeStatuses)]);

  return { events, loading, error };
}