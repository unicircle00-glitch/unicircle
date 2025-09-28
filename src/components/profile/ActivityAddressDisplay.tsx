import React from 'react';
import { MapPin, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ActivityAddressDisplayProps {
  fullAddress?: string;
  addressCoordinates?: { lat: number; lng: number };
  city?: string;
  showMap?: boolean;
  compact?: boolean;
  className?: string;
}

export const ActivityAddressDisplay: React.FC<ActivityAddressDisplayProps> = ({
  fullAddress,
  addressCoordinates,
  city,
  showMap = true,
  compact = false,
  className = ""
}) => {
  if (!fullAddress && !city) {
    return null;
  }

  const displayAddress = fullAddress || city || '';
  const hasCoordinates = addressCoordinates && addressCoordinates.lat !== 0 && addressCoordinates.lng !== 0;

  const openInGoogleMaps = () => {
    if (hasCoordinates) {
      const url = `https://maps.google.com/?q=${addressCoordinates!.lat},${addressCoordinates!.lng}`;
      window.open(url, '_blank');
    } else if (displayAddress) {
      const url = `https://maps.google.com/maps?q=${encodeURIComponent(displayAddress)}`;
      window.open(url, '_blank');
    }
  };

  if (compact) {
    return (
      <div className={`flex items-center gap-2 text-sm text-muted-foreground ${className}`}>
        <MapPin className="w-4 h-4 flex-shrink-0" />
        <span className="truncate">{displayAddress}</span>
        {showMap && (
          <Button
            variant="ghost"
            size="sm"
            onClick={openInGoogleMaps}
            className="p-1 h-6 w-6"
          >
            <ExternalLink className="w-3 h-3" />
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-start gap-2">
        <MapPin className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">{displayAddress}</p>
          {hasCoordinates && (
            <p className="text-xs text-muted-foreground mt-1">
              Coordinate: {addressCoordinates!.lat.toFixed(4)}, {addressCoordinates!.lng.toFixed(4)}
            </p>
          )}
        </div>
      </div>
      
      {showMap && (
        <Button
          variant="outline"
          size="sm"
          onClick={openInGoogleMaps}
          className="w-full"
        >
          <ExternalLink className="w-4 h-4 mr-2" />
          Visualizza su Google Maps
        </Button>
      )}
    </div>
  );
};

export default ActivityAddressDisplay;