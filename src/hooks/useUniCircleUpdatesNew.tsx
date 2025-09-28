import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useRealtimeSync } from './useRealtimeSync';

export interface UniCircleEvent {
  id: string;
  title: string;
  description: string;
  start_date: string;
  created_at: string;
  type: 'event';
  event_type: string;
  location_name?: string;
  is_paid: boolean;
  ticket_price?: number;
}

export interface UniCircleAnnouncement {
  id: string;
  title: string;
  message: string;
  created_at: string;
  type: 'announcement';
  announcement_type: string;
  image_url?: string;
  link_url?: string;
  link_title?: string;
}

export type UniCircleUpdate = UniCircleEvent | UniCircleAnnouncement;

const UNICIRCLE_USER_ID = '027cf820-5bff-4c0b-976f-1fc86013c379'; // ID del profilo UniCircle

/**
 * Hook migliorato per aggiornamenti UniCircle con sincronizzazione real-time
 */
export const useUniCircleUpdatesNew = () => {
  const [updates, setUpdates] = useState<UniCircleUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUpdates = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch eventi ufficiali di UniCircle
      const { data: events, error: eventsError } = await supabase
        .from('events')
        .select('id, title, description, start_date, created_at, event_type, location_name, is_paid, ticket_price')
        .eq('user_id', UNICIRCLE_USER_ID)
        .eq('event_status', 'confirmed')
        .gte('start_date', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(10);

      if (eventsError) {
        console.error('❌ Events error:', eventsError);
        throw eventsError;
      }

      // Fetch comunicazioni ufficiali di UniCircle
      console.log('🔍 Fetching announcements for user:', UNICIRCLE_USER_ID);
      const { data: announcements, error: announcementsError } = await supabase
        .from('official_announcements')
        .select('id, title, message, created_at, announcement_type, image_url, link_url, link_title')
        .eq('user_id', UNICIRCLE_USER_ID)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(10);

      if (announcementsError) {
        console.error('❌ Announcements error:', announcementsError);
        throw announcementsError;
      }
      
      console.log('📢 Announcements fetched:', announcements);

      // Combina e ordina per data di creazione
      const eventUpdates: UniCircleEvent[] = (events || []).map(event => ({
        ...event,
        type: 'event' as const
      }));

      const announcementUpdates: UniCircleAnnouncement[] = (announcements || []).map(announcement => ({
        ...announcement,
        type: 'announcement' as const
      }));

      const allUpdates = [...eventUpdates, ...announcementUpdates].sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      console.log('🎯 Final updates:', allUpdates);
      setUpdates(allUpdates.slice(0, 6)); // Mostra solo i primi 6
      setError(null);
    } catch (err: any) {
      console.error('Error fetching UniCircle updates:', err);
      setError('Errore nel caricamento degli aggiornamenti');
    } finally {
      setLoading(false);
    }
  }, []);

  // Setup real-time sync per eventi e comunicazioni UniCircle
  useRealtimeSync({
    tables: ['events', 'official_announcements'],
    onUpdate: (table, payload) => {
      const updatedRecord = payload.new || payload.old;
      if (updatedRecord?.user_id === UNICIRCLE_USER_ID) {
        console.log(`📡 UniCircle ${table} update:`, payload);
        fetchUpdates();
      }
    }
  });

  useEffect(() => {
    fetchUpdates();
  }, [fetchUpdates]);

  return { updates, loading, error, refetch: fetchUpdates };
};