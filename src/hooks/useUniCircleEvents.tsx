import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface UniCircleEvent {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date?: string;
  created_at: string;
  event_type: string;
  location_name?: string;
  location_address?: string;
  is_paid: boolean;
  ticket_price?: number;
  max_participants?: number;
  cover_image_url?: string;
  event_status: string;
}

const UNICIRCLE_USER_ID = '027cf820-5bff-4c0b-976f-1fc86013c379'; // ID del profilo UniCircle

export const useUniCircleEvents = () => {
  const [events, setEvents] = useState<UniCircleEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      
      // Fetch eventi ufficiali di UniCircle
      const { data, error: eventsError } = await supabase
        .from('events')
        .select('*')
        .eq('user_id', UNICIRCLE_USER_ID)
        .in('event_status', ['pending', 'confirmed'])
        .gte('start_date', new Date().toISOString())
        .order('start_date', { ascending: true })
        .limit(6);

      if (eventsError) {
        throw eventsError;
      }

      console.log('Eventi UniCircle caricati:', data);
      setEvents(data || []);
      setError(null);
    } catch (err) {
      console.error('Errore nel caricamento eventi UniCircle:', err);
      setError('Errore nel caricamento degli eventi');
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();

    // Setup realtime subscription per eventi ufficiali di UniCircle
    const eventsChannel = supabase
      .channel('unicircle-events-section')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'events',
          filter: `user_id=eq.${UNICIRCLE_USER_ID}`
        },
        (payload) => {
          console.log('Nuovo evento UniCircle inserito:', payload.new);
          fetchEvents(); // Ricarica tutti gli eventi per mantenere l'ordine
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'events',
          filter: `user_id=eq.${UNICIRCLE_USER_ID}`
        },
        (payload) => {
          console.log('Evento UniCircle aggiornato:', payload.new);
          fetchEvents(); // Ricarica per aggiornare le modifiche
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'events',
          filter: `user_id=eq.${UNICIRCLE_USER_ID}`
        },
        (payload) => {
          console.log('Evento UniCircle eliminato:', payload.old);
          fetchEvents(); // Ricarica per rimuovere l'evento eliminato
        }
      )
      .subscribe((status) => {
        console.log('Stato sottoscrizione eventi UniCircle:', status);
      });

    return () => {
      console.log('Disconnessione canale eventi UniCircle');
      supabase.removeChannel(eventsChannel);
    };
  }, []);

  return { events, loading, error, refetch: fetchEvents };
};