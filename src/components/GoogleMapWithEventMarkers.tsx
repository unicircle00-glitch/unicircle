import React, { useEffect, useRef, useState, useCallback } from 'react';
import { MapPin, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
interface EventData {
  id: string;
  title: string;
  description: string;
  start_date: string;
  location_name: string;
  location_city: string;
  location_coordinates?: {
    lat: number;
    lng: number;
  };
  is_paid: boolean;
  ticket_price?: number;
  participant_count?: number;
  organizer_display_name: string;
  event_status: string;
}
interface GoogleMapWithEventMarkersProps {
  events: EventData[];
  selectedCity?: any;
  onEventClick?: (eventId: string) => void;
  onJoinEvent?: (eventId: string) => void;
  height?: string;
  className?: string;
  highlightedEventId?: string;
}
const GoogleMapWithEventMarkers: React.FC<GoogleMapWithEventMarkersProps> = ({
  events = [],
  height = '500px',
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Check if we have events with coordinates
  const hasValidEvents = events && events.length > 0 && events.some(e => e.location_coordinates?.lat && e.location_coordinates?.lng);
  const loadGoogleMap = useCallback(async () => {
    if (!containerRef.current || !hasValidEvents) return;
    try {
      setHasError(false);
      setErrorMsg('');
      console.log('Loading Google Maps...');

      // Import dependencies
      const [{
        loadGoogleMaps
      }, {
        supabase
      }] = await Promise.all([import('@/lib/google-maps'), import('@/integrations/supabase/client')]);

      // Get API key
      const {
        data,
        error
      } = await supabase.functions.invoke('get-maps-key');
      if (error || !data?.apiKey) {
        throw new Error('API key not available');
      }

      // Load Google Maps API
      await loadGoogleMaps(['places']);
      if (!window.google?.maps) {
        throw new Error('Google Maps API not loaded');
      }
      console.log('Creating map...');

      // Create the map
      const map = new window.google.maps.Map(containerRef.current, {
        zoom: 12,
        center: {
          lat: 45.4642,
          lng: 9.1900
        },
        // Milano center
        mapTypeId: window.google.maps.MapTypeId.ROADMAP,
        streetViewControl: false,
        mapTypeControl: false,
        fullscreenControl: false,
        styles: [{
          featureType: 'poi',
          elementType: 'labels',
          stylers: [{
            visibility: 'off'
          }]
        }]
      });
      mapRef.current = map;

      // Add markers for events
      let markersAdded = 0;
      events.forEach(event => {
        if (event.location_coordinates?.lat && event.location_coordinates?.lng) {
          const marker = new window.google.maps.Marker({
            position: {
              lat: Number(event.location_coordinates.lat),
              lng: Number(event.location_coordinates.lng)
            },
            map: map,
            title: event.title,
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: '#3b82f6',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 2
            }
          });

          // Create info window
          const infoContent = `
            <div style="padding: 12px; max-width: 280px;">
              <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 600; color: #1f2937;">
                ${event.title}
              </h3>
              <div style="font-size: 14px; color: #6b7280; margin-bottom: 8px;">
                <div style="margin-bottom: 4px;">📍 ${event.location_name}</div>
                <div style="margin-bottom: 4px;">👥 ${event.participant_count || 0} partecipanti</div>
                <div>${event.is_paid && event.ticket_price ? `💰 €${event.ticket_price}` : '🆓 Gratuito'}</div>
              </div>
              <div style="text-align: center; margin-top: 12px;">
                <a href="/evento/${event.id}" target="_blank" 
                   style="display: inline-block; padding: 8px 16px; background: #3b82f6; color: white; text-decoration: none; border-radius: 6px; font-size: 14px;">
                  Visualizza Evento
                </a>
              </div>
            </div>
          `;
          const infoWindow = new window.google.maps.InfoWindow({
            content: infoContent
          });
          marker.addListener('click', () => {
            infoWindow.open(map, marker);
          });
          markersAdded++;
        }
      });
      console.log(`Map loaded with ${markersAdded} markers`);
      setIsLoaded(true);
    } catch (error) {
      console.error('Map loading failed:', error);
      setHasError(true);
      setErrorMsg(error instanceof Error ? error.message : 'Failed to load map');
    }
  }, [events, hasValidEvents]);
  useEffect(() => {
    // Reset states when events change
    setIsLoaded(false);
    setHasError(false);
    if (!hasValidEvents) {
      return;
    }

    // Load map after a short delay to ensure DOM is ready
    const timer = setTimeout(() => {
      loadGoogleMap();
    }, 500);
    return () => {
      clearTimeout(timer);
      if (mapRef.current) {
        // Clean up existing map
        mapRef.current = null;
      }
    };
  }, [loadGoogleMap]);

  // No events case
  if (!hasValidEvents) {
    return <div className={className}>
        <div style={{
        height,
        width: '100%'
      }} className="rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center">
          <div className="text-center space-y-3">
            <MapPin className="w-12 h-12 mx-auto text-gray-400" />
            <div>
              <p className="text-sm font-medium text-gray-700">Nessun evento da mostrare</p>
              <p className="text-xs text-gray-500 mt-1">I marker appariranno quando ci saranno eventi con posizione</p>
            </div>
          </div>
        </div>
      </div>;
  }

  // Error case
  if (hasError) {
    return <div className={className}>
        <div style={{
        height,
        width: '100%'
      }} className="rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center">
          <div className="text-center space-y-4 p-6">
            <AlertTriangle className="w-12 h-12 mx-auto text-red-500" />
            <div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900">Errore caricamento mappa</h3>
              <p className="text-sm text-gray-600 mb-4">{errorMsg}</p>
              <Button onClick={loadGoogleMap} variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-2" />
                Riprova
              </Button>
            </div>
          </div>
        </div>
      </div>;
  }

  // Loading/Map container
  return <div className={className}>
      <div ref={containerRef} style={{
      height,
      width: '100%'
    }} className="rounded-lg border border-gray-200 overflow-hidden bg-gray-100">
        {!isLoaded}
      </div>
    </div>;
};
export default GoogleMapWithEventMarkers;