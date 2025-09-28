import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface OpeningHoursSlot {
  weekday: number;
  open_time: string | null;
  close_time: string | null;
  slot_index: number;
  is_closed: boolean;
}

export const useOrganizationOpeningHours = (organizationId?: string) => {
  const { user } = useAuth();
  const [openingHours, setOpeningHours] = useState<OpeningHoursSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch opening hours from profiles table (JSON field)
  const fetchOpeningHours = async (orgId?: string) => {
    if (!orgId) return;
    
    try {
      setLoading(true);
      console.log('🔍 Fetching opening hours for organization:', orgId);
      
      const { data, error } = await supabase
        .from('profiles')
        .select('opening_hours')
        .eq('user_id', orgId)
        .single();
      
      if (error) throw error;
      
      const hoursData = data?.opening_hours || {};
      console.log('📄 Opening hours loaded from JSON:', hoursData);
      
      // Convert JSON format to our expected format
      const hoursArray: OpeningHoursSlot[] = [];
      for (let weekday = 0; weekday < 7; weekday++) {
        const dayKey = weekday.toString();
        const dayData = hoursData[dayKey];
        
        if (dayData?.closed) {
          hoursArray.push({
            weekday,
            open_time: null,
            close_time: null,
            slot_index: 0,
            is_closed: true
          });
        } else if (dayData?.slots && Array.isArray(dayData.slots)) {
          dayData.slots.forEach((slot: any, index: number) => {
            hoursArray.push({
              weekday,
              open_time: slot.open || null,
              close_time: slot.close || null,
              slot_index: index,
              is_closed: false
            });
          });
        } else if (dayData?.open && dayData?.close) {
          hoursArray.push({
            weekday,
            open_time: dayData.open,
            close_time: dayData.close,
            slot_index: 0,
            is_closed: false
          });
        }
      }
      
      setOpeningHours(hoursArray);
    } catch (error) {
      console.error('❌ Error fetching opening hours:', error);
      setError(error instanceof Error ? error.message : 'Unknown error');
      setOpeningHours([]);
    } finally {
      setLoading(false);
    }
  };

  // Save opening hours to profiles table (JSON field)
  const saveOpeningHours = async (hours: OpeningHoursSlot[]) => {
    if (!organizationId) throw new Error('No organization ID provided');
    
    try {
      console.log('💾 Saving opening hours:', hours);
      
      // Convert to JSON format
      const hoursJson: Record<string, any> = {};
      
      for (let weekday = 0; weekday < 7; weekday++) {
        const dayHours = hours.filter(h => h.weekday === weekday);
        const dayKey = weekday.toString();
        
        if (dayHours.length === 0 || dayHours.some(h => h.is_closed)) {
          hoursJson[dayKey] = { closed: true };
        } else {
          const validSlots = dayHours.filter(h => !h.is_closed && h.open_time && h.close_time);
          if (validSlots.length === 1) {
            hoursJson[dayKey] = {
              open: validSlots[0].open_time,
              close: validSlots[0].close_time
            };
          } else if (validSlots.length > 1) {
            hoursJson[dayKey] = {
              slots: validSlots.map(slot => ({
                open: slot.open_time,
                close: slot.close_time
              }))
            };
          }
        }
      }
      
      const { error } = await supabase
        .from('profiles')
        .update({ 
          opening_hours: hoursJson,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', organizationId);
      
      if (error) throw error;
      
      console.log('✅ Opening hours saved successfully');
      
      // Refresh data
      await fetchOpeningHours(organizationId);
      
      return { success: true };
    } catch (error) {
      console.error('❌ Error saving opening hours:', error);
      throw error;
    }
  };

  // Set up realtime subscription
  useEffect(() => {
    const targetOrgId = organizationId || user?.id;
    if (!targetOrgId) {
      setOpeningHours([]);
      setLoading(false);
      return;
    }

    // Fetch initial data
    fetchOpeningHours(targetOrgId);

    // Set up realtime listener
    const channel = supabase
      .channel(`opening_hours_${targetOrgId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${targetOrgId}`
        },
        (payload) => {
          console.log('🔄 Opening hours updated in real-time:', payload);
          if (payload.new?.opening_hours !== payload.old?.opening_hours) {
            fetchOpeningHours(targetOrgId);
          }
        }
      )
      .subscribe((status) => {
        console.log('📡 Realtime subscription status:', status);
      });

    return () => {
      console.log('🔌 Removing opening hours subscription');
      supabase.removeChannel(channel);
    };
  }, [organizationId, user?.id]);

  return {
    openingHours,
    loading,
    error,
    saveOpeningHours,
    refetch: () => fetchOpeningHours(organizationId || user?.id)
  };
};