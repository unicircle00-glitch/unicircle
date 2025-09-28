import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from '@/hooks/use-toast';

export interface EventHostingRequest {
  id: string;
  event_id: string;
  activity_id: string;
  requested_by: string;
  status: 'pending' | 'approved' | 'rejected';
  request_message: string | null;
  response_message: string | null;
  responded_by: string | null;
  responded_at: string | null;
  created_at: string;
  // Event details
  event?: {
    id: string;
    title: string;
    description: string;
    start_date: string;
    end_date: string | null;
    location_name: string;
    location_address: string;
    event_type: string;
    max_participants: number | null;
    is_paid: boolean;
    ticket_price: number | null;
    cover_image_url: string | null;
  };
  // Requester details
  requester?: {
    user_id: string;
    display_name: string | null;
    avatar_url: string | null;
  };
}

export const useEventHostingRequests = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<EventHostingRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch hosting requests for current activity
  const fetchHostingRequests = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('event_activity_requests')
        .select(`
          *,
          event:events!event_activity_requests_event_id_fkey (
            id, title, description, start_date, end_date,
            location_name, location_address, event_type,
            max_participants, is_paid, ticket_price, cover_image_url
          ),
          requester:profiles!event_activity_requests_requested_by_fkey (
            user_id, display_name, avatar_url
          )
        `)
        .eq('activity_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setRequests((data || []).map(item => ({
        ...item,
        status: item.status as 'pending' | 'approved' | 'rejected'
      })));
    } catch (error) {
      console.error('Error fetching hosting requests:', error);
    } finally {
      setLoading(false);
    }
  };

  // Create hosting request
  const createHostingRequest = async (
    eventId: string,
    activityId: string,
    message?: string
  ): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('event_activity_requests')
        .insert({
          event_id: eventId,
          activity_id: activityId,
          requested_by: user.id,
          request_message: message || null,
          status: 'pending'
        });

      if (error) throw error;

      // The event is already created with pending_approval status in CreateEvent.tsx
      // No need to update it again here

      // Create notification for activity
      const { error: notificationError } = await supabase
        .from('notifications')
        .insert({
          user_id: activityId,
          type: 'hosting_request',
          title: 'Nuova richiesta di hosting',
          message: 'Hai ricevuto una richiesta per ospitare un evento nella tua sede',
          data: {
            event_id: eventId,
            request_id: eventId,
            requester_id: user.id
          }
        });

      if (notificationError) {
        console.error('Error creating notification:', notificationError);
        // Don't fail the whole operation for notification errors
      }

      return true;
    } catch (error) {
      console.error('Error creating hosting request:', error);
      toast({
        title: "❌ Errore",
        description: "Impossibile inviare la richiesta di hosting",
        variant: "destructive"
      });
      return false;
    }
  };

  // Respond to hosting request
  const respondToRequest = async (
    requestId: string,
    eventId: string,
    status: 'approved' | 'rejected',
    responseMessage?: string
  ): Promise<boolean> => {
    if (!user) return false;

    try {
      // Update request status
      const { error: requestError } = await supabase
        .from('event_activity_requests')
        .update({
          status,
          response_message: responseMessage || null,
          responded_by: user.id,
          responded_at: new Date().toISOString()
        })
        .eq('id', requestId);

      if (requestError) throw requestError;

      // Update event status with enhanced logging
      console.log(`🔄 APPROVAL: Updating event ${eventId} status to '${status}'`);
      const eventStatus = status === 'approved' ? 'approved' : 'rejected';
      const { error: eventError } = await supabase
        .from('events')
        .update({
          approval_status: eventStatus,
          approved_by: status === 'approved' ? user.id : null,
          approved_at: status === 'approved' ? new Date().toISOString() : null,
          rejected_at: status === 'rejected' ? new Date().toISOString() : null,
          rejection_reason: status === 'rejected' ? responseMessage : null,
          // When approved, make the event public so it appears in the main events list
          publish_status: status === 'approved' ? 'PUBLIC' : 'DRAFT',
          event_status: status === 'approved' ? 'confirmed' : 'cancelled'
        })
        .eq('id', eventId);

      if (eventError) throw eventError;
      
      console.log(`✅ APPROVAL: Event ${eventId} status updated to '${status}' successfully`);

      // Verify the update by fetching the event
      const { data: updatedEvent } = await supabase
        .from('events')
        .select('approval_status, publish_status, event_status, title')
        .eq('id', eventId)
        .single();
      
      if (updatedEvent) {
        console.log(`🔍 VERIFICATION: Event "${updatedEvent.title}" has:`, {
          approval_status: updatedEvent.approval_status,
          publish_status: updatedEvent.publish_status,
          event_status: updatedEvent.event_status
        });
      }

      // Get event details for notification
      const { data: eventData } = await supabase
        .from('events')
        .select('title, user_id')
        .eq('id', eventId)
        .single();

      if (eventData) {
        // Create notification for event organizer
        const { error: notificationError } = await supabase
          .from('notifications')
          .insert({
            user_id: eventData.user_id,
            type: status === 'approved' ? 'hosting_approved' : 'hosting_rejected',
            title: status === 'approved' ? 'Richiesta di hosting approvata!' : 'Richiesta di hosting rifiutata',
            message: status === 'approved'
              ? `La tua richiesta per "${eventData.title}" è stata approvata. L'evento è ora pubblicato!`
              : `La tua richiesta per "${eventData.title}" è stata rifiutata.`,
            data: {
              event_id: eventId,
              request_id: requestId,
              response_message: responseMessage
            }
          });

        if (notificationError) {
          console.error('Error creating notification:', notificationError);
        }
      }

      console.log(`📧 APPROVAL: Notification created successfully for event organizer`);
      toast({
        title: status === 'approved' ? "✅ Evento Approvato e Pubblicato!" : "❌ Richiesta Rifiutata",
        description: status === 'approved'
          ? `L'evento "${eventData?.title}" è stato approvato e pubblicato! Ora è visibile a tutti gli utenti.` 
          : `La richiesta per "${eventData?.title}" è stata rifiutata.`,
        variant: status === 'approved' ? "default" : "destructive",
        duration: 6000,
      });

      // Refresh requests
      await fetchHostingRequests();

      return true;
    } catch (error) {
      console.error('Error responding to request:', error);
      toast({
        title: "❌ Errore",
        description: "Impossibile rispondere alla richiesta",
        variant: "destructive"
      });
      return false;
    }
  };

  // Set up real-time subscription
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('hosting_requests')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'event_activity_requests',
          filter: `activity_id=eq.${user.id}`
        },
        () => {
          fetchHostingRequests();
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
        () => {
          fetchHostingRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchHostingRequests();
    }
  }, [user]);

  return {
    requests,
    loading,
    createHostingRequest,
    respondToRequest,
    refetch: fetchHostingRequests
  };
};