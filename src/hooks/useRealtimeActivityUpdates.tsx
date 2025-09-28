import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ActivityProfile {
  user_id: string;
  activity_name?: string;
  full_address?: string;
  address_coordinates?: any; // Changed to any to handle Json type
  address_street?: string;
  address_number?: string;
  address_city?: string;
  [key: string]: any;
}

export const useRealtimeActivityUpdates = (activityId?: string) => {
  const [activity, setActivity] = useState<ActivityProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastAddressUpdate, setLastAddressUpdate] = useState<Date | null>(null);

  // Fetch initial activity data
  const fetchActivity = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', id)
        .eq('user_type', 'activity')
        .single();

      if (error) throw error;
      
      setActivity(data);
      return data;
    } catch (error) {
      console.error('Error fetching activity:', error);
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Setup real-time subscription
  useEffect(() => {
    if (!activityId) {
      setLoading(false);
      return;
    }

    // Fetch initial data
    fetchActivity(activityId);

    // Setup real-time subscription
    const channel = supabase
      .channel('activity-profile-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${activityId}`
        },
        (payload) => {
          console.log('🔄 Real-time activity update received:', payload);
          
          const newActivity = payload.new as ActivityProfile;
          const oldActivity = payload.old as ActivityProfile;
          
          setActivity(newActivity);

          // Check if address-related fields changed
          const addressFields = ['full_address', 'address_coordinates', 'address_street', 'address_number', 'address_city'];
          const addressChanged = addressFields.some(field => 
            JSON.stringify(newActivity[field]) !== JSON.stringify(oldActivity[field])
          );

          if (addressChanged) {
            setLastAddressUpdate(new Date());
            console.log('📍 Activity address changed in real-time');
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activityId]);

  const refetchActivity = () => {
    if (activityId) {
      setLoading(true);
      return fetchActivity(activityId);
    }
    return Promise.resolve(null);
  };

  return {
    activity,
    loading,
    lastAddressUpdate,
    refetchActivity
  };
};