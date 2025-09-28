import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export const useRealtimeActivityProfile = (profileUserId?: string) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Fetch initial profile data
  const fetchProfile = async (userId?: string) => {
    if (!userId) return;
    
    try {
      setLoading(true);
      console.log('🔍 Fetching activity profile for:', userId);
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error) throw error;
      
      console.log('📄 Activity profile loaded:', data);
      console.log('🕒 Opening hours from DB:', data?.opening_hours);
      
      setProfile(data);
    } catch (error) {
      console.error('❌ Error fetching profile:', error);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  // Set up realtime subscription
  useEffect(() => {
    const targetUserId = profileUserId || user?.id;
    if (!targetUserId) {
      setProfile(null);
      setLoading(false);
      return;
    }

    // Fetch initial data
    fetchProfile(targetUserId);

    // Set up realtime listener
    const channel = supabase
      .channel(`activity_profile_updates_${targetUserId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${targetUserId}`
        },
        (payload) => {
          console.log('🔄 Activity profile updated in real-time:', payload);
          console.log('🕒 New opening hours:', payload.new?.opening_hours);
          setProfile(payload.new);
        }
      )
      .subscribe((status) => {
        console.log('📡 Realtime subscription status:', status);
      });

    return () => {
      console.log('🔌 Removing activity profile subscription');
      supabase.removeChannel(channel);
    };
  }, [profileUserId, user?.id]);

  const refetch = () => {
    const targetUserId = profileUserId || user?.id;
    if (targetUserId) {
      fetchProfile(targetUserId);
    }
  };

  return {
    profile,
    loading,
    refetch
  };
};