import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export const useHasCreatedEvents = () => {
  const [hasCreatedEvents, setHasCreatedEvents] = useState(false);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const checkUserHasCreatedEvents = async () => {
      if (!user) {
        setHasCreatedEvents(false);
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('events')
          .select('id')
          .eq('user_id', user.id)
          .limit(1);

        if (error) throw error;

        setHasCreatedEvents((data || []).length > 0);
      } catch (error) {
        console.error('Error checking user events:', error);
        setHasCreatedEvents(false);
      } finally {
        setLoading(false);
      }
    };

    checkUserHasCreatedEvents();
  }, [user]);

  return { hasCreatedEvents, loading };
};