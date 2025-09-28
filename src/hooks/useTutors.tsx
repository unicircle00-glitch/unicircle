import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Tutor {
  user_id: string;
  display_name: string;
  nickname?: string;
  avatar_url?: string;
  subjects_taught?: string[];
  tutor_university?: string;
  tutor_degree?: string;
  tutor_bio?: string;
  price_range?: string;
  address_city?: string;
  tutor_hourly_rate?: number;
  roles?: string[];
  user_type?: string;
}

interface TutorFilters {
  subject?: string;
  city?: string;
  university?: string;
  faculty?: string;
  search?: string;
  priceMin?: number;
  priceMax?: number;
  availabilityDay?: string;
}

export const useTutors = (filters: TutorFilters = {}) => {
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTutors = async () => {
    try {
      setLoading(true);
      setError(null);

      // Use the secure RPC function to get tutors safely without exposing contact info
      const { data: tutorData, error: tutorError } = await supabase
        .rpc('get_public_tutors');

      if (tutorError) throw tutorError;

      let filteredData = tutorData || [];

      // Apply client-side filters
      if (filters.city) {
        filteredData = filteredData.filter((tutor: any) => 
          tutor.address_city?.toLowerCase().includes(filters.city!.toLowerCase())
        );
      }
      
      if (filters.university) {
        filteredData = filteredData.filter((tutor: any) => 
          tutor.tutor_university?.toLowerCase().includes(filters.university!.toLowerCase())
        );
      }

      if (filters.search) {
        filteredData = filteredData.filter((tutor: any) => 
          tutor.display_name?.toLowerCase().includes(filters.search!.toLowerCase()) ||
          tutor.tutor_bio?.toLowerCase().includes(filters.search!.toLowerCase())
        );
      }

      if (filters.subject) {
        filteredData = filteredData.filter((tutor: any) => 
          tutor.subjects_taught?.some((subject: string) => 
            subject.toLowerCase().includes(filters.subject!.toLowerCase())
          )
        );
      }

      if (filters.priceMin || filters.priceMax) {
        filteredData = filteredData.filter((tutor: any) => {
          const rate = tutor.tutor_hourly_rate;
          if (!rate) return false;
          
          if (filters.priceMin && rate < filters.priceMin) return false;
          if (filters.priceMax && rate > filters.priceMax) return false;
          return true;
        });
      }

      setTutors(filteredData);
    } catch (error: any) {
      console.error('Error fetching tutors:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTutors();
  }, [filters.subject, filters.city, filters.university, filters.faculty, filters.search, filters.priceMin, filters.priceMax, filters.availabilityDay]);

  // Set up real-time subscription for profile changes (tutors only)
  useEffect(() => {
    const channel = supabase
      .channel('tutors-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: 'is_tutor_active=eq.true'
        },
        () => {
          // Refetch tutors when tutor profiles change
          fetchTutors();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filters.subject, filters.city, filters.university, filters.faculty, filters.search, filters.priceMin, filters.priceMax, filters.availabilityDay]);

  // Get unique values for filters
  const getUniqueSubjects = () => {
    const subjects = new Set<string>();
    tutors.forEach(tutor => {
      tutor.subjects_taught?.forEach(subject => subjects.add(subject));
    });
    return Array.from(subjects).sort();
  };

  const getUniqueCities = () => {
    const cities = new Set<string>();
    tutors.forEach(tutor => {
      if (tutor.address_city) cities.add(tutor.address_city);
    });
    return Array.from(cities).sort();
  };

  const getUniqueUniversities = () => {
    const universities = new Set<string>();
    tutors.forEach(tutor => {
      if (tutor.tutor_university) universities.add(tutor.tutor_university);
    });
    return Array.from(universities).sort();
  };

  return {
    tutors,
    loading,
    error,
    refetch: fetchTutors,
    getUniqueSubjects,
    getUniqueCities,
    getUniqueUniversities,
  };
};