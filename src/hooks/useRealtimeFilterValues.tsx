import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export function useRealtimeFilterValues() {
  const [universities, setUniversities] = useState<string[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [activityCategories, setActivityCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    
    const fetchFilterValues = async () => {
      try {
        setLoading(true);
        
        // Fetch universities from the dedicated table
        const { data: universityData, error: universityError } = await supabase
          .from('universities')
          .select('name')
          .order('name');
          
        if (universityError) throw universityError;
        
        // Fetch subjects from the dedicated table
        const { data: subjectData, error: subjectError } = await supabase
          .from('subjects')
          .select('name')
          .order('name');
          
        if (subjectError) throw subjectError;
        
        // Fetch unique activity categories from profiles
        const { data: categoryData, error: categoryError } = await supabase
          .from('profiles')
          .select('activity_category')
          .not('activity_category', 'is', null)
          .eq('user_type', 'activity');
          
        if (categoryError) throw categoryError;
        
        if (mounted) {
          // Extract universities from dedicated table
          const uniqueUniversities = universityData?.map(item => item.name).filter(Boolean) || [];
          
          // Extract subjects from dedicated table
          const uniqueSubjects = subjectData?.map(item => item.name).filter(Boolean) || [];
          
          // Extract unique activity categories
          const uniqueCategories = Array.from(new Set(
            categoryData?.map(item => item.activity_category).filter(Boolean) || []
          )).sort();
          
          setUniversities(uniqueUniversities);
          setSubjects(uniqueSubjects);
          setActivityCategories(uniqueCategories);
          setError(null);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message);
          setUniversities([]);
          setSubjects([]);
          setActivityCategories([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    
    fetchFilterValues();
    
    // Set up realtime subscription for the reference tables
    const channel = supabase
      .channel('realtime-filter-values')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'universities'
        },
        async () => {
          await fetchFilterValues();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'subjects'
        },
        async () => {
          await fetchFilterValues();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles'
        },
        async () => {
          await fetchFilterValues();
        }
      )
      .subscribe();
    
    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { 
    universities, 
    subjects, 
    activityCategories, 
    loading, 
    error 
  };
}