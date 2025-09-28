import { useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

export interface RealtimeSyncOptions {
  tables: string[];
  onUpdate?: (table: string, payload: any) => void;
  invalidateQueries?: string[];
}

export interface RealtimeSyncReturn {
  isConnected: boolean;
  lastUpdate: Date | null;
  connectionCount: number;
}

/**
 * Sistema centralizzato per la sincronizzazione real-time
 * Gestisce tutti gli aggiornamenti in tempo reale per mantenere coerenza in tutto il sito
 */
export function useRealtimeSync({ 
  tables, 
  onUpdate, 
  invalidateQueries = [] 
}: RealtimeSyncOptions): RealtimeSyncReturn {
  const queryClient = useQueryClient();
  const channelsRef = useRef<any[]>([]);
  const lastUpdateRef = useRef<Date | null>(null);
  const connectionCountRef = useRef(0);

  const handleTableUpdate = useCallback((table: string, payload: any) => {
    lastUpdateRef.current = new Date();
    
    // Chiama callback personalizzato se fornito
    if (onUpdate) {
      onUpdate(table, payload);
    }

    // Invalida automaticamente le query correlate
    if (invalidateQueries.length > 0) {
      invalidateQueries.forEach(queryKey => {
        queryClient.invalidateQueries({ queryKey: [queryKey] });
      });
    }

    // Invalida query basate sul nome della tabella
    queryClient.invalidateQueries({ queryKey: [table] });
    
    // Per tabelle specifiche, invalida query correlate
    switch (table) {
      case 'profiles':
        queryClient.invalidateQueries({ queryKey: ['users'] });
        queryClient.invalidateQueries({ queryKey: ['tutors'] });
        queryClient.invalidateQueries({ queryKey: ['activities'] });
        queryClient.invalidateQueries({ queryKey: ['official-profiles'] });
        break;
      case 'events':
        queryClient.invalidateQueries({ queryKey: ['my-events'] });
        queryClient.invalidateQueries({ queryKey: ['participating-events'] });
        queryClient.invalidateQueries({ queryKey: ['event-details'] });
        break;
      case 'official_announcements':
        queryClient.invalidateQueries({ queryKey: ['unicircle-updates'] });
        queryClient.invalidateQueries({ queryKey: ['announcements'] });
        break;
      case 'event_participants':
        queryClient.invalidateQueries({ queryKey: ['events'] });
        queryClient.invalidateQueries({ queryKey: ['participants'] });
        break;
      case 'conversations':
      case 'messages':
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
        queryClient.invalidateQueries({ queryKey: ['messages'] });
        break;
    }

    // Emetti evento globale per componenti che ascoltano
    const event = new CustomEvent('realtimeUpdate', {
      detail: { table, payload, timestamp: lastUpdateRef.current }
    });
    window.dispatchEvent(event);
  }, [onUpdate, invalidateQueries, queryClient]);

  useEffect(() => {
    // Pulisci canali esistenti
    channelsRef.current.forEach(channel => {
      supabase.removeChannel(channel);
    });
    channelsRef.current = [];
    connectionCountRef.current = 0;

    // Crea un canale per ogni tabella
    tables.forEach(table => {
      const channel = supabase
        .channel(`realtime-${table}-sync`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: table
          },
          (payload) => {
            handleTableUpdate(table, payload);
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            connectionCountRef.current++;
          }
        });

      channelsRef.current.push(channel);
    });

    return () => {
      channelsRef.current.forEach(channel => {
        supabase.removeChannel(channel);
      });
      channelsRef.current = [];
      connectionCountRef.current = 0;
    };
  }, [tables, handleTableUpdate]);

  return {
    isConnected: connectionCountRef.current === tables.length,
    lastUpdate: lastUpdateRef.current,
    connectionCount: connectionCountRef.current
  };
}

/**
 * Hook semplificato per ascoltare aggiornamenti real-time su tabelle specifiche
 */
export function useTableSync(table: string, onUpdate?: (payload: any) => void) {
  return useRealtimeSync({
    tables: [table],
    onUpdate: onUpdate ? (_, payload) => onUpdate(payload) : undefined
  });
}

/**
 * Hook per sincronizzazione globale di tutto il sito
 */
export function useGlobalSync() {
  const criticalTables = [
    'profiles',
    'events', 
    'event_participants',
    'official_announcements',
    'conversations',
    'messages',
    'notifications',
    'user_followers',
    'friendships'
  ];

  return useRealtimeSync({
    tables: criticalTables,
    invalidateQueries: ['global-sync']
  });
}