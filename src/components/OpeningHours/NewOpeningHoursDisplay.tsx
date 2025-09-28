import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { OpeningHoursSlot } from '@/hooks/useOrganizationOpeningHours';

interface NewOpeningHoursDisplayProps {
  organizationId: string;
  openingHours?: OpeningHoursSlot[];
}

const dayNames = {
  0: 'Lunedì',
  1: 'Martedì', 
  2: 'Mercoledì',
  3: 'Giovedì',
  4: 'Venerdì',
  5: 'Sabato',
  6: 'Domenica'
};

const dayOrder = [0, 1, 2, 3, 4, 5, 6];

export const NewOpeningHoursDisplay: React.FC<NewOpeningHoursDisplayProps> = ({
  organizationId,
  openingHours: propOpeningHours
}) => {
  const [openingHours, setOpeningHours] = useState<OpeningHoursSlot[]>(propOpeningHours || []);

  // Set up realtime subscription for opening hours updates
  useEffect(() => {
    if (!organizationId) return;

    // Update initial data if provided
    if (propOpeningHours) {
      setOpeningHours(propOpeningHours);
    }

    // Set up realtime listener
    const channel = supabase
      .channel(`opening_hours_display_${organizationId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${organizationId}`
        },
        (payload) => {
          console.log('🔄 Opening hours display updated:', payload);
          
          // Refetch opening hours from profiles table
          if (payload.new?.opening_hours !== payload.old?.opening_hours) {
            const hoursData = payload.new?.opening_hours || {};
            console.log('📄 Opening hours updated from realtime:', hoursData);
            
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

  const getDaySlots = (weekday: number) => {
    return openingHours
      .filter(h => h.weekday === weekday)
      .sort((a, b) => a.slot_index - b.slot_index);
  };

  const formatTimeSlot = (openTime: string | null, closeTime: string | null) => {
    if (!openTime || !closeTime) return '';
    return `${openTime.substring(0, 5)} - ${closeTime.substring(0, 5)}`;
  };

  const renderDayHours = (weekday: number) => {
    const slots = getDaySlots(weekday);
    
    if (slots.length === 0 || slots.some(slot => slot.is_closed)) {
      return <span className="text-muted-foreground">Chiuso</span>;
    }

    const validSlots = slots.filter(slot => !slot.is_closed && slot.open_time && slot.close_time);
    
    if (validSlots.length === 0) {
      return <span className="text-muted-foreground">Chiuso</span>;
    }

    return (
      <div className="space-y-1">
        {validSlots.map((slot, index) => (
          <div key={`${weekday}-${slot.slot_index}`} className="text-sm">
            {formatTimeSlot(slot.open_time, slot.close_time)}
          </div>
        ))}
      </div>
    );
  };

  // Don't show the component if there are no opening hours set
  const hasAnyHours = openingHours.some(hour => 
    !hour.is_closed && hour.open_time && hour.close_time
  );

  if (!hasAnyHours) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Orari di Apertura
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {dayOrder.map(weekday => (
            <div key={weekday} className="flex justify-between items-start py-1">
              <span className="font-medium text-sm min-w-[80px]">
                {dayNames[weekday as keyof typeof dayNames]}
              </span>
              <div className="text-right">
                {renderDayHours(weekday)}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};