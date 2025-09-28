import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface HistoryEvent {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string | null;
  location_name: string;
  location_address: string;
  event_type: string;
  cover_image_url: string | null;
  max_participants: number | null;
  min_participants: number | null;
  is_paid: boolean;
  ticket_price: number | null;
  payment_method: string | null;
  payment_instructions: string | null;
  event_status: string | null;
  enable_group_chat: boolean | null;
  created_at: string;
  updated_at: string;
  confirmed_count: number;
  pending_count: number;
  waitlist_count: number;
  total_requests: number;
}

export const useOrganizerEventHistory = () => {
  const [historyEvents, setHistoryEvents] = useState<HistoryEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const isEventFinished = (event: any) => {
    const now = new Date();
    const endDate = event.end_date ? new Date(event.end_date) : null;
    const startDate = new Date(event.start_date);
    
    // Se ha end_date, è finito se end_date è passata
    if (endDate) {
      return endDate < now;
    }
    
    // Se non ha end_date, è finito se è passato il giorno successivo all'inizio
    const dayAfterStart = new Date(startDate);
    dayAfterStart.setDate(dayAfterStart.getDate() + 1);
    dayAfterStart.setHours(0, 0, 0, 0); // Inizio del giorno successivo
    
    return now >= dayAfterStart;
  };

  const getEventFinalStatus = (event: any) => {
    if (event.event_status === 'cancelled') return 'Annullato';
    return 'Concluso';
  };

  const fetchHistoryEvents = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Get all events created by the user
      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select('*')
        .eq('user_id', user.id)
        .order('start_date', { ascending: false });

      if (eventsError) throw eventsError;

      // Filter only finished events
      const finishedEvents = (eventsData || []).filter(isEventFinished);

      // For each finished event, get participant counts
      const eventsWithCounts = await Promise.all(
        finishedEvents.map(async (event) => {
          const { data: participants, error: participantsError } = await supabase
            .from('event_participants')
            .select('status')
            .eq('event_id', event.id);

          if (participantsError) throw participantsError;

          // Count participants by status
          const confirmed_count = participants?.filter(p => ['confirmed', 'going', 'confirmed_paid'].includes(p.status)).length || 0;
          const pending_count = participants?.filter(p => p.status === 'pending_confirm').length || 0;
          const waitlist_count = participants?.filter(p => p.status === 'waitlist').length || 0;
          const total_requests = participants?.length || 0;

          return {
            ...event,
            confirmed_count,
            pending_count,
            waitlist_count,
            total_requests,
            final_status: getEventFinalStatus(event)
          };
        })
      );

      setHistoryEvents(eventsWithCounts);
    } catch (error) {
      console.error('Error fetching event history:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistoryEvents();
  }, [user]);

  // Realtime: refresh on event updates/deletions for this organizer
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('organizer-history-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'events', filter: `user_id=eq.${user.id}` },
        (payload) => {
          const et = (payload as any).eventType;
          if (et === 'UPDATE' || et === 'DELETE' || et === 'INSERT') {
            fetchHistoryEvents();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const duplicateEvent = async (originalEvent: HistoryEvent) => {
    if (!user) throw new Error('User not authenticated');

    // Create a copy with new dates (set to current date + 7 days as placeholder)
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    nextWeek.setHours(18, 0, 0, 0); // Default to 6 PM

    const eventCopy = {
      title: `${originalEvent.title} (Copia)`,
      description: originalEvent.description,
      location_name: originalEvent.location_name,
      location_address: originalEvent.location_address,
      event_type: originalEvent.event_type as any,
      cover_image_url: originalEvent.cover_image_url,
      max_participants: originalEvent.max_participants,
      min_participants: originalEvent.min_participants,
      is_paid: originalEvent.is_paid,
      ticket_price: originalEvent.ticket_price,
      payment_method: originalEvent.payment_method,
      payment_instructions: originalEvent.payment_instructions,
      enable_group_chat: originalEvent.enable_group_chat,
      user_id: user.id,
      event_status: 'pending',
      // Set placeholder date - user needs to update
      start_date: nextWeek.toISOString(),
      end_date: originalEvent.end_date ? new Date(nextWeek.getTime() + 2 * 60 * 60 * 1000).toISOString() : null
    };

    const { data, error } = await supabase
      .from('events')
      .insert(eventCopy)
      .select()
      .single();

    if (error) throw error;

    return data;
  };

  const deleteEventPermanently = async (eventId: string) => {
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', eventId);

    if (error) throw error;

    // Remove from local state immediately
    setHistoryEvents(prev => prev.filter(event => event.id !== eventId));
  };

  return { 
    historyEvents, 
    loading, 
    refetch: fetchHistoryEvents, 
    duplicateEvent, 
    deleteEventPermanently 
  };
};