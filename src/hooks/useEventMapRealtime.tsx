import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useRealtimeEvents } from './useRealtimeEvents';
import { geocodeAddress } from '@/lib/google-maps';

export interface EventMapData {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date?: string;
  location_name: string;
  location_city: string;
  location_address?: string;
  location_coordinates?: { lat: number; lng: number };
  event_type: string;
  is_paid: boolean;
  ticket_price?: number;
  max_participants?: number;
  participant_count?: number;
  organizer_display_name: string;
  organizer_avatar_url?: string;
  cover_image_url?: string;
  event_status: string;
  created_at: string;
}

interface UseEventMapRealtimeOptions {
  filters?: {
    event_type?: string;
    location_city?: string;
    is_paid?: boolean;
  };
  autoGeocode?: boolean;
}

export const useEventMapRealtime = (options: UseEventMapRealtimeOptions = {}) => {
  const { filters = {}, autoGeocode = true } = options;
  const [geocodingEvents, setGeocodingEvents] = useState<Set<string>>(new Set());
  const [geocodingProgress, setGeocodingProgress] = useState(0);
  
  const { events, loading, error } = useRealtimeEvents({ filters });

  // Automatically geocode events that don't have coordinates
  const geocodeEventsWithoutCoordinates = useCallback(async () => {
    if (!autoGeocode || events.length === 0) return;
    
    const eventsToGeocode = events.filter(event => 
      (event as any).location_address && 
      (!(event as any).location_coordinates || 
       ((event as any).location_coordinates.lat === 0 && (event as any).location_coordinates.lng === 0))
    );

    if (eventsToGeocode.length === 0) return;

    // Check if we're already processing any of these events
    const alreadyProcessing = eventsToGeocode.some(event => geocodingEvents.has(event.id));
    if (alreadyProcessing) return;

    console.log(`🗺️ Starting geocoding for ${eventsToGeocode.length} events`);
    setGeocodingProgress(0);
    
    let geocoded = 0;
    const total = eventsToGeocode.length;

    for (const event of eventsToGeocode) {
      setGeocodingEvents(prev => new Set(prev).add(event.id));
      
      try {
        const address = (event as any).location_address || `${(event as any).location_name}, ${(event as any).location_city}, Italy`;
        const coordinates = await geocodeAddress(address);
        
        if (coordinates && coordinates.lat !== 0 && coordinates.lng !== 0) {
          // Update the event in the database with coordinates
          const { error: updateError } = await supabase
            .from('events')
            .update({ 
              location_coordinates: coordinates 
            })
            .eq('id', event.id);
            
          if (updateError) {
            console.error(`Failed to update coordinates for event ${event.id}:`, updateError);
          } else {
            console.log(`✅ Geocoded event ${event.id}: ${address} -> ${coordinates.lat}, ${coordinates.lng}`);
          }
        } else {
          console.warn(`❌ Failed to geocode event ${event.id}: ${address}`);
        }
      } catch (error) {
        console.error(`Error geocoding event ${event.id}:`, error);
      }
      
      geocoded++;
      setGeocodingProgress((geocoded / total) * 100);
      setGeocodingEvents(prev => {
        const newSet = new Set(prev);
        newSet.delete(event.id);
        return newSet;
      });
      
      // Rate limiting - wait between requests
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    console.log(`🎯 Geocoding completed: ${geocoded}/${total} events processed`);
    setGeocodingProgress(100);
    setTimeout(() => setGeocodingProgress(0), 2000);
  }, [events, autoGeocode]); // Removed geocodingEvents from dependencies to prevent infinite loop

  useEffect(() => {
    // Throttle geocoding to prevent excessive API calls
    const timeoutId = setTimeout(() => {
      geocodeEventsWithoutCoordinates();
    }, 1000); // Wait 1 second after events change before geocoding

    return () => clearTimeout(timeoutId);
  }, [geocodeEventsWithoutCoordinates]);

  // Filter events for map display (only show events with valid coordinates)
  const mapEvents = events.filter(event => {
    // Must be a future event
    const now = new Date();
    const eventDate = new Date((event as any).start_date);
    if (eventDate <= now) return false;
    
    // Must have valid coordinates
    if (!(event as any).location_coordinates || 
        (event as any).location_coordinates.lat === 0 || 
        (event as any).location_coordinates.lng === 0) {
      return false;
    }
    
    // Skip online events
    if ((event as any).location_name?.toLowerCase().includes('online')) {
      return false;
    }
    
    return true;
  });

  return {
    events: mapEvents,
    allEvents: events,
    loading,
    error,
    geocodingProgress,
    isGeocodingActive: geocodingEvents.size > 0,
    stats: {
      total: events.length,
      withCoordinates: mapEvents.length,
      needsGeocoding: events.filter(e => 
        !(e as any).location_coordinates || 
        ((e as any).location_coordinates.lat === 0 && (e as any).location_coordinates.lng === 0)
      ).length
    }
  };
};