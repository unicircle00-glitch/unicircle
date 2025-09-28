import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface EventApprovalNotification {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new?: {
    id: string;
    user_id: string;
    type: string;
    title: string;
    message: string;
    data?: any;
    is_read: boolean;
    created_at: string;
  };
  old?: any;
}

export function useEventApprovalNotifications() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    console.log('🔔 Setting up all event notifications...');

    const channel = supabase
      .channel('all-event-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        },
        (payload: EventApprovalNotification) => {
          const notification = payload.new;
          if (!notification) return;

          // Show toast for event hosting approval/rejection
          if (notification.type === 'event_hosting_approved') {
            toast({
              title: `🎉 ${notification.title}`,
              description: notification.message,
              duration: 8000, // Show for 8 seconds
            });
          } else if (notification.type === 'event_hosting_rejected') {
            toast({
              title: `❌ ${notification.title}`,
              description: notification.message,
              duration: 8000,
              variant: "destructive",
            });
          } else if (notification.type === 'hosting_approved') {
            toast({
              title: `🎉 ${notification.title}`,
              description: notification.message,
              duration: 8000,
            });
          } else if (notification.type === 'hosting_rejected') {
            toast({
              title: `❌ ${notification.title}`,
              description: notification.message,
              duration: 8000,
              variant: "destructive",
            });
          }
          // Notifiche per eventi a pagamento
          else if (notification.type === 'paid_event_registration_request') {
            toast({
              title: `📝 ${notification.title}`,
              description: notification.message,
              duration: 10000,
            });
          } else if (notification.type === 'paid_event_registration_approved') {
            toast({
              title: `✅ ${notification.title}`,
              description: notification.message,
              duration: 10000,
            });
          } else if (notification.type === 'paid_event_registration_rejected') {
            toast({
              title: `❌ ${notification.title}`,
              description: notification.message,
              duration: 10000,
              variant: "destructive",
            });
          } else if (notification.type === 'promoted_from_waitlist') {
            toast({
              title: `🎉 ${notification.title}`,
              description: notification.message,
              duration: 10000,
            });
          } else if (notification.type === 'payment_successful') {
            toast({
              title: `💰 ${notification.title}`,
              description: notification.message,
              duration: 10000,
            });
          } else if (notification.type === 'payment_failed') {
            toast({
              title: `💳 ${notification.title}`,
              description: notification.message,
              duration: 10000,
              variant: "destructive",
            });
          }
        }
      )
      .subscribe();

    return () => {
      console.log('🔔 Cleaning up all event notifications');
      supabase.removeChannel(channel);
    };
  }, [user]);
}