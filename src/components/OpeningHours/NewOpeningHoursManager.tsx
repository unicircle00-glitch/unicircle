import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Trash2, Plus } from 'lucide-react';
import { OpeningHoursSlot } from '@/hooks/useOrganizationOpeningHours';

interface NewOpeningHoursManagerProps {
  organizationId: string;
  initialHours?: OpeningHoursSlot[];
  onChange?: (hours: OpeningHoursSlot[]) => void;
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

export const NewOpeningHoursManager: React.FC<NewOpeningHoursManagerProps> = ({
  organizationId,
  initialHours = [],
  onChange
}) => {
  const [hours, setHours] = useState<OpeningHoursSlot[]>([]);

  // Initialize hours from props
  useEffect(() => {
    if (initialHours.length > 0) {
      setHours(initialHours);
    } else {
      // Initialize with default structure (7 days, closed by default)
      const defaultHours: OpeningHoursSlot[] = [];
      for (let weekday = 0; weekday < 7; weekday++) {
        defaultHours.push({
          weekday,
          open_time: null,
          close_time: null,
          slot_index: 0,
          is_closed: true
        });
      }
      setHours(defaultHours);
    }
  }, [initialHours, organizationId]);

  // Notify parent of changes
  useEffect(() => {
    if (onChange) {
      onChange(hours);
    }
  }, [hours, onChange]);

  const updateDayHours = (weekday: number, updates: Partial<OpeningHoursSlot>) => {
    setHours(prev => prev.map(hour => 
      hour.weekday === weekday && hour.slot_index === (updates.slot_index || 0)
        ? { ...hour, ...updates }
        : hour
    ));
  };

  const addTimeSlot = (weekday: number) => {
    const existingSlots = hours.filter(h => h.weekday === weekday);
    const maxSlotIndex = Math.max(-1, ...existingSlots.map(s => s.slot_index));
    
    const newSlot: OpeningHoursSlot = {
      weekday,
      open_time: '09:00',
      close_time: '18:00',
      slot_index: maxSlotIndex + 1,
      is_closed: false
    };
    
    setHours(prev => [...prev, newSlot]);
  };

  const removeTimeSlot = (weekday: number, slotIndex: number) => {
    setHours(prev => prev.filter(h => 
      !(h.weekday === weekday && h.slot_index === slotIndex)
    ));
  };

  const toggleDayClosed = (weekday: number, isClosed: boolean) => {
    if (isClosed) {
      // Remove all slots and add a closed marker
      setHours(prev => [
        ...prev.filter(h => h.weekday !== weekday),
        {
          weekday,
          open_time: null,
          close_time: null,
          slot_index: 0,
          is_closed: true
        }
      ]);
    } else {
      // Remove closed marker and add default slot
      setHours(prev => [
        ...prev.filter(h => h.weekday !== weekday),
        {
          weekday,
          open_time: '09:00',
          close_time: '18:00',
          slot_index: 0,
          is_closed: false
        }
      ]);
    }
  };

  const getDaySlots = (weekday: number) => {
    return hours
      .filter(h => h.weekday === weekday)
      .sort((a, b) => a.slot_index - b.slot_index);
  };

  const isDayClosed = (weekday: number) => {
    const daySlots = getDaySlots(weekday);
    return daySlots.length === 0 || daySlots.some(slot => slot.is_closed);
  };

  const validateTime = (openTime: string, closeTime: string): boolean => {
    if (!openTime || !closeTime) return false;
    return openTime < closeTime;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Orari di Apertura</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {Object.entries(dayNames).map(([weekdayStr, dayName]) => {
          const weekday = parseInt(weekdayStr);
          const daySlots = getDaySlots(weekday);
          const isClosed = isDayClosed(weekday);

          return (
            <div key={weekday} className="p-4 border rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">{dayName}</Label>
                <div className="flex items-center space-x-2">
                  <Label htmlFor={`closed-${weekday}`} className="text-sm">
                    Chiuso
                  </Label>
                  <Switch
                    id={`closed-${weekday}`}
                    checked={isClosed}
                    onCheckedChange={(checked) => toggleDayClosed(weekday, checked)}
                  />
                </div>
              </div>

              {!isClosed && (
                <div className="space-y-2">
                  {daySlots
                    .filter(slot => !slot.is_closed)
                    .map((slot, index) => (
                    <div key={`${weekday}-${slot.slot_index}`} className="flex items-center space-x-2">
                      <div className="flex-1">
                        <Label className="text-xs text-muted-foreground">Apertura</Label>
                        <Input
                          type="time"
                          value={slot.open_time || ''}
                          onChange={(e) => updateDayHours(weekday, {
                            slot_index: slot.slot_index,
                            open_time: e.target.value
                          })}
                          className="w-full"
                        />
                      </div>
                      <div className="flex-1">
                        <Label className="text-xs text-muted-foreground">Chiusura</Label>
                        <Input
                          type="time"
                          value={slot.close_time || ''}
                          onChange={(e) => updateDayHours(weekday, {
                            slot_index: slot.slot_index,
                            close_time: e.target.value
                          })}
                          className="w-full"
                        />
                      </div>
                      {daySlots.filter(s => !s.is_closed).length > 1 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeTimeSlot(weekday, slot.slot_index)}
                          className="mt-4"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addTimeSlot(weekday)}
                    className="w-full"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Aggiungi fascia oraria
                  </Button>
                </div>
              )}

              {/* Validation errors */}
              {!isClosed && daySlots.some(slot => 
                slot.open_time && slot.close_time && 
                !validateTime(slot.open_time, slot.close_time)
              ) && (
                <p className="text-sm text-destructive">
                  L'orario di apertura deve essere precedente a quello di chiusura
                </p>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};