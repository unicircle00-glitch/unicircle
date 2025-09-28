import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { EventStatus } from '@/components/MyEvents/EventStatusBadge';

export interface MyEvent {
  id: string;
  user_id: string;
  title: string;
  description: string;
  start_date: string;
  end_date?: string;
  location_name: string;
  location_address?: string;
  event_type: string;
  cover_image_url?: string;
  is_paid: boolean;
  ticket_price?: number;
  max_participants?: number;
  event_status: 'pending' | 'confirmed' | 'cancelled';
  publish_status: 'DRAFT' | 'PENDING_APPROVAL' | 'PUBLIC' | 'REJECTED';
  created_at: string;
  updated_at: string;
  cancelled_at?: string;
  cancellation_reason?: string;
  rejected_at?: string;
  rejected_reason?: string;
  approved_at?: string;
  approved_by?: string;
  
  // Participation info
  participation_status?: 'confirmed' | 'pending_confirm' | 'waitlist' | 'rejected';
  payment_status?: string;
  joined_at?: string;
  
  // Counts
  confirmed_count: number;
  pending_count: number;
  waitlist_count: number;
  
  // Creator info
  organizer_display_name?: string;
  organizer_avatar_url?: string;
  
  // Activity hosting info
  activity_id?: string;
  activity_name?: string;
  request_id?: string;  // Add the request ID field
  hosting_request_status?: 'pending' | 'approved' | 'rejected';
  request_message?: string;
  response_message?: string;
  
  // Computed status
  computed_status: EventStatus;
}

