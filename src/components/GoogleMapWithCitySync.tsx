import { useEffect, useMemo, useState } from 'react';
import GoogleMapWithEventMarkers from './GoogleMapWithEventMarkers';
import { useCitiesAutocomplete, type City } from '@/hooks/useCitiesAutocomplete';
import { useRealtimeEvents } from '@/hooks/useRealtimeEvents';

interface EventMarker {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  event_type: string;
  location_name: string;
  location_city: string;
  location_address?: string;
  location_coordinates?: { lat: number; lng: number };
  is_paid: boolean;
  ticket_price?: number;
  max_participants?: number;
  participant_count?: number;
  organizer_display_name: string;
  organizer_avatar_url?: string;
  cover_image_url?: string;
  event_status: string;
}

interface GoogleMapWithCitySyncProps {
  selectedCity?: City | null;
  onEventClick?: (eventId: string) => void;
  onCityChange?: (city: City | null) => void;
  height?: string;
  className?: string;
  eventTypeFilter?: string;
  paidFilter?: string;
}

export function GoogleMapWithCitySync({
  selectedCity,
  onEventClick,
  onCityChange,
  height = "400px",
  className,
  eventTypeFilter = 'all',
  paidFilter = 'all'
}: GoogleMapWithCitySyncProps) {
  const { getCityBySlug } = useCitiesAutocomplete();
  
  // Get realtime events with filters
  const filters = {
    ...(eventTypeFilter !== 'all' && { event_type: eventTypeFilter }),
    ...(selectedCity && { location_city: selectedCity.name }),
    ...(paidFilter === 'paid' && { is_paid: true }),
    ...(paidFilter === 'free' && { is_paid: false })
  };
  
  const { events, loading } = useRealtimeEvents({ filters });
  
  // Filter events based on selected city and other criteria
  const filteredEvents = useMemo(() => {
    let filtered = events;
    
    // Filter by city if selected
    if (selectedCity) {
      filtered = filtered.filter(event => 
        (event as any).location_city?.toLowerCase().includes(selectedCity.name.toLowerCase())
      );
    }
    
    // Only show future events with coordinates
    filtered = filtered.filter(event => {
      const now = new Date();
      const eventDate = new Date((event as any).start_date);
      return eventDate > now && 
             (event as any).location_coordinates && 
             (event as any).location_coordinates.lat !== 0 && 
             (event as any).location_coordinates.lng !== 0;
    });
    
    return filtered;
  }, [events, selectedCity]);

  const handleLocationSelect = (location: { lat: number; lng: number; address?: string }) => {
    if (location.address && onCityChange) {
      // Try to extract city from address and find matching city
      const addressParts = location.address.split(',');
      const possibleCityName = addressParts[addressParts.length - 2]?.trim() || 
                              addressParts[addressParts.length - 1]?.trim();
      
      if (possibleCityName) {
        console.log('Map clicked, detected possible city:', possibleCityName);
        // You could implement city matching logic here
      }
    }
  };

  if (loading) {
    return (
      <div className={`${className} flex items-center justify-center`} style={{ height }}>
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
          <p className="text-muted-foreground">Caricamento mappa eventi...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <GoogleMapWithEventMarkers 
        events={filteredEvents as any}
        selectedCity={selectedCity}
        onEventClick={onEventClick}
        height={height}
      />
    </div>
  );
}