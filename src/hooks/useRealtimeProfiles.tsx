import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

type Profile = {
  user_id: string;
  display_name: string;
  avatar_url: string;
  bio: string;
  user_type: string;
  activity_name: string;
  activity_description: string;
  activity_category: string;
  address_city: string;
  is_verified: boolean;
  followers_count: number;
};

interface UseRealtimeProfilesOptions {
  userType?: string;
  filters?: {
    city?: string;
    category?: string;
    verified?: boolean;
  };
}

export function useRealtimeProfiles({ userType, filters = {} }: UseRealtimeProfilesOptions = {}) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    
    const fetchProfiles = async () => {
      try {
        setLoading(true);
        let query = supabase
          .from('profiles')
          .select(`
            user_id,
            display_name,
            avatar_url,
            bio,
            user_type,
            activity_name,
            activity_description,
            activity_category,
            address_city,
            is_verified,
            followers_count
          `)
          .order('display_name');
        
        // Filter by user type if specified
        if (userType) {
          query = query.eq('user_type', userType as any);
        }
        
        const { data, error } = await query;
        
        if (error) throw error;
        
        let filteredData = data || [];
        
        // Apply additional filters
        if (filters.city) {
          filteredData = filteredData.filter(profile => 
            profile.address_city?.toLowerCase().includes(filters.city!.toLowerCase())
          );
        }
        if (filters.category) {
          filteredData = filteredData.filter(profile => 
            profile.activity_category?.toLowerCase().includes(filters.category!.toLowerCase())
          );
        }
        if (filters.verified !== undefined) {
          filteredData = filteredData.filter(profile => profile.is_verified === filters.verified);
        }
        
        if (mounted) {
          setProfiles(filteredData);
          setError(null);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message);
          setProfiles([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    
    fetchProfiles();
    
    // Set up realtime subscription
    const channel = supabase
      .channel('realtime-profiles')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles'
        },
        async () => {
          await fetchProfiles();
        }
      )
      .subscribe();
    
    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [userType, JSON.stringify(filters)]);

  return { profiles, loading, error };
}