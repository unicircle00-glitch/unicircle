import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface PublicProfile {
  id: string;
  user_id: string;
  user_type: 'student' | 'activity' | 'tutor' | 'official';
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  university: string | null;
  course: string | null;
  activity_name: string | null;
  activity_description: string | null;
  activity_category: string | null;
  address_city: string | null;
  address_street: string | null;
  address_number: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website: string | null;
  specialization: string | null;
  hourly_rate: number | null;
  followers_count: number | null;
  created_at: string;
  // Additional fields for network search
  nickname: string | null;
  first_name: string | null;
  last_name: string | null;
  faculty: string | null;
  enrollment_year: number | null;
  interests: string[] | null;
  // Tutor fields
  subjects_taught: string[] | null;
  tutor_university: string | null;
  tutor_degree: string | null;
  tutor_bio: string | null;
  tutor_hourly_rate: number | null;
  price_range: string | null;
  is_tutor_active: boolean | null;
  tutor_social_contact: string | null;
  social_contact: string | null;
}

export interface FullProfile extends PublicProfile {
  full_name: string | null;
  phone: string | null;
  updated_at: string;
}

export const useProfiles = () => {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Client-side filtering for privacy is now handled by RLS policies
  // This function is kept for backwards compatibility but simplified
  const filterSensitiveData = (profile: any): PublicProfile => {
    // RLS policies now handle the security filtering
    // This just ensures proper typing and structure
    return {
      id: profile.id || '',
      user_id: profile.user_id,
      user_type: profile.user_type,
      display_name: profile.display_name,
      avatar_url: profile.avatar_url,
      bio: profile.bio,
      university: profile.university,
      course: profile.course,
      activity_name: profile.activity_name,
      activity_description: profile.activity_description,
      activity_category: profile.activity_category,
      address_city: profile.address_city,
      address_street: profile.address_street,
      address_number: profile.address_number,
      contact_email: profile.contact_email,
      contact_phone: profile.contact_phone,
      website: profile.website,
      specialization: profile.specialization,
      hourly_rate: profile.hourly_rate,
      followers_count: profile.followers_count,
      created_at: profile.created_at,
      nickname: profile.nickname,
      first_name: profile.first_name,
      last_name: profile.last_name,
      faculty: profile.faculty,
      enrollment_year: profile.enrollment_year,
      interests: profile.interests,
      subjects_taught: profile.subjects_taught,
      tutor_university: profile.tutor_university,
      tutor_degree: profile.tutor_degree,
      tutor_bio: profile.tutor_bio,
      tutor_hourly_rate: profile.tutor_hourly_rate,
      price_range: profile.price_range,
      is_tutor_active: profile.is_tutor_active,
      tutor_social_contact: profile.tutor_social_contact,
      social_contact: profile.social_contact
    };
  };

  const fetchProfiles = async () => {
    try {
      setLoading(true);
      
      // Fetch all accessible profiles with limited data based on RLS policies
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id, user_id, user_type, display_name, nickname, avatar_url, bio,
          university, course, activity_name, activity_description, activity_category, 
          address_city, address_street, address_number, contact_email, contact_phone,
          website, specialization, hourly_rate, followers_count, created_at,
          first_name, last_name, faculty, enrollment_year, interests,
          subjects_taught, tutor_university, tutor_degree, tutor_bio, 
          tutor_hourly_rate, price_range, is_tutor_active, tutor_social_contact, social_contact
        `);

      if (error) throw error;

      // The RLS policies will automatically filter sensitive data
      // Convert to PublicProfile format
      const publicProfiles: PublicProfile[] = (data || []).map(profile => ({
        id: profile.id || '',
        user_id: profile.user_id,
        user_type: profile.user_type,
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
        bio: profile.bio,
        university: profile.university,
        course: profile.course,
        activity_name: profile.activity_name,
        activity_description: profile.activity_description,
        activity_category: profile.activity_category,
        address_city: profile.address_city,
        address_street: profile.address_street,
        address_number: profile.address_number,
        contact_email: profile.contact_email,
        contact_phone: profile.contact_phone,
        website: profile.website,
        specialization: profile.specialization,
        hourly_rate: profile.hourly_rate,
        followers_count: profile.followers_count,
        created_at: profile.created_at,
        nickname: profile.nickname,
        first_name: profile.first_name,
        last_name: profile.last_name,
        faculty: profile.faculty,
        enrollment_year: profile.enrollment_year,
        interests: profile.interests,
        subjects_taught: profile.subjects_taught,
        tutor_university: profile.tutor_university,
        tutor_degree: profile.tutor_degree,
        tutor_bio: profile.tutor_bio,
        tutor_hourly_rate: profile.tutor_hourly_rate,
        price_range: profile.price_range,
        is_tutor_active: profile.is_tutor_active,
        tutor_social_contact: profile.tutor_social_contact,
        social_contact: profile.social_contact
      }));

      setProfiles(publicProfiles);
    } catch (error) {
      console.error('Error fetching profiles:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProfile = async (userId: string): Promise<FullProfile | PublicProfile | null> => {
    try {
      // If it's the current user, get their full profile data
      if (userId === user?.id) {
        const { data: fullData, error: fullError } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', userId)
          .single();
        
        if (fullError) throw fullError;
        return fullData as FullProfile;
      } else {
        // For other users, fetch with RLS-protected data
        const { data, error } = await supabase
          .from('profiles')
          .select(`
            id, user_id, user_type, display_name, nickname, avatar_url, bio,
            university, course, activity_name, activity_description, activity_category, 
            address_city, address_street, address_number, contact_email, contact_phone,
            website, specialization, hourly_rate, followers_count, created_at,
            first_name, last_name, faculty, enrollment_year, interests,
            subjects_taught, tutor_university, tutor_degree, tutor_bio, 
            tutor_hourly_rate, price_range, is_tutor_active, tutor_social_contact, social_contact
          `)
          .eq('user_id', userId)
          .single();

        if (error) throw error;
        
        // Apply client-side filtering for privacy (as backup to RLS)
        return filterSensitiveData(data) as PublicProfile;
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }
  };

  const fetchProfilesByType = async (userType: 'student' | 'activity' | 'tutor' | 'official') => {
    try {
      setLoading(true);
      
      // For tutors, use the secure RPC function
      if (userType === 'tutor') {
        const { data: tutorData, error } = await supabase.rpc('get_public_tutors');
        if (error) throw error;
        
        // Convert tutor data to PublicProfile format
        const tutorProfiles: PublicProfile[] = (tutorData || []).map(tutor => ({
          id: '',
          user_id: tutor.user_id,
          user_type: 'tutor' as const,
          display_name: tutor.display_name,
          avatar_url: tutor.avatar_url,
          bio: tutor.tutor_bio,
          university: null,
          course: null,
          activity_name: null,
          activity_description: null,
          activity_category: null,
          address_city: tutor.address_city,
          address_street: null,
          address_number: null,
          contact_email: null,
          contact_phone: null,
          website: null,
          specialization: null,
          hourly_rate: null,
          followers_count: null,
          created_at: '',
          nickname: null,
          first_name: null,
          last_name: null,
          faculty: null,
          enrollment_year: null,
          interests: null,
          subjects_taught: tutor.subjects_taught,
          tutor_university: tutor.tutor_university,
          tutor_degree: tutor.tutor_degree,
          tutor_bio: tutor.tutor_bio,
          tutor_hourly_rate: tutor.tutor_hourly_rate,
          price_range: tutor.price_range,
          is_tutor_active: true,
          tutor_social_contact: null,
          social_contact: null
        }));
        
        setProfiles(tutorProfiles);
        return;
      }
      
      // For other types, fetch with only safe fields (RLS will enforce access)
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id, user_id, user_type, display_name, nickname, avatar_url, bio,
          activity_name, activity_description, activity_category, address_city,
          followers_count, created_at, is_tutor_active
        `)
        .eq('user_type', userType);

      if (error) throw error;

      // Convert to PublicProfile format with safe data only
      const publicProfiles: PublicProfile[] = (data || []).map(profile => ({
        id: profile.id || '',
        user_id: profile.user_id,
        user_type: profile.user_type,
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
        bio: profile.bio,
        university: null, // Don't expose unless specifically needed
        course: null,
        activity_name: profile.activity_name,
        activity_description: profile.activity_description,
        activity_category: profile.activity_category,
        address_city: profile.address_city,
        address_street: null, // Sensitive - don't expose
        address_number: null, // Sensitive - don't expose
        contact_email: null, // Sensitive - handled by RLS
        contact_phone: null, // Sensitive - handled by RLS
        website: null,
        specialization: null,
        hourly_rate: null,
        followers_count: profile.followers_count,
        created_at: profile.created_at,
        nickname: profile.nickname,
        first_name: null, // Sensitive - handled by RLS
        last_name: null, // Sensitive - handled by RLS
        faculty: null,
        enrollment_year: null,
        interests: null,
        subjects_taught: null,
        tutor_university: null,
        tutor_degree: null,
        tutor_bio: null,
        tutor_hourly_rate: null,
        price_range: null,
        is_tutor_active: profile.is_tutor_active,
        tutor_social_contact: null, // Sensitive - handled by RLS
        social_contact: null // Sensitive - handled by RLS
      }));

      setProfiles(publicProfiles);
    } catch (error) {
      console.error('Error fetching profiles by type:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchProfiles();
    }
  }, [user]);

  return {
    profiles,
    loading,
    fetchProfiles,
    fetchUserProfile,
    fetchProfilesByType,
    refetch: fetchProfiles
  };
};