import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface QueueProcessResult {
  message: string;
  processed: number;
  successful: number;
  failed: number;
}

export const useEmailQueue = () => {
  const [processing, setProcessing] = useState(false);

  const processQueue = async (): Promise<QueueProcessResult | null> => {
    setProcessing(true);
    try {
      console.log('🔄 Triggering email queue processing...');
      
      const { data, error } = await supabase.functions.invoke('process-email-queue', {
        body: {}
      });

      if (error) {
        console.error('❌ Error processing email queue:', error);
        toast({
          title: "Errore processamento coda",
          description: "Si è verificato un errore durante il processamento della coda email",
          variant: "destructive",
        });
        return null;
      }

      console.log('✅ Queue processing completed:', data);
      
      const result = data as QueueProcessResult;
      
      if (result.processed > 0) {
        toast({
          title: "Coda processata",
          description: `Processate ${result.processed} email: ${result.successful} inviate, ${result.failed} fallite`,
        });
      } else {
        toast({
          title: "Coda vuota",
          description: "Non ci sono email in coda da processare",
        });
      }

      return result;
    } catch (error) {
      console.error('❌ Exception in processQueue:', error);
      
      toast({
        title: "Errore processamento coda",
        description: "Si è verificato un errore durante il processamento della coda email",
        variant: "destructive",
      });
      
      return null;
    } finally {
      setProcessing(false);
    }
  };

  const getQueueStats = async () => {
    try {
      const { data, error } = await supabase
        .from('email_queue')
        .select('id, scheduled_for, processing, email_events!inner(status)')
        .order('scheduled_for', { ascending: true });

      if (error) {
        console.error('Error fetching queue stats:', error);
        return null;
      }

      const now = new Date();
      const stats = {
        total: data?.length || 0,
        ready: data?.filter(item => 
          new Date(item.scheduled_for) <= now && 
          !item.processing
        ).length || 0,
        processing: data?.filter(item => item.processing).length || 0,
        scheduled: data?.filter(item => 
          new Date(item.scheduled_for) > now
        ).length || 0,
      };

      return stats;
    } catch (error) {
      console.error('Error getting queue stats:', error);
      return null;
    }
  };

  return {
    processQueue,
    getQueueStats,
    processing
  };
};