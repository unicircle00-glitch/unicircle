import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface TimeSlot {
  open: string;
  close: string;
}

interface DaySchedule {
  open: string;
  close: string;
  closed: boolean;
  slots?: TimeSlot[];
}

interface OpeningHours {
  [key: string]: DaySchedule;
}

interface OpeningHoursManagerProps {
  initialHours?: OpeningHours | null;
  onChange: (hours: OpeningHours) => void;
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

const defaultDaySchedule: DaySchedule = {
  open: "",
  close: "",
  closed: false
};

export const OpeningHoursManager: React.FC<OpeningHoursManagerProps> = ({ 
  initialHours, 
  onChange 
}) => {
  const [hours, setHours] = useState<OpeningHours>(() => {
    const defaultHours: OpeningHours = {};
    dayOrder.forEach(day => {
      defaultHours[day] = { ...defaultDaySchedule };
    });
    
    if (initialHours) {
      Object.keys(initialHours).forEach(day => {
        if (dayOrder.includes(day)) {
          defaultHours[day] = { ...initialHours[day] };
        }
      });
    }
    
    return defaultHours;
  });

  useEffect(() => {
    console.log('Opening hours changed in manager:', hours); // Debug log
    onChange(hours);
  }, [hours, onChange]);

  const validateTime = (time: string) => {
    if (!time) return true;
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(time);
  };

  const validateTimeSlot = (open: string, close: string) => {
    if (!open || !close) return true;
    
    const [openHour, openMin] = open.split(':').map(Number);
    const [closeHour, closeMin] = close.split(':').map(Number);
    
    const openTime = openHour * 60 + openMin;
    const closeTime = closeHour * 60 + closeMin;
    
    return openTime < closeTime;
  };

  const updateDay = (day: string, field: keyof DaySchedule, value: any) => {
    setHours(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }));
  };

  const addTimeSlot = (day: string) => {
    setHours(prev => {
      const dayData = prev[day];
      const currentSlots = dayData.slots || [];
      
      return {
        ...prev,
        [day]: {
          ...dayData,
          slots: [...currentSlots, { open: "", close: "" }]
        }
      };
    });
  };

  const removeTimeSlot = (day: string, slotIndex: number) => {
    setHours(prev => {
      const dayData = prev[day];
      const currentSlots = dayData.slots || [];
      
      return {
        ...prev,
        [day]: {
          ...dayData,
          slots: currentSlots.filter((_, index) => index !== slotIndex)
        }
      };
    });
  };

  const updateTimeSlot = (day: string, slotIndex: number, field: 'open' | 'close', value: string) => {
    if (!validateTime(value)) {
      toast.error("Formato orario non valido. Usa HH:MM (es. 09:30)");
      return;
    }

    setHours(prev => {
      const dayData = prev[day];
      const currentSlots = [...(dayData.slots || [])];
      currentSlots[slotIndex] = {
        ...currentSlots[slotIndex],
        [field]: value
      };

      return {
        ...prev,
        [day]: {
          ...dayData,
          slots: currentSlots
        }
      };
    });
  };

  const renderDaySchedule = (day: string) => {
    const dayData = hours[day];
    
    return (
      <Card key={day} className="p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">
              {dayNames[day as keyof typeof dayNames]}
            </Label>
            <div className="flex items-center space-x-2">
              <Label htmlFor={`${day}-closed`} className="text-sm">Chiuso</Label>
              <Switch
                id={`${day}-closed`}
                checked={dayData.closed}
                onCheckedChange={(checked) => updateDay(day, 'closed', checked)}
              />
            </div>
          </div>
          
          {!dayData.closed && (
            <div className="space-y-3">
              {/* Primary time slot */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor={`${day}-open`} className="text-xs text-muted-foreground">Apertura</Label>
                  <Input
                    id={`${day}-open`}
                    type="time"
                    value={dayData.open}
                    onChange={(e) => {
                      if (validateTime(e.target.value)) {
                        updateDay(day, 'open', e.target.value);
                      }
                    }}
                    placeholder="09:00"
                  />
                </div>
                <div>
                  <Label htmlFor={`${day}-close`} className="text-xs text-muted-foreground">Chiusura</Label>
                  <Input
                    id={`${day}-close`}
                    type="time"
                    value={dayData.close}
                    onChange={(e) => {
                      if (validateTime(e.target.value)) {
                        updateDay(day, 'close', e.target.value);
                      }
                    }}
                    placeholder="18:00"
                  />
                </div>
              </div>

              {/* Additional time slots */}
              {dayData.slots && dayData.slots.map((slot, index) => (
                <div key={index} className="grid grid-cols-2 gap-2 relative">
                  <div>
                    <Label className="text-xs text-muted-foreground">Apertura {index + 2}</Label>
                    <Input
                      type="time"
                      value={slot.open}
                      onChange={(e) => updateTimeSlot(day, index, 'open', e.target.value)}
                      placeholder="15:00"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Chiusura {index + 2}</Label>
                    <div className="flex gap-1">
                      <Input
                        type="time"
                        value={slot.close}
                        onChange={(e) => updateTimeSlot(day, index, 'close', e.target.value)}
                        placeholder="20:00"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeTimeSlot(day, index)}
                        className="px-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addTimeSlot(day)}
                className="w-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Aggiungi fascia oraria
              </Button>
            </div>
          )}
        </div>
      </Card>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Orari di apertura</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4">
          {dayOrder.map(renderDaySchedule)}
        </div>
      </CardContent>
    </Card>
  );
};