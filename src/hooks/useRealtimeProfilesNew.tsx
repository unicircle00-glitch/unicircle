import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useRealtimeSync } from './useRealtimeSync';

export interface Profile {
  user_id: string;
  user_type: string;
  display_name?: string;
  avatar_url?: string;
  bio?: string;
  university?: string;
  faculty?: string;
  course?: string;
  enrollment_year?: number;
  interests?: string[];
  city?: string;
  activity_name?: string;
  activity_description?: string;
  activity_category?: string;
  address_city?: string;
  is_tutor_active?: boolean;
  subjects_taught?: string[];
  tutor_hourly_rate?: number;
  is_official?: boolean;
  is_verified?: boolean;
  followers_count?: number;
}

interface UseRealtimeProfilesOptions {
  userType?: string;
  filters?: {
    city?: string;
    category?: string;
    is_verified?: boolean;
  };
}

/**
 * Hook migliorato per profili real-time con sincronizzazione completa
 */
export function useRealtimeProfilesNew({ userType, filters = {} }: UseRealtimeProfilesOptions = {}) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfiles = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let query = supabase
        .from('profiles')
        .select('*');

      // Filtro per tipo utente
      if (userType) {
        query = query.eq('user_type', userType as any);
      }

      // Filtri aggiuntivi
      if (filters.city) {
        query = query.or(`address_city.eq.${filters.city},city.eq.${filters.city}`);
      }
      if (filters.category && userType === 'activity') {
        query = query.eq('activity_category', filters.category);
      }
      if (filters.is_verified !== undefined) {
        query = query.eq('is_verified', filters.is_verified);
      }

      // Solo profili attivi
      if (userType === 'tutor') {
        query = query.eq('is_tutor_active', true);
      }

      const { data, error: profilesError } = await query.order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      setProfiles(data || []);
    } catch (err: any) {
      console.error('Error fetching profiles:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userType, filters]);

  // Setup sincronizzazione real-time per profili
  useRealtimeSync({
    tables: ['profiles'],
    onUpdate: (table, payload) => {
      console.log(`📡 Profile update:`, payload);
      fetchProfiles(); // Ricarica profili quando qualcosa cambia
    }
  });

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  return { profiles, loading, error, refetch: fetchProfiles };
}