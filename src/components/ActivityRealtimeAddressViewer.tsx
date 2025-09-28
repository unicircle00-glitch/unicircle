import React from 'react';
import { useRealtimeActivityUpdates } from '@/hooks/useRealtimeActivityUpdates';
import { ActivityAddressDisplay } from '@/components/profile/ActivityAddressDisplay';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { RefreshCw } from 'lucide-react';

interface ActivityRealtimeAddressViewerProps {
  activityId: string;
  compact?: boolean;
  showMap?: boolean;
  className?: string;
}

export const ActivityRealtimeAddressViewer: React.FC<ActivityRealtimeAddressViewerProps> = ({
  activityId,
  compact = false,
  showMap = true,
  className = ""
}) => {
  const { activity, loading, lastAddressUpdate } = useRealtimeActivityUpdates(activityId);

  if (loading) {
    return (
      <div className={`space-y-2 ${className}`}>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    );
  }

  if (!activity) {
    return null;
  }

  if (compact) {
    return (
      <div className={className}>
        <ActivityAddressDisplay
          fullAddress={activity.full_address}
          addressCoordinates={activity.address_coordinates}
          city={activity.address_city}
          showMap={showMap}
          compact={true}
        />
        {lastAddressUpdate && (
          <div className="flex items-center gap-1 text-xs text-green-600 mt-1">
            <RefreshCw className="w-3 h-3 animate-spin" />
            <span>Aggiornato in tempo reale</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <Card className={className}>
      <CardContent className="p-4">
        <ActivityAddressDisplay
          fullAddress={activity.full_address}
          addressCoordinates={activity.address_coordinates}
          city={activity.address_city}
          showMap={showMap}
        />
        {lastAddressUpdate && (
          <div className="flex items-center gap-2 text-sm text-green-600 mt-3 p-2 bg-green-50 rounded">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Indirizzo aggiornato in tempo reale ({lastAddressUpdate.toLocaleTimeString()})</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivityRealtimeAddressViewer;