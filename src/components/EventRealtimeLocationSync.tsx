import React from 'react';
import { useRealtimeEventAddressSync } from '@/hooks/useRealtimeEventAddressSync';
import { ActivityAddressDisplay } from '@/components/profile/ActivityAddressDisplay';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MapPin, Clock } from 'lucide-react';

interface EventRealtimeLocationSyncProps {
  eventId: string;
  activityId?: string;
  currentAddress?: string;
  currentCoordinates?: { lat: number; lng: number };
  isParticipant?: boolean;
  className?: string;
}

export const EventRealtimeLocationSync: React.FC<EventRealtimeLocationSyncProps> = ({
  eventId,
  activityId,
  currentAddress,
  currentCoordinates,
  isParticipant = false,
  className = ""
}) => {
  const { lastAddressSync } = useRealtimeEventAddressSync({
    eventId,
    activityId,
    isParticipant
  });

  return (
    <div className={className}>
      <ActivityAddressDisplay
        fullAddress={currentAddress}
        addressCoordinates={currentCoordinates}
        showMap={true}
        className="mb-3"
      />
      
      {lastAddressSync && (
        <Alert className="border-green-200 bg-green-50">
          <Clock className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span>
                Posizione sincronizzata in tempo reale • {lastAddressSync.toLocaleTimeString()}
              </span>
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

export default EventRealtimeLocationSync;