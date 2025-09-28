import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

// Activity type definition
export interface Activity {
  user_id: string;
  display_name: string | null;
  activity_name: string | null;
  activity_description: string | null;
  activity_category: string | null;
  address_city: string | null;
  avatar_url: string | null;
  bio: string | null;
  followers_count: number;
  is_verified: boolean;
  user_type: string;
}

// Enhanced filter options interface
export interface ActivityFilters {
  searchQuery?: string;
  category?: string;
  city?: string;
  showEventsOnly?: boolean;
}

export interface UseRealtimeActivitiesOptions {
  filters?: ActivityFilters;
}

const normalizeString = (str: string): string => {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .replace(/['\u2019]/g, '') // Handle apostrophes
    .trim();
};

export function useRealtimeActivities({ filters = {} }: UseRealtimeActivitiesOptions = {}) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivities = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('profiles')
        .select(`
          user_id,
          display_name,
          activity_name,
          activity_description,
          activity_category,
          address_city,
          avatar_url,
          bio,
          followers_count,
          is_verified,
          user_type
        `)
        .eq('user_type', 'activity');

      if (error) {
        console.error('Error fetching activities:', error);
        throw error;
      }

      console.log('Fetched activities:', data?.length || 0);
      setActivities(data || []);
    } catch (err: any) {
      console.error('Error in fetchActivities:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Client-side filtering with all criteria
  const filteredActivities = useMemo(() => {
    let filtered = [...activities];

    // Search query filter (name, activity name, bio, description)
    if (filters.searchQuery && filters.searchQuery.trim().length > 0) {
      const query = normalizeString(filters.searchQuery);
      filtered = filtered.filter(activity => {
        const matchesDisplayName = normalizeString(activity.display_name || '').includes(query);
        const matchesActivityName = normalizeString(activity.activity_name || '').includes(query);
        const matchesBio = normalizeString(activity.bio || '').includes(query);
        const matchesDescription = normalizeString(activity.activity_description || '').includes(query);
        return matchesDisplayName || matchesActivityName || matchesBio || matchesDescription;
      });
    }

    // Category filter
    if (filters.category && filters.category !== 'all') {
      filtered = filtered.filter(activity => 
        activity.activity_category && 
        normalizeString(activity.activity_category) === normalizeString(filters.category!)
      );
    }

    // City filter
    if (filters.city && filters.city !== 'all') {
      filtered = filtered.filter(activity => 
        activity.address_city && 
        normalizeString(activity.address_city).includes(normalizeString(filters.city!))
      );
    }

    // Events filter (placeholder for now)
    if (filters.showEventsOnly) {
      // TODO: Implement events filter when events data is available
      // For now, we'll just return all activities
    }

    console.log('Filtered activities:', filtered.length, 'from', activities.length, 'total');
    return filtered;
  }, [activities, filters]);

  // Set up realtime subscription
  useEffect(() => {
    fetchActivities();

    const channel = supabase
      .channel('activities-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: 'user_type=eq.activity'
        },
        () => {
          console.log('Activities data changed, refetching...');
          fetchActivities();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchActivities]);

  // Helper functions for unique values
  const getUniqueCategories = () => {
    const categories = activities.map(activity => activity.activity_category).filter(Boolean);
    return [...new Set(categories)].sort();
  };

  const getUniqueCities = () => {
    const cities = activities.map(activity => activity.address_city).filter(Boolean);
    return [...new Set(cities)].sort();
  };

  return {
    activities: filteredActivities,
    loading,
    error,
    totalCount: activities.length,
    filteredCount: filteredActivities.length,
    getUniqueCategories,
    getUniqueCities,
    refetch: fetchActivities
  };
}