import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface EmailEvent {
  id: string;
  email_address: string;
  subject: string;
  email_type: string;
  status: string;
  sent_at: string | null;
  delivered_at: string | null;
  opened_at: string | null;
  clicked_at: string | null;
  failure_reason: string | null;
  retry_count: number;
  max_retries: number;
  created_at: string;
}

interface EmailStatusStats {
  total: number;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  failed: number;
  pending: number;
  suppressed: number;
}

export const useEmailStatus = () => {
  const { user } = useAuth();
  const [emailEvents, setEmailEvents] = useState<EmailEvent[]>([]);
  const [stats, setStats] = useState<EmailStatusStats>({
    total: 0,
    sent: 0,
    delivered: 0,
    opened: 0,
    clicked: 0,
    failed: 0,
    pending: 0,
    suppressed: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchEmailEvents();
    }
  }, [user]);

  const fetchEmailEvents = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('email_events')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Error fetching email events:', error);
        return;
      }

      setEmailEvents(data || []);
      
      // Calculate stats
      const newStats: EmailStatusStats = {
        total: data?.length || 0,
        sent: 0,
        delivered: 0,
        opened: 0,
        clicked: 0,
        failed: 0,
        pending: 0,
        suppressed: 0,
      };

      data?.forEach(event => {
        switch (event.status) {
          case 'sent':
            newStats.sent++;
            break;
          case 'delivered':
            newStats.delivered++;
            break;
          case 'opened':
            newStats.opened++;
            break;
          case 'clicked':
            newStats.clicked++;
            break;
          case 'failed':
            newStats.failed++;
            break;
          case 'pending':
            newStats.pending++;
            break;
          case 'suppressed':
            newStats.suppressed++;
            break;
        }
      });

      setStats(newStats);
    } catch (error) {
      console.error('Error fetching email events:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'sent':
        return 'text-blue-600';
      case 'delivered':
        return 'text-green-600';
      case 'opened':
        return 'text-purple-600';
      case 'clicked':
        return 'text-indigo-600';
      case 'failed':
        return 'text-red-600';
      case 'pending':
        return 'text-yellow-600';
      case 'suppressed':
        return 'text-gray-600';
      default:
        return 'text-muted-foreground';
    }
  };

  const getStatusLabel = (status: string): string => {
    switch (status) {
      case 'sent':
        return 'Inviata';
      case 'delivered':
        return 'Consegnata';
      case 'opened':
        return 'Aperta';
      case 'clicked':
        return 'Click';
      case 'failed':
        return 'Fallita';
      case 'pending':
        return 'In attesa';
      case 'suppressed':
        return 'Soppressa';
      default:
        return status;
    }
  };

  return {
    emailEvents,
    stats,
    loading,
    refetch: fetchEmailEvents,
    getStatusColor,
    getStatusLabel
  };
};