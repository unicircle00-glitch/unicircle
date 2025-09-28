import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from '@/integrations/supabase/client';

interface OpeningHours {
  [key: string]: {
    open: string;
    close: string;
    closed: boolean;
    slots?: Array<{ open: string; close: string }>;
  };
}

interface OpeningHoursDisplayProps {
  openingHours: OpeningHours | null;
  profileUserId?: string; // For realtime updates
}

const dayNames = {
  monday: "Lunedì",
  tuesday: "Martedì", 
  wednesday: "Mercoledì",
  thursday: "Giovedì",
  friday: "Venerdì",
  saturday: "Sabato",
  sunday: "Domenica"
};

const dayOrder = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export const OpeningHoursDisplay: React.FC<OpeningHoursDisplayProps> = ({ 
  openingHours: initialHours, 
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
      .channel(`opening_hours_${profileUserId}`)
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

  const hasAnyHours = dayOrder.some(day => {
    const dayData = openingHours[day];
    return dayData && (!dayData.closed && (dayData.open || dayData.close || (dayData.slots && dayData.slots.length > 0)));
  });

  if (!hasAnyHours) {
    return null;
  }

  const formatTime = (time: string) => {
    if (!time) return "";
    return time;
  };

  const renderDayHours = (day: string) => {
    const dayData = openingHours[day];
    if (!dayData) return "Orari non disponibili";
    
    if (dayData.closed) {
      return <span className="text-muted-foreground">Chiuso</span>;
    }

    // Check if there are multiple slots
    if (dayData.slots && dayData.slots.length > 0) {
      return dayData.slots.map((slot, index) => {
        if (!slot.open || !slot.close) return null;
        return (
          <div key={index} className="text-sm">
            {formatTime(slot.open)} - {formatTime(slot.close)}
          </div>
        );
      }).filter(Boolean);
    }

    // Single slot
    if (dayData.open && dayData.close) {
      return `${formatTime(dayData.open)} - ${formatTime(dayData.close)}`;
    }

    return <span className="text-muted-foreground">Chiuso</span>;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Orari di apertura</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {dayOrder.map(day => (
            <div key={day} className="flex justify-between items-center py-1">
              <span className="font-medium text-sm">{dayNames[day as keyof typeof dayNames]}</span>
              <div className="text-sm text-right">
                {renderDayHours(day)}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};