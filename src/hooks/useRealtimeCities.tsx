import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

type City = {
  id: string;
  name: string;
  region: string;
  slug: string;
  is_active: boolean;
  latitude?: number;
  longitude?: number;
  zoom_level?: number;
  created_at: string;
};

export function useRealtimeCities() {
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    
    const fetchCities = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('cities')
          .select('*')
          .eq('is_active', true)
          .order('name');
        
        if (error) throw error;
        
        if (mounted) {
          setCities(data || []);
          setError(null);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message);
          setCities([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    
    fetchCities();
    
    // Set up realtime subscription
    const channel = supabase
      .channel('realtime-cities')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cities'
        },
        async (payload) => {
          await fetchCities();
        }
      )
      .subscribe();
    
    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { cities, loading, error };
}