import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { OpeningHoursSlot } from '@/hooks/useOrganizationOpeningHours';

interface NewOpeningHoursBadgeProps {
  organizationId: string;
  openingHours?: OpeningHoursSlot[];
  className?: string;
}

export const NewOpeningHoursBadge: React.FC<NewOpeningHoursBadgeProps> = ({
  organizationId,
  openingHours: propOpeningHours,
  className = ""
}) => {
  const [openingHours, setOpeningHours] = useState<OpeningHoursSlot[]>(propOpeningHours || []);
  const [isOpen, setIsOpen] = useState(false);

  // Set up realtime subscription for opening hours updates
  useEffect(() => {
    if (!organizationId) return;

    // Update initial data if provided
    if (propOpeningHours) {
      setOpeningHours(propOpeningHours);
    }

    // Set up realtime listener
    const channel = supabase
      .channel(`opening_hours_badge_${organizationId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${organizationId}`
        },
        (payload) => {
          console.log('🔄 Opening hours badge updated:', payload);
          
          // Refetch opening hours from profiles table
          if (payload.new?.opening_hours !== payload.old?.opening_hours) {
            const hoursData = payload.new?.opening_hours || {};
            console.log('📄 Opening hours badge updated from realtime:', hoursData);
            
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
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, propOpeningHours]);

  // Calculate if open now based on Rome timezone
  useEffect(() => {
    const checkIfOpen = () => {
      const now = new Date();
      
      // Convert to Rome timezone
      const romeTime = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Rome" }));
      const currentWeekday = (romeTime.getDay() + 6) % 7; // Convert Sunday=0 to Monday=0 format
      const currentTime = romeTime.toTimeString().substring(0, 5); // HH:MM format
      
      // Get today's slots
      const todaySlots = openingHours
        .filter(hour => hour.weekday === currentWeekday && !hour.is_closed)
        .filter(hour => hour.open_time && hour.close_time);
      
      // Check if current time is within any slot
      const isCurrentlyOpen = todaySlots.some(slot => {
        if (!slot.open_time || !slot.close_time) return false;
        const openTime = slot.open_time.substring(0, 5);
        const closeTime = slot.close_time.substring(0, 5);
        return currentTime >= openTime && currentTime <= closeTime;
      });
      
      setIsOpen(isCurrentlyOpen);
    };

    checkIfOpen();
    
    // Update every minute
    const interval = setInterval(checkIfOpen, 60000);
    
    return () => clearInterval(interval);
  }, [openingHours]);

  // Don't show if no opening hours are set
  const hasAnyHours = openingHours.some(hour => 
    !hour.is_closed && hour.open_time && hour.close_time
  );

  if (!hasAnyHours) {
    return null;
  }

  return (
    <Badge
      variant={isOpen ? "default" : "secondary"}
      className={`flex items-center gap-1 ${className}`}
    >
      <Clock className="w-3 h-3" />
      {isOpen ? "Aperto ora" : "Chiuso"}
    </Badge>
  );
};