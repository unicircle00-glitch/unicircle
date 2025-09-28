import { useRef, useEffect, useState, useCallback } from 'react';
import { loadGoogleMaps } from '@/lib/google-maps';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AlertCircle, RotateCcw, Loader2 } from 'lucide-react';
import MapEventsSkeleton from './MapEventsSkeleton';
import { useOptimizedEventMap } from '@/hooks/useOptimizedEventMap';

interface DebugHighPerformanceEventMapProps {
  height?: string;
  className?: string;
  filters?: {
    event_type?: string;
    location_city?: string;
    is_paid?: boolean;
  };
}

const DebugHighPerformanceEventMap: React.FC<DebugHighPerformanceEventMapProps> = ({
  height = '600px',
  className = '',
  filters = {}
}) => {
  console.log('🔍 DEBUG: Component rendering');

  // Simple state management
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [debugLog, setDebugLog] = useState<string[]>([]);

  // Refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);

  // Events data with optimizations
  const {
    events,
    loading: eventsLoading,
    error: eventsError,
    totalCount,
    updateMapBounds,
    refreshEvents
  } = useOptimizedEventMap({
    initialZoom: 11,
    maxEvents: 1000,
    debounceMs: 300,
    enableRealtime: true,
    filters
  });

  // Add debug log function
  const addDebugLog = useCallback((message: string) => {
    console.log(`🔍 DEBUG: ${message}`);
    setDebugLog(prev => [...prev.slice(-4), `${new Date().toISOString().split('T')[1].split('.')[0]}: ${message}`]);
  }, []);

  // Simple initialization function
  const initializeMap = useCallback(async () => {
    if (!mapContainerRef.current) {
      addDebugLog('Container not found');
      return;
    }

    if (isMapLoaded) {
      addDebugLog('Map already loaded');
      return;
    }

    addDebugLog('Starting map initialization');

    try {
      setMapError(null);
      addDebugLog('Loading Google Maps API');
      
      const google = await loadGoogleMaps(['places']);
      addDebugLog('Google Maps API loaded successfully');

      const map = new google.maps.Map(mapContainerRef.current, {
        center: { lat: 45.4642, lng: 9.1900 },
        zoom: 11,
        mapTypeId: google.maps.MapTypeId.ROADMAP
      });

      // Store map instance
      mapInstanceRef.current = map;
      
      // Add bounds change listener
      map.addListener('bounds_changed', () => {
        const bounds = map.getBounds();
        if (bounds) {
          const ne = bounds.getNorthEast();
          const sw = bounds.getSouthWest();
          updateMapBounds({
            north: ne.lat(),
            south: sw.lat(),
            east: ne.lng(),
            west: sw.lng()
          }, map.getZoom() || 11);
          addDebugLog(`Map bounds updated: zoom ${map.getZoom()}`);
        }
      });

      addDebugLog('Map instance created');
      setIsMapLoaded(true);
      addDebugLog('Map initialization completed');

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      addDebugLog(`Map initialization failed: ${errorMessage}`);
      setMapError(errorMessage);
    }
  }, [isMapLoaded, addDebugLog, updateMapBounds]);

  // Update markers when events change
  const updateMarkers = useCallback(() => {
    if (!mapInstanceRef.current || !isMapLoaded) return;

    addDebugLog(`Updating markers: ${events.length} events`);

    // Clear existing markers
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];

    // Add new markers
    events.forEach(event => {
      if (event.lat && event.lng) {
        const marker = new google.maps.Marker({
          position: { lat: Number(event.lat), lng: Number(event.lng) },
          map: mapInstanceRef.current,
          title: event.title
        });
        
        markersRef.current.push(marker);
      }
    });

    addDebugLog(`Created ${markersRef.current.length} markers`);
  }, [events, isMapLoaded, addDebugLog]);

  // Update markers when events change
  useEffect(() => {
    if (isMapLoaded && events.length > 0) {
      updateMarkers();
    }
  }, [isMapLoaded, events, updateMarkers]);

  if (mapError) {
    return (
      <Card className={className} style={{ height }}>
        <CardContent className="flex flex-col items-center justify-center h-full p-6">
          <AlertCircle className="h-12 w-12 text-destructive mb-4" />
          <h3 className="text-lg font-semibold mb-2">Errore Debug Mappa</h3>
          <p className="text-sm text-muted-foreground text-center mb-4">
            {mapError}
          </p>
          <div className="w-full max-w-md">
            <h4 className="font-semibold mb-2">Debug Log:</h4>
            <div className="text-xs space-y-1 max-h-32 overflow-y-auto">
              {debugLog.map((log, index) => (
                <div key={index} className="font-mono">{log}</div>
              ))}
            </div>
            <div className="mt-2 text-xs">
              <div>Eventi caricati: {events.length}</div>
              <div>Loading: {eventsLoading ? 'Sì' : 'No'}</div>
              {eventsError && <div className="text-red-600">Errore eventi: {eventsError}</div>}
            </div>
          </div>
          <Button onClick={() => {
            setMapError(null);
            setIsMapLoaded(false);
            initializeMap();
          }} variant="outline" size="sm" className="mt-4">
            <RotateCcw className="h-4 w-4 mr-2" />
            Riprova
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`relative ${className}`} style={{ height }}>
      {/* Map container - always rendered */}
      <div 
        ref={mapContainerRef} 
        className="w-full h-full rounded-lg shadow-lg border"
        style={{ minHeight: height }}
      />
      
      {/* Loading overlay when not loaded */}
      {!isMapLoaded && (
        <>
          <div className="absolute inset-0">
            <MapEventsSkeleton height={height} className={className} />
          </div>
          
          {/* Debug overlay */}
          <div className="absolute top-4 left-4 z-20">
            <Card className="bg-background/95 backdrop-blur-sm shadow-md">
              <CardContent className="p-3">
                <div className="text-xs space-y-1">
                  <div className="font-semibold mb-2">Debug Status:</div>
                  {debugLog.slice(-3).map((log, index) => (
                    <div key={index} className="font-mono text-xs">{log}</div>
                  ))}
                  <div className="flex items-center gap-2 mt-2">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span className="text-xs">Initializing...</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Success indicator */}
      {isMapLoaded && (
        <>
          <div className="absolute top-4 right-4 z-20">
            <Card className="bg-green-50/95 backdrop-blur-sm shadow-md border-green-200">
              <CardContent className="p-3">
                <div className="text-xs text-green-800 font-medium">
                  ✅ Debug: Mappa caricata!
                  <div className="mt-1">Eventi: {events.length}/{totalCount}</div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Debug log overlay */}
          <div className="absolute bottom-4 left-4 z-20">
            <Card className="bg-background/95 backdrop-blur-sm shadow-md">
              <CardContent className="p-3">
                <div className="text-xs space-y-1 max-h-24 overflow-y-auto">
                  <div className="font-semibold mb-1">Debug Log:</div>
                  {debugLog.slice(-4).map((log, index) => (
                    <div key={index} className="font-mono text-xs">{log}</div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default DebugHighPerformanceEventMap;