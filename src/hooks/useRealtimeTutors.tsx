import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

// Tutor type definition
export interface Tutor {
  user_id: string;
  display_name: string;
  avatar_url: string;
  subjects_taught: string[] | null;
  tutor_university: string | null;
  tutor_degree: string | null;
  tutor_bio: string | null;
  price_range: string | null;
  address_city: string | null;
  tutor_hourly_rate: number | null;
  offers_online_lessons: boolean;
}

// Enhanced filter options interface
export interface TutorFilters {
  searchQuery?: string;
  subject?: string;
  city?: string;
  university?: string;
  onlineOnly?: boolean;
  priceMin?: number;
  priceMax?: number;
}

export interface UseRealtimeTutorsOptions {
  filters?: TutorFilters;
}

const normalizeString = (str: string): string => {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .replace(/['\u2019]/g, '') // Handle apostrophes
    .trim();
};

export function useRealtimeTutors({ filters = {} }: UseRealtimeTutorsOptions = {}) {
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTutors = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase.rpc('get_public_tutors');

      if (error) {
        console.error('Error fetching tutors:', error);
        throw error;
      }

      console.log('Fetched tutors:', data?.length || 0);
      setTutors(data || []);
    } catch (err: any) {
      console.error('Error in fetchTutors:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Client-side filtering with all criteria
  const filteredTutors = useMemo(() => {
    let filtered = [...tutors];

    // Search query filter (name, bio, subjects)
    if (filters.searchQuery && filters.searchQuery.trim().length > 0) {
      const query = normalizeString(filters.searchQuery);
      filtered = filtered.filter(tutor => {
        const matchesName = normalizeString(tutor.display_name || '').includes(query);
        const matchesBio = normalizeString(tutor.tutor_bio || '').includes(query);
        const matchesSubjects = tutor.subjects_taught?.some(subject => 
          normalizeString(subject).includes(query)
        );
        return matchesName || matchesBio || matchesSubjects;
      });
    }

    // Subject filter
    if (filters.subject && filters.subject !== 'all') {
      filtered = filtered.filter(tutor => 
        tutor.subjects_taught?.some(subject => 
          normalizeString(subject).includes(normalizeString(filters.subject!))
        )
      );
    }

    // City filter
    if (filters.city && filters.city !== 'all') {
      filtered = filtered.filter(tutor => 
        tutor.address_city && 
        normalizeString(tutor.address_city).includes(normalizeString(filters.city!))
      );
    }

    // University filter
    if (filters.university && filters.university !== 'all') {
      filtered = filtered.filter(tutor => 
        tutor.tutor_university && 
        normalizeString(tutor.tutor_university).includes(normalizeString(filters.university!))
      );
    }

    // Online lessons filter
    if (filters.onlineOnly) {
      filtered = filtered.filter(tutor => tutor.offers_online_lessons === true);
    }

    // Price range filters
    if (filters.priceMin !== undefined && filters.priceMin > 0) {
      filtered = filtered.filter(tutor => 
        tutor.tutor_hourly_rate && tutor.tutor_hourly_rate >= filters.priceMin!
      );
    }

    if (filters.priceMax !== undefined && filters.priceMax > 0) {
      filtered = filtered.filter(tutor => 
        tutor.tutor_hourly_rate && tutor.tutor_hourly_rate <= filters.priceMax!
      );
    }

    console.log('Filtered tutors:', filtered.length, 'from', tutors.length, 'total');
    return filtered;
  }, [tutors, filters]);

  // Set up realtime subscription to detect tutor status changes
  useEffect(() => {
    fetchTutors();

    const channel = supabase
      .channel('tutors-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles'
        },
        (payload) => {
          console.log('🔄 Profile change detected:', payload);
          
          const newRecord = payload.new as any;
          const oldRecord = payload.old as any;
          
          // Check if the change affects tutor status or tutor data
          if (payload.eventType === 'UPDATE') {
            const tutorStatusChanged = newRecord?.is_tutor_active !== oldRecord?.is_tutor_active;
            const tutorDataChanged = newRecord?.is_tutor_active && (
              JSON.stringify(newRecord?.subjects_taught) !== JSON.stringify(oldRecord?.subjects_taught) ||
              newRecord?.tutor_university !== oldRecord?.tutor_university ||
              newRecord?.tutor_degree !== oldRecord?.tutor_degree ||
              newRecord?.tutor_bio !== oldRecord?.tutor_bio ||
              newRecord?.tutor_hourly_rate !== oldRecord?.tutor_hourly_rate ||
              newRecord?.price_range !== oldRecord?.price_range ||
              newRecord?.offers_online_lessons !== oldRecord?.offers_online_lessons ||
              newRecord?.display_name !== oldRecord?.display_name ||
              newRecord?.avatar_url !== oldRecord?.avatar_url
            );
            
            if (tutorStatusChanged || tutorDataChanged) {
              console.log('📚 Tutor data changed, refetching...');
              fetchTutors();
            }
          }
          // For INSERT/DELETE with tutor status, refetch
          else if (newRecord?.is_tutor_active || oldRecord?.is_tutor_active) {
            console.log('➕➖ Tutor added/removed, refetching...');
            fetchTutors();
          }
        }
      )
      .subscribe();

    return () => {
      console.log('🚪 Cleaning up tutors real-time subscription');
      supabase.removeChannel(channel);
    };
  }, [fetchTutors]);

  // Helper functions for unique values
  const getUniqueSubjects = () => {
    const allSubjects = tutors.flatMap(tutor => tutor.subjects_taught || []);
    return [...new Set(allSubjects)].sort();
  };

  const getUniqueUniversities = () => {
    const universities = tutors.map(tutor => tutor.tutor_university).filter(Boolean);
    return [...new Set(universities)].sort();
  };

  const getUniqueCities = () => {
    const cities = tutors.map(tutor => tutor.address_city).filter(Boolean);
    return [...new Set(cities)].sort();
  };

  return {
    tutors: filteredTutors,
    loading,
    error,
    totalCount: tutors.length,
    filteredCount: filteredTutors.length,
    getUniqueSubjects,
    getUniqueUniversities,
    getUniqueCities,
    refetch: fetchTutors
  };
}