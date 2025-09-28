import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface ActivityProfile {
  id: string;
  user_id: string;
  display_name: string | null;
  nickname: string | null;
  activity_name: string | null;
  activity_description: string | null;
  activity_category: string | null;
  activity_type: 'physical' | 'online' | null;
  address_city: string | null;
  address_street: string | null;
  address_number: string | null;
  avatar_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website: string | null;
  followers_count: number;
  created_at: string;
  is_verified: boolean;
  is_following?: boolean;
}

export interface ActivityFilters {
  search: string;
  categories: string[];
  cities: string[];
  activityTypes: ('physical' | 'online')[];
  followedOnly: boolean;
}

export interface CategoryOption {
  value: string;
  label: string;
  count: number;
}

export interface CityOption {
  value: string;
  label: string;
  count: number;
}

const DEFAULT_FILTERS: ActivityFilters = {
  search: '',
  categories: [],
  cities: [],
  activityTypes: [],
  followedOnly: false
};

export const useAdvancedActivityFilters = () => {
  const { user } = useAuth();
  const [activities, setActivities] = useState<ActivityProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ActivityFilters>(DEFAULT_FILTERS);
  const [followedActivityIds, setFollowedActivityIds] = useState<Set<string>>(new Set());

  // Fetch activities with follow status
  const fetchActivities = async () => {
    try {
      setLoading(true);
      
      const { data: activitiesData, error } = await supabase
        .from('profiles')
        .select(`
          id, user_id, display_name, nickname, activity_name, activity_description, 
          activity_category, activity_type, address_city, address_street, address_number,
          avatar_url, contact_email, contact_phone, website, followers_count, 
          created_at, is_verified
        `)
        .eq('user_type', 'activity')
        .not('activity_name', 'is', null)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get followed activities if user is logged in
      let followedIds = new Set<string>();
      if (user) {
        const { data: followedData, error: followError } = await supabase
          .from('user_followers')
          .select('activity_user_id')
          .eq('user_id', user.id);

        if (followError) {
          console.error('Error fetching followed activities:', followError);
        } else {
          followedIds = new Set(followedData?.map(f => f.activity_user_id) || []);
        }
      }

      setFollowedActivityIds(followedIds);

      // Add follow status to activities
      const activitiesWithFollowStatus: ActivityProfile[] = (activitiesData || []).map(activity => ({
        ...activity,
        followers_count: activity.followers_count || 0,
        activity_type: (activity.activity_type === 'online' || activity.activity_type === 'physical') 
          ? activity.activity_type as 'online' | 'physical'
          : null,
        is_following: followedIds.has(activity.user_id)
      }));

      setActivities(activitiesWithFollowStatus);
    } catch (error) {
      console.error('Error fetching activities:', error);
      setActivities([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter activities based on current filters
  const filteredActivities = useMemo(() => {
    let filtered = activities;

    // Search filter
    if (filters.search.trim()) {
      const searchTerm = filters.search.toLowerCase().trim();
      filtered = filtered.filter(activity => 
        activity.activity_name?.toLowerCase().includes(searchTerm) ||
        activity.nickname?.toLowerCase().includes(searchTerm) ||
        activity.activity_description?.toLowerCase().includes(searchTerm) ||
        activity.activity_category?.toLowerCase().includes(searchTerm) ||
        activity.address_city?.toLowerCase().includes(searchTerm)
      );
    }

    // Category filter
    if (filters.categories.length > 0) {
      filtered = filtered.filter(activity => 
        activity.activity_category && filters.categories.includes(activity.activity_category)
      );
    }

    // City filter
    if (filters.cities.length > 0) {
      filtered = filtered.filter(activity => 
        activity.address_city && filters.cities.includes(activity.address_city)
      );
    }

    // Activity type filter
    if (filters.activityTypes.length > 0) {
      filtered = filtered.filter(activity => 
        activity.activity_type && filters.activityTypes.includes(activity.activity_type)
      );
    }

    // Followed only filter
    if (filters.followedOnly && user) {
      filtered = filtered.filter(activity => activity.is_following);
    }

    return filtered;
  }, [activities, filters, user]);

  // Get category options with counts
  const categoryOptions = useMemo((): CategoryOption[] => {
    const categoryMap = new Map<string, number>();
    
    activities.forEach(activity => {
      if (activity.activity_category) {
        const current = categoryMap.get(activity.activity_category) || 0;
        categoryMap.set(activity.activity_category, current + 1);
      }
    });

    return Array.from(categoryMap.entries())
      .map(([value, count]) => ({
        value,
        label: getCategoryLabel(value),
        count
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [activities]);

  // Get city options with counts
  const cityOptions = useMemo((): CityOption[] => {
    const cityMap = new Map<string, number>();
    
    activities.forEach(activity => {
      if (activity.address_city) {
        const current = cityMap.get(activity.address_city) || 0;
        cityMap.set(activity.address_city, current + 1);
      }
    });

    return Array.from(cityMap.entries())
      .map(([value, count]) => ({
        value,
        label: value,
        count
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [activities]);

  // Update search
  const updateSearch = (search: string) => {
    setFilters(prev => ({ ...prev, search }));
  };

  // Toggle category filter
  const toggleCategory = (category: string) => {
    setFilters(prev => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter(c => c !== category)
        : [...prev.categories, category]
    }));
  };

  // Toggle city filter
  const toggleCity = (city: string) => {
    setFilters(prev => ({
      ...prev,
      cities: prev.cities.includes(city)
        ? prev.cities.filter(c => c !== city)
        : [...prev.cities, city]
    }));
  };

  // Toggle activity type filter
  const toggleActivityType = (type: 'physical' | 'online') => {
    setFilters(prev => ({
      ...prev,
      activityTypes: prev.activityTypes.includes(type)
        ? prev.activityTypes.filter(t => t !== type)
        : [...prev.activityTypes, type]
    }));
  };

  // Toggle followed only filter
  const toggleFollowedOnly = () => {
    setFilters(prev => ({ ...prev, followedOnly: !prev.followedOnly }));
  };

  // Clear all filters
  const clearAllFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  // Get active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.search.trim()) count++;
    if (filters.categories.length > 0) count++;
    if (filters.cities.length > 0) count++;
    if (filters.activityTypes.length > 0) count++;
    if (filters.followedOnly) count++;
    return count;
  }, [filters]);

  // Update follow status for an activity
  const updateActivityFollowStatus = (activityUserId: string, isFollowing: boolean) => {
    setActivities(prev => prev.map(activity => 
      activity.user_id === activityUserId 
        ? { 
            ...activity, 
            is_following: isFollowing,
            followers_count: activity.followers_count + (isFollowing ? 1 : -1)
          }
        : activity
    ));

    if (isFollowing) {
      setFollowedActivityIds(prev => new Set([...prev, activityUserId]));
    } else {
      setFollowedActivityIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(activityUserId);
        return newSet;
      });
    }
  };

  // Set up real-time subscriptions
  useEffect(() => {
    const channel = supabase
      .channel('activities_realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: 'user_type=eq.activity'
        },
        () => {
          fetchActivities();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_followers'
        },
        () => {
          if (user) {
            fetchActivities();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Initial fetch
  useEffect(() => {
    fetchActivities();
  }, [user]);

  return {
    activities: filteredActivities,
    allActivities: activities,
    loading,
    filters,
    categoryOptions,
    cityOptions,
    activeFiltersCount,
    updateSearch,
    toggleCategory,
    toggleCity,
    toggleActivityType,
    toggleFollowedOnly,
    clearAllFilters,
    updateActivityFollowStatus,
    refetch: fetchActivities
  };
};

// Helper function for category labels
const getCategoryLabel = (category: string): string => {
  const labels: Record<string, string> = {
    'bar': 'Bar/Pub',
    'ristorante': 'Ristorante',
    'pizzeria': 'Pizzeria',
    'caffetteria': 'Caffetteria',
    'palestra': 'Palestra/Fitness',
    'centro_sportivo': 'Centro Sportivo',
    'piscina': 'Piscina',
    'biblioteca': 'Biblioteca',
    'coworking': 'Coworking',
    'aula_studio': 'Aula Studio',
    'discoteca': 'Discoteca/Club',
    'locale_notturno': 'Locale Notturno',
    'eventi': 'Eventi',
    'negozio': 'Negozio',
    'libreria': 'Libreria',
    'cartoleria': 'Cartoleria',
    'servizi_online': 'Servizi Online',
    'piattaforma_digitale': 'Piattaforma Digitale',
    'app_software': 'App/Software',
    'altro': 'Altro'
  };
  
  return labels[category] || category.charAt(0).toUpperCase() + category.slice(1);
};