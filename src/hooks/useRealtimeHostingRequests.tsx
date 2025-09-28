import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface PendingEventRequest {
  id: string;
  event_id: string;
  requested_by: string;
  request_message?: string;
  created_at: string;
  status: string;
  event: {
    title: string;
    description: string;
    start_at: string;
    end_at?: string;
    event_type: string;
    venue_mode: string;
    max_participants?: number;
    price_type: string;
    price_amount?: number;
    location_city: string;
  };
  requester: {
    display_name: string;
    avatar_url?: string;
  } | null;
}

export const useRealtimeHostingRequests = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<PendingEventRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch richieste di approvazione pending
  const fetchPendingRequests = useCallback(async () => {
    if (!user) {
      setRequests([]);
      setLoading(false);
      return;
    }

    try {
      setError(null);
      console.log('🔄 Fetching pending hosting requests for activity:', user.id);
      
      const { data, error } = await supabase
        .from('event_activity_requests')
        .select(`
          *,
          event:events!event_activity_requests_event_id_fkey (
            title, description, start_at, end_at, event_type, 
            venue_mode, max_participants, price_type, price_amount, location_city
          ),
          requester:profiles!event_activity_requests_requested_by_fkey (
            display_name, avatar_url
          )
        `)
        .eq('activity_id', user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;

      console.log('📊 Found pending requests:', data?.length || 0);
      setRequests(data || []);
    } catch (error: any) {
      console.error('❌ Error fetching pending requests:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Set up realtime subscription
  useEffect(() => {
    if (!user) {
      setRequests([]);
      setLoading(false);
      return;
    }

    fetchPendingRequests();

    console.log('📡 Setting up realtime subscription for hosting requests...');

    const channel = supabase
      .channel(`hosting_requests_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'event_activity_requests',
          filter: `activity_id=eq.${user.id}`
        },
        (payload) => {
          console.log('🔔 REALTIME: New hosting request received', {
            id: payload.new?.id,
            event_id: payload.new?.event_id,
            requested_by: payload.new?.requested_by
          });
          // Delay per permettere alla query di completare le associazioni
          setTimeout(() => fetchPendingRequests(), 200);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'event_activity_requests',
          filter: `activity_id=eq.${user.id}`
        },
        (payload) => {
          console.log('🔔 REALTIME: Hosting request updated', {
            id: payload.new?.id,
            oldStatus: payload.old?.status,
            newStatus: payload.new?.status,
            timestamp: new Date().toISOString()
          });
          
          // Se la richiesta è stata approvata/rifiutata, rimuovila dalla lista
          if (payload.new?.status !== 'pending') {
            console.log('✅ Request no longer pending, removing from list', {
              requestId: payload.new?.id,
              newStatus: payload.new?.status
            });
            setRequests(prev => {
              const filtered = prev.filter(r => r.id !== payload.new?.id);
              console.log(`📊 Removed request ${payload.new?.id}. List size: ${prev.length} → ${filtered.length}`);
              return filtered;
            });
          } else {
            console.log('🔄 Request still pending, refreshing list');
            setTimeout(() => fetchPendingRequests(), 100);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'event_activity_requests',
          filter: `activity_id=eq.${user.id}`
        },
        (payload) => {
          console.log('🔔 REALTIME: Hosting request deleted', payload.old?.id);
          setRequests(prev => prev.filter(r => r.id !== payload.old?.id));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'events'
        },
        (payload) => {
          // Aggiornare quando lo stato di pubblicazione di un evento cambia
          const eventId = payload.new?.id;
          const oldStatus = payload.old?.publish_status;
          const newStatus = payload.new?.publish_status;
          
          if (oldStatus !== newStatus && eventId) {
            console.log('🔔 REALTIME: Event status changed', {
              eventId,
              from: oldStatus,
              to: newStatus
            });
            
            // Se l'evento è stato pubblicato o approvato, la richiesta dovrebbe sparire
            if (newStatus === 'PUBLIC' || newStatus === 'APPROVED') {
              console.log('✅ Event published/approved, removing related requests');
              setRequests(prev => {
                const filteredRequests = prev.filter(r => r.event_id !== eventId);
                console.log(`Removed ${prev.length - filteredRequests.length} requests for event ${eventId}`);
                return filteredRequests;
              });
            } else if (newStatus === 'REJECTED' || newStatus === 'CANCELLED') {
              console.log('❌ Event rejected/cancelled, removing related requests');
              setRequests(prev => prev.filter(r => r.event_id !== eventId));
            } else {
              setTimeout(() => fetchPendingRequests(), 100);
            }
          }
        }
      )
      .subscribe((status) => {
        console.log('📡 Hosting requests realtime subscription status:', status);
        if (status === 'SUBSCRIBED') {
          console.log('✅ Successfully subscribed to hosting requests updates');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('❌ Error in hosting requests realtime subscription');
          setError('Errore nella connessione in tempo reale');
        }
      });

    return () => {
      console.log('🔌 Disconnecting hosting requests realtime subscription');
      supabase.removeChannel(channel);
    };
  }, [user, fetchPendingRequests]);

  // Funzione per aggiornare manualmente
  const refetch = useCallback(() => {
    fetchPendingRequests();
  }, [fetchPendingRequests]);

  return {
    requests,
    loading,
    error,
    refetch
  };
};