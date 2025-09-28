import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface SearchFilters {
  query: string;
  userTypes: string[];
  city: string;
  university: string;
  faculty: string;
  onlineAvailable: boolean;
  subjects: string[];
  activityCategory: string;
  friendsOnly: boolean;
}

export interface UserProfile {
  user_id: string;
  user_type: string;
  display_name: string;
  nickname: string;
  first_name: string;
  last_name: string;
  avatar_url: string;
  bio: string;
  university: string;
  faculty: string;
  address_city: string;
  subjects_taught: string[];
  activity_name: string;
  activity_category: string;
  offers_online_lessons: boolean;
  is_tutor_active: boolean;
  is_verified: boolean;
  followers_count: number;
}

const normalizeString = (str: string): string => {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .replace(/['\u2019]/g, '') // Handle apostrophes
    .trim();
};

export function useAdvancedSearch() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    userTypes: [],
    city: '',
    university: '',
    faculty: '',
    onlineAvailable: false,
    subjects: [],
    activityCategory: '',
    friendsOnly: false
  });

  // Debounce search query (reduced to 250ms for better responsiveness)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Update filters when debounced query changes
  useEffect(() => {
    setFilters(prev => ({ ...prev, query: debouncedQuery }));
  }, [debouncedQuery]);

  const updateFilter = useCallback(<K extends keyof SearchFilters>(
    key: K,
    value: SearchFilters[K]
  ) => {
    console.log('Updating filter:', key, value);
    setFilters(prev => {
      const newFilters = { ...prev, [key]: value };
      console.log('New filters state:', newFilters);
      return newFilters;
    });
  }, []);

  const clearFilters = useCallback(() => {
    console.log('Clearing all filters');
    const clearedFilters = {
      query: '',
      userTypes: [],
      city: '',
      university: '',
      faculty: '',
      onlineAvailable: false,
      subjects: [],
      activityCategory: '',
      friendsOnly: false
    };
    console.log('Setting filters to:', clearedFilters);
    setFilters(clearedFilters);
    setSearchQuery('');
  }, []);

  const fetchProfiles = useCallback(async () => {
    // Only fetch if there's a search query with minimum length
    if (!filters.query || filters.query.trim().length < 2) {
      setProfiles([]);
      setLoading(false);
      return;
    }

    // Require authentication for search
    if (!user) {
      setError("Devi essere autenticato per effettuare la ricerca");
      setProfiles([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      let query = supabase
        .from('profiles')
        .select(`
          user_id,
          user_type,
          display_name,
          nickname,
          first_name,
          last_name,
          avatar_url,
          bio,
          university,
          faculty,
          address_city,
          subjects_taught,
          activity_name,
          activity_category,
          offers_online_lessons,
          is_tutor_active,
          is_verified,
          followers_count
        `);

      // Exclude current user
      query = query.neq('user_id', user.id);

      // Search in nickname, display_name, first_name, last_name, activity_name
      const searchTerm = filters.query.trim();
      query = query.or(`nickname.ilike.%${searchTerm}%,display_name.ilike.%${searchTerm}%,first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,activity_name.ilike.%${searchTerm}%`);

      // Apply user type filters
      if (filters.userTypes.length > 0) {
        query = query.in('user_type', filters.userTypes as any);
      }

      // Apply city filter
      if (filters.city) {
        query = query.ilike('address_city', `%${filters.city}%`);
      }

      // Apply university filter
      if (filters.university) {
        query = query.ilike('university', `%${filters.university}%`);
      }

      // Apply faculty filter
      if (filters.faculty) {
        query = query.ilike('faculty', `%${filters.faculty}%`);
      }

      // Apply online availability filter
      if (filters.onlineAvailable) {
        query = query.eq('offers_online_lessons', true);
      }

      // Apply activity category filter
      if (filters.activityCategory) {
        query = query.ilike('activity_category', `%${filters.activityCategory}%`);
      }

      const { data, error } = await query.order('display_name').limit(50);

      if (error) {
        console.error('Search error:', error);
        throw error;
      }

      console.log('Search results:', data?.length || 0, 'profiles found');
      setProfiles(data || []);
    } catch (err: any) {
      console.error('Search error:', err);
      setError(err.message);
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  }, [user, filters]);

  // Since we're doing database search, we don't need client-side filtering
  // Just return the profiles directly from the database
  const filteredProfiles = useMemo(() => {
    // Additional client-side filters that aren't applied in the database
    let filtered = [...profiles];

    // Subjects filter (for tutors) - keep this client-side for flexible matching
    if (filters.subjects.length > 0) {
      filtered = filtered.filter(profile => 
        profile.subjects_taught && 
        filters.subjects.some(subject => 
          profile.subjects_taught.some(taught => 
            normalizeString(taught).includes(normalizeString(subject)) ||
            normalizeString(subject).includes(normalizeString(taught))
          )
        )
      );
    }

    console.log('Filtered profiles count:', filtered.length);
    return filtered;
  }, [profiles, filters]);

  // Set up real-time subscription only for authenticated users
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('advanced-search-profiles')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles'
        },
        () => {
          fetchProfiles();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchProfiles, user]);

  // Fetch profiles when filters change
  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  return {
    profiles: filteredProfiles,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    filters,
    updateFilter,
    clearFilters,
    totalCount: profiles.length,
    filteredCount: filteredProfiles.length
  };
}