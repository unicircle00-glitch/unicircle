import React, { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Clock } from "lucide-react";
import { supabase } from '@/integrations/supabase/client';

interface OpeningHours {
  [key: string]: {
    open: string;
    close: string;
    closed: boolean;
    slots?: Array<{ open: string; close: string }>;
  };
}

interface OpeningHoursBadgeProps {
  openingHours: OpeningHours | null;
  className?: string;
  profileUserId?: string; // For realtime updates
}

export const OpeningHoursBadge: React.FC<OpeningHoursBadgeProps> = ({ 
  openingHours: initialHours, 
  className = "",
  profileUserId 
}) => {
  const [openingHours, setOpeningHours] = useState(initialHours);

  // Update opening hours when initial hours change
  useEffect(() => {
    setOpeningHours(initialHours);
  }, [initialHours]);

  // Set up realtime subscription for opening hours updates
  useEffect(() => {
    if (!profileUserId) return;

    const channel = supabase
      .channel(`opening_hours_badge_${profileUserId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${profileUserId}`
        },
        (payload) => {
          if (payload.new && payload.new.opening_hours) {
            setOpeningHours(payload.new.opening_hours);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profileUserId]);

  if (!openingHours) {
    return null;
  }

  const isOpenNow = () => {
    const now = new Date();
    // Use Rome timezone
    const romeTime = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Rome" }));
    const currentDay = romeTime.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const currentTime = romeTime.getHours() * 60 + romeTime.getMinutes(); // minutes since midnight

    // Map Sunday=0 to our day names
    const dayMap = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = dayMap[currentDay];
    
    const dayData = openingHours[dayName];
    if (!dayData || dayData.closed) {
      return false;
    }

    const checkTimeSlot = (open: string, close: string) => {
      if (!open || !close) return false;
      
      const [openHour, openMin] = open.split(':').map(Number);
      const [closeHour, closeMin] = close.split(':').map(Number);
      
      const openTime = openHour * 60 + openMin;
      const closeTime = closeHour * 60 + closeMin;
      
      return currentTime >= openTime && currentTime <= closeTime;
    };

    // Check multiple slots if available
    if (dayData.slots && dayData.slots.length > 0) {
      return dayData.slots.some(slot => checkTimeSlot(slot.open, slot.close));
    }

    // Check single slot
    return checkTimeSlot(dayData.open, dayData.close);
  };

  const open = isOpenNow();

  return (
    <Badge 
      variant={open ? "default" : "secondary"} 
      className={`inline-flex items-center gap-1 ${className}`}
    >
      <Clock className="w-3 h-3" />
      {open ? "Aperto ora" : "Chiuso"}
    </Badge>
  );
};