export const useMyEvents = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  
  // Separate states for different event categories
  const [createdEvents, setCreatedEvents] = useState<MyEvent[]>([]);
  const [participatingEvents, setParticipatingEvents] = useState<MyEvent[]>([]);
  const [tutorEvents, setTutorEvents] = useState<MyEvent[]>([]);
  const [activityEvents, setActivityEvents] = useState<MyEvent[]>([]);
  const [hostingRequests, setHostingRequests] = useState<MyEvent[]>([]);
  const [officialEvents, setOfficialEvents] = useState<MyEvent[]>([]);

  const computeEventStatus = (event: any): EventStatus => {
    const now = new Date();
    const eventStart = new Date(event.start_date);
    const eventEnd = event.end_date ? new Date(event.end_date) : new Date(event.start_date);
    
    // Check if event is archived (ended)
    const isArchived = eventEnd < now;
    
    // For events the user created
    if (event.user_id === user?.id) {
      if (event.event_status === 'cancelled') return 'cancelled';
      if (isArchived) return 'archived';
      if (event.approval_status === 'rejected' || event.publish_status === 'REJECTED') return 'rejected';
      if (event.approval_status === 'pending' || event.publish_status === 'PENDING_APPROVAL') return 'pending_approval';
      return 'approved';
    }
    
    // For events the user is participating in
    if (event.participation_status) {
      if (event.event_status === 'cancelled') return 'cancelled';
      if (isArchived) return 'archived';
      if (event.participation_status === 'confirmed' || event.participation_status === 'confirmed_paid') return 'confirmed';
      if (event.participation_status === 'pending_confirm') return 'pending_confirm';
      if (event.participation_status === 'waitlist') return 'waitlist';
      return 'rejected'; // Default for other statuses
    }
    
    // For hosting requests
    if (event.hosting_request_status !== undefined) {
      if (event.event_status === 'cancelled') return 'cancelled';
      if (isArchived) return 'archived';
      if (event.hosting_request_status === 'pending') return 'pending_approval';
      if (event.hosting_request_status === 'approved') return 'approved';
      if (event.hosting_request_status === 'rejected') return 'rejected';
    }
    
    return 'approved';
  };

  const transformEvent = (event: any): MyEvent => ({
    ...event,
    computed_status: computeEventStatus(event)
  });

  const fetchCreatedEvents = async () => {
    if (!user) return;

    try {
      // First get all events created by the user
      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (eventsError) throw eventsError;

      // Then get participant counts for each event
      const processedEvents = await Promise.all((eventsData || []).map(async (event: any) => {
        const { data: participantsData, error: participantsError } = await supabase
          .from('event_participants')
          .select('status, user_id')
          .eq('event_id', event.id);

        if (participantsError) {
          console.error('Error fetching participants for event:', event.id, participantsError);
        }

        const participants = participantsData || [];
        const confirmed_count = participants.filter((p: any) => 
          p.status === 'confirmed' || p.status === 'confirmed_paid' || p.status === 'approved'
        ).length;
        const pending_count = participants.filter((p: any) => p.status === 'pending_confirm').length;
        const waitlist_count = participants.filter((p: any) => p.status === 'waitlist').length;

        return transformEvent({
          ...event,
          confirmed_count,
          pending_count,
          waitlist_count
        });
      }));

      setCreatedEvents(processedEvents);
    } catch (error) {
      console.error('Error fetching created events:', error);
    }
  };

  const fetchParticipatingEvents = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('event_participants')
        .select(`
          *,
          events!inner(*),
          profiles!inner(display_name, avatar_url)
        `)
        .eq('user_id', user.id)
        .eq('events.user_id', 'profiles.user_id')
        .order('joined_at', { ascending: false });

      if (error) throw error;

      const processedEvents = (data || []).map((participation: any) => {
        const event = participation.events;
        const organizer = participation.profiles;
        
        return transformEvent({
          ...event,
          participation_status: participation.status,
          payment_status: participation.payment_status,
          joined_at: participation.joined_at,
          organizer_display_name: organizer?.display_name || organizer?.nickname || 'Organizzatore',
          organizer_avatar_url: organizer?.avatar_url,
          confirmed_count: 0, // Will be updated by separate query if needed
          pending_count: 0,
          waitlist_count: 0
        });
      });

      setParticipatingEvents(processedEvents);
    } catch (error) {
      console.error('Error fetching participating events:', error);
      
      // Fallback query if the join fails
      try {
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('event_participants')
          .select(`
            *,
            events(*)
          `)
          .eq('user_id', user.id)
          .order('joined_at', { ascending: false });

        if (fallbackError) throw fallbackError;

        const fallbackEvents = (fallbackData || []).map((participation: any) => {
          return transformEvent({
            ...participation.events,
            participation_status: participation.status,
            payment_status: participation.payment_status,
            joined_at: participation.joined_at,
            confirmed_count: 0,
            pending_count: 0,
            waitlist_count: 0
          });
        });

        setParticipatingEvents(fallbackEvents);
      } catch (fallbackError) {
        console.error('Error with fallback query:', fallbackError);
      }
    }
  };

  const fetchHostingRequests = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('event_activity_requests')
        .select(`
          *,
          events!inner(*),
          profiles!inner(display_name, avatar_url)
        `)
        .eq('activity_id', user.id)
        .eq('events.user_id', 'profiles.user_id')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const processedEvents = (data || []).map((request: any) => {
        const event = request.events;
        const organizer = request.profiles;
        
        return transformEvent({
          ...event,
          hosting_request_status: request.status,
          request_message: request.request_message,
          response_message: request.response_message,
          organizer_display_name: organizer?.display_name || organizer?.nickname || 'Organizzatore',
          organizer_avatar_url: organizer?.avatar_url,
          confirmed_count: 0,
          pending_count: 0,
          waitlist_count: 0
        });
      });

      setHostingRequests(processedEvents);
    } catch (error) {
      console.error('Error fetching hosting requests:', error);
      
      // Fallback query
      try {
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('event_activity_requests')
          .select(`
            *,
            events(*)
          `)
          .eq('activity_id', user.id)
          .order('created_at', { ascending: false });

        if (fallbackError) throw fallbackError;

        const fallbackEvents = (fallbackData || []).map((request: any) => {
          return transformEvent({
            ...request.events,
            hosting_request_status: request.status,
            request_message: request.request_message,
            response_message: request.response_message,
            confirmed_count: 0,
            pending_count: 0,
            waitlist_count: 0
          });
        });

        setHostingRequests(fallbackEvents);
      } catch (fallbackError) {
        console.error('Error with fallback query:', fallbackError);
      }
    }
  };

  const fetchTutorEvents = async () => {
    if (!user) return;
    // TODO: Implement when tutor event system is ready
    setTutorEvents([]);
  };

  const fetchOfficialEvents = async () => {
    if (!user) return;
    // TODO: Implement official events fetching
    setOfficialEvents([]);
  };

  const fetchAllEvents = async () => {
    if (!user) return;
    
    setLoading(true);
    
    await Promise.all([
      fetchCreatedEvents(),
      fetchParticipatingEvents(),
      fetchHostingRequests(),
      fetchTutorEvents(),
      fetchOfficialEvents()
    ]);
    
    setLoading(false);
  };

  useEffect(() => {
    fetchAllEvents();
  }, [user]);

  // Enhanced realtime subscriptions
  useEffect(() => {
    if (!user) return;

    const eventsChannel = supabase
      .channel('my-events-comprehensive')
      // Listen to changes in events table
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'events'
        },
        (payload) => {
          console.log('Event changed:', payload);
          // Refetch all data to ensure consistency
          fetchAllEvents();
        }
      )
      // Listen to changes in event_participants table
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_participants'
        },
        (payload) => {
          console.log('Participation changed:', payload);
          // Refetch all data to ensure consistency
          fetchAllEvents();
        }
      )
      // Listen to changes in event_activity_requests table
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_activity_requests'
        },
        (payload) => {
          console.log('Hosting request changed:', payload);
          fetchAllEvents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(eventsChannel);
    };
  }, [user]);

  return {
    loading,
    createdEvents,
    participatingEvents,
    tutorEvents,
    activityEvents,
    hostingRequests,
    officialEvents,
    refetch: fetchAllEvents,
    // Computed archived events from all categories
    archivedEvents: [
      ...createdEvents.filter(e => e.computed_status === 'archived'),
      ...participatingEvents.filter(e => e.computed_status === 'archived'),
      ...hostingRequests.filter(e => e.computed_status === 'archived')
    ]
  };
};