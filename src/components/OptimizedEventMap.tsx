import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { loadGoogleMaps } from '@/lib/google-maps';
import { useOptimizedEventMap, type MapBounds, type OptimizedEvent } from '@/hooks/useOptimizedEventMap';
import { useUrlMapState } from '@/hooks/useUrlMapState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { MapPin, Users, Calendar, Euro, RotateCcw, ZoomIn, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface OptimizedEventMapProps {
  filters?: {
    event_type?: string;
    location_city?: string;
    is_paid?: boolean;
  };
  onEventClick?: (eventId: string) => void;
  height?: string;
  className?: string;
  initialCenter?: { lat: number; lng: number };
  initialZoom?: number;
}

interface MarkerCluster {
  marker: google.maps.Marker;
  events: OptimizedEvent[];
  position: { lat: number; lng: number };
}

const OptimizedEventMap: React.FC<OptimizedEventMapProps> = ({
  filters = {},
  onEventClick,
  height = '600px',
  className = '',
  initialCenter = { lat: 45.4642, lng: 9.1900 }, // Milano
  initialZoom = 11
}) => {
  // Refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<Map<string, google.maps.Marker>>(new Map());
  const clustersRef = useRef<MarkerCluster[]>([]);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const viewportRef = useRef<{ bounds: MapBounds; zoom: number } | null>(null);

  // State
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [visibleMarkers, setVisibleMarkers] = useState<Set<string>>(new Set());

  // Hooks
  const { urlState, updateMapPosition, updateFilters } = useUrlMapState();
  
  const {
    events,
    loading,
    error,
    totalCount,
    updateMapBounds,
    refreshEvents,
    isClusteringEnabled,
    shouldShowZoomMessage
  } = useOptimizedEventMap({
    initialZoom: urlState.zoom || initialZoom,
    maxEvents: 1000,
    debounceMs: 300,
    enableRealtime: true,
    filters
  });

  // Create marker icon based on event type and cluster
  const createMarkerIcon = useCallback((event: OptimizedEvent, isCluster = false): google.maps.Icon => {
    const baseSize = isCluster ? 40 : 32;
    const color = event.is_paid ? '#10b981' : '#3b82f6'; // Green for paid, blue for free
    
    const svgIcon = `
      <svg width="${baseSize}" height="${baseSize}" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <circle cx="16" cy="16" r="14" fill="${color}" stroke="white" stroke-width="2"/>
        ${isCluster ? 
          `<text x="16" y="20" text-anchor="middle" fill="white" font-size="12" font-weight="bold">${event.cluster_count}</text>` :
          `<circle cx="16" cy="16" r="4" fill="white"/>`
        }
      </svg>
    `;

    return {
      url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svgIcon)}`,
      size: new google.maps.Size(baseSize, baseSize),
      scaledSize: new google.maps.Size(baseSize, baseSize),
      anchor: new google.maps.Point(baseSize / 2, baseSize / 2)
    };
  }, []);

  // Create info window content
  const createInfoWindowContent = useCallback((event: OptimizedEvent): string => {
    const formatDate = (dateString: string) => {
      const date = new Date(dateString);
      return date.toLocaleDateString('it-IT', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    const isCluster = event.cluster_count > 1;

    return `
      <div class="p-4 max-w-sm">
        ${event.cover_image_url ? 
          `<img src="${event.cover_image_url}" alt="${event.title}" class="w-full h-32 object-cover rounded-lg mb-3"/>` : 
          ''
        }
        <h3 class="font-semibold text-lg mb-2">${event.title}</h3>
        ${isCluster ? 
          `<p class="text-sm text-gray-600 mb-2">📍 ${event.cluster_count} eventi in questa area</p>` : 
          ''
        }
        <div class="space-y-2 text-sm">
          <div class="flex items-center gap-2">
            <span>📅</span>
            <span>${formatDate(event.start_date)}</span>
          </div>
          <div class="flex items-center gap-2">
            <span>📍</span>
            <span>${event.location_name}</span>
          </div>
          <div class="flex items-center gap-2">
            <span>👤</span>
            <span>${event.organizer_display_name}</span>
          </div>
          ${event.participant_count > 0 ? 
            `<div class="flex items-center gap-2">
              <span>👥</span>
              <span>${event.participant_count} partecipant${event.participant_count === 1 ? 'e' : 'i'}</span>
            </div>` : 
            ''
          }
          ${event.is_paid && event.ticket_price ? 
            `<div class="flex items-center gap-2">
              <span>💰</span>
              <span>€${event.ticket_price}</span>
            </div>` : 
            event.is_paid ? 
              `<div class="flex items-center gap-2">
                <span>💰</span>
                <span>A pagamento</span>
              </div>` : 
              `<div class="flex items-center gap-2">
                <span>🆓</span>
                <span>Gratuito</span>
              </div>`
          }
        </div>
        <div class="mt-4">
          <button 
            onclick="window.parent.postMessage({type: 'eventClick', eventId: '${event.id}'}, '*')"
            class="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            ${isCluster ? 'Vedi Eventi' : 'Dettagli Evento'}
          </button>
        </div>
      </div>
    `;
  }, []);

  // Clear all markers from map
  const clearMarkers = useCallback(() => {
    markersRef.current.forEach(marker => {
      marker.setMap(null);
    });
    markersRef.current.clear();
    
    clustersRef.current.forEach(cluster => {
      cluster.marker.setMap(null);
    });
    clustersRef.current = [];
    
    setVisibleMarkers(new Set());
  }, []);

  // Virtualization: only show markers in viewport
  const updateVisibleMarkers = useCallback(() => {
    if (!mapRef.current) return;

    const bounds = mapRef.current.getBounds();
    if (!bounds) return;

    const visible = new Set<string>();
    
    events.forEach(event => {
      const position = new google.maps.LatLng(event.lat, event.lng);
      if (bounds.contains(position)) {
        visible.add(event.id);
      }
    });

    setVisibleMarkers(visible);
  }, [events]);

  // Update markers on map
  const updateMarkers = useCallback(() => {
    if (!mapRef.current || !window.google) return;

    console.log(`🗺️ Updating ${events.length} markers (clustering: ${isClusteringEnabled})`);
    
    // Clear existing markers
    clearMarkers();

    // Filter visible events for performance
    const visibleEvents = events.filter(event => visibleMarkers.has(event.id));

    if (isClusteringEnabled) {
      // Show clusters for zoom levels < 12
      const clusterGroups = new Map<string, OptimizedEvent[]>();
      
      events.forEach(event => {
        const clusterKey = `${Math.round(event.lat * 100) / 100}_${Math.round(event.lng * 100) / 100}`;
        if (!clusterGroups.has(clusterKey)) {
          clusterGroups.set(clusterKey, []);
        }
        clusterGroups.get(clusterKey)!.push(event);
      });

      clusterGroups.forEach((groupEvents, clusterKey) => {
        const representativeEvent = groupEvents[0];
        const clusterEvent = {
          ...representativeEvent,
          cluster_count: groupEvents.length
        };

        const marker = new google.maps.Marker({
          position: { lat: representativeEvent.lat, lng: representativeEvent.lng },
          map: mapRef.current,
          icon: createMarkerIcon(clusterEvent, true),
          title: `${groupEvents.length} eventi in questa area`,
          optimized: true
        });

        marker.addListener('click', () => {
          if (infoWindowRef.current) {
            infoWindowRef.current.close();
          }
          
          infoWindowRef.current = new google.maps.InfoWindow({
            content: createInfoWindowContent(clusterEvent)
          });
          
          infoWindowRef.current.open(mapRef.current, marker);
        });

        clustersRef.current.push({
          marker,
          events: groupEvents,
          position: { lat: representativeEvent.lat, lng: representativeEvent.lng }
        });
      });

    } else {
      // Show individual markers for zoom levels >= 12
      visibleEvents.forEach(event => {
        const marker = new google.maps.Marker({
          position: { lat: event.lat, lng: event.lng },
          map: mapRef.current,
          icon: createMarkerIcon(event, false),
          title: event.title,
          optimized: true
        });

        marker.addListener('click', () => {
          if (infoWindowRef.current) {
            infoWindowRef.current.close();
          }
          
          infoWindowRef.current = new google.maps.InfoWindow({
            content: createInfoWindowContent(event)
          });
          
          infoWindowRef.current.open(mapRef.current, marker);
        });

        markersRef.current.set(event.id, marker);
      });
    }

  }, [events, isClusteringEnabled, visibleMarkers, createMarkerIcon, createInfoWindowContent, clearMarkers]);

  // Handle map bounds change
  const handleBoundsChanged = useCallback(() => {
    if (!mapRef.current) return;

    const bounds = mapRef.current.getBounds();
    const zoom = mapRef.current.getZoom() || 10;
    const center = mapRef.current.getCenter();

    if (!bounds || !center) return;

    const mapBounds: MapBounds = {
      north: bounds.getNorthEast().lat(),
      south: bounds.getSouthWest().lat(),
      east: bounds.getNorthEast().lng(),
      west: bounds.getSouthWest().lng()
    };

    // Update viewport cache
    viewportRef.current = { bounds: mapBounds, zoom };

    // Update URL state
    updateMapPosition(center.lat(), center.lng(), zoom);

    // Update visible markers
    updateVisibleMarkers();

    // Fetch new events
    updateMapBounds(mapBounds, zoom, { lat: center.lat(), lng: center.lng() });
  }, [updateMapBounds, updateMapPosition, updateVisibleMarkers]);

  // Initialize Google Maps
  const initializeMap = useCallback(async () => {
    if (!mapContainerRef.current) return;

    try {
      console.log('🗺️ Initializing Google Maps...');
      setMapError(null);

      const google = await loadGoogleMaps(['places', 'geometry']);
      
      // Use URL state or props for initial position
      const initialPosition = {
        lat: urlState.lat || initialCenter.lat,
        lng: urlState.lng || initialCenter.lng
      };
      const zoom = urlState.zoom || initialZoom;

      const map = new google.maps.Map(mapContainerRef.current, {
        center: initialPosition,
        zoom: zoom,
        mapTypeId: google.maps.MapTypeId.ROADMAP,
        streetViewControl: false,
        mapTypeControl: false,
        fullscreenControl: false,
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'off' }]
          }
        ]
      });

      mapRef.current = map;

      // Set up event listeners with throttling
      let boundsChangedTimeout: NodeJS.Timeout;
      map.addListener('bounds_changed', () => {
        clearTimeout(boundsChangedTimeout);
        boundsChangedTimeout = setTimeout(handleBoundsChanged, 100);
      });

      // Listen for info window events
      window.addEventListener('message', (event) => {
        if (event.data.type === 'eventClick' && onEventClick) {
          onEventClick(event.data.eventId);
        }
      });

      setIsMapLoaded(true);
      console.log('✅ Google Maps initialized successfully');

      // Trigger initial bounds change
      setTimeout(handleBoundsChanged, 100);

    } catch (error) {
      console.error('❌ Error initializing Google Maps:', error);
      setMapError('Errore nel caricamento della mappa');
      toast.error('Errore nel caricamento della mappa');
    }
  }, [initialCenter, initialZoom, urlState, handleBoundsChanged, onEventClick]);

  // Update markers when events change
  useEffect(() => {
    if (isMapLoaded && events.length > 0) {
      updateMarkers();
    }
  }, [isMapLoaded, events, updateMarkers]);

  // Initialize map on mount
  useEffect(() => {
    initializeMap();
  }, [initializeMap]);

  // Loading skeleton
  if (!isMapLoaded || loading) {
    return (
      <div className={`relative ${className}`} style={{ height }}>
        <Skeleton className="w-full h-full rounded-lg" />
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg">
            <div className="flex items-center gap-3 bg-card p-4 rounded-lg shadow-lg">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              <span className="text-sm font-medium">
                Caricamento eventi in tempo reale...
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Error state
  if (mapError || error) {
    return (
      <Card className={`${className}`} style={{ height }}>
        <CardContent className="flex flex-col items-center justify-center h-full p-6">
          <AlertCircle className="h-12 w-12 text-destructive mb-4" />
          <h3 className="text-lg font-semibold mb-2">Errore nella mappa</h3>
          <p className="text-sm text-muted-foreground text-center mb-4">
            {mapError || error}
          </p>
          <Button onClick={initializeMap} variant="outline">
            <RotateCcw className="h-4 w-4 mr-2" />
            Riprova
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`relative ${className}`} style={{ height }}>
      {/* Map Container */}
      <div 
        ref={mapContainerRef} 
        className="w-full h-full rounded-lg shadow-sm"
        style={{ minHeight: height }}
      />

      {/* Controls Overlay */}
      <div className="absolute top-4 right-4 flex flex-col gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={refreshEvents}
          disabled={loading}
          className="bg-background/90 backdrop-blur-sm"
        >
          <RotateCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {/* Info Overlay */}
      <div className="absolute bottom-4 left-4 flex flex-col gap-2">
        {/* Event Count */}
        <Card className="bg-background/90 backdrop-blur-sm">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-primary" />
              <span className="font-medium">
                {events.length} eventi caricati
                {totalCount > events.length && ` (${totalCount} totali)`}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Clustering Info */}
        {isClusteringEnabled && (
          <Card className="bg-background/90 backdrop-blur-sm">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-sm">
                <ZoomIn className="h-4 w-4 text-secondary" />
                <span>Modalità cluster - zooma per dettagli</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Zoom Warning */}
        {shouldShowZoomMessage && (
          <Card className="bg-warning/90 backdrop-blur-sm border-warning">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-sm">
                <AlertCircle className="h-4 w-4" />
                <span>Troppi eventi - zooma per maggiori dettagli</span>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default OptimizedEventMap;