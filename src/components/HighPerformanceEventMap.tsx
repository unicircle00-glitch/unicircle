import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import { loadGoogleMaps } from '@/lib/google-maps';
import { useOptimizedEventMap, type MapBounds, type OptimizedEvent } from '@/hooks/useOptimizedEventMap';
import { useUrlMapState } from '@/hooks/useUrlMapState';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Users, Calendar, Euro, RotateCcw, ZoomIn, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface HighPerformanceEventMapProps {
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

const HighPerformanceEventMap: React.FC<HighPerformanceEventMapProps> = ({
  filters = {},
  onEventClick,
  height = '600px',
  className = '',
  initialCenter = { lat: 45.4642, lng: 9.1900 }, // Milano
  initialZoom = 11
}) => {
  console.log('🗺️ HighPerformanceEventMap rendering with props:', { filters, height, className });
  const navigate = useNavigate();

  // State management - simplified and stable
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);

  // Refs for DOM and Google Maps objects
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markerClustererRef = useRef<MarkerClusterer | null>(null);
  const markersMapRef = useRef<Map<string, google.maps.Marker>>(new Map());
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);

  // URL state management
  const { urlState, updateMapPosition } = useUrlMapState();
  
  // Map position from URL or initial values - memoized to prevent re-renders
  const mapCenter = useMemo(() => ({
    lat: urlState.lat || initialCenter.lat,
    lng: urlState.lng || initialCenter.lng
  }), [urlState.lat, urlState.lng, initialCenter.lat, initialCenter.lng]);
  
  const mapZoom = useMemo(() => 
    urlState.zoom || initialZoom, 
    [urlState.zoom, initialZoom]
  );

  // Calculate initial bounds based on center and zoom
  const initialBounds = useMemo(() => {
    const center = mapCenter;
    const zoom = mapZoom;
    
    // Calculate rough bounds based on zoom level (approximation)
    const latRange = 180 / Math.pow(2, zoom);
    const lngRange = 360 / Math.pow(2, zoom);
    
    return {
      north: center.lat + latRange / 2,
      south: center.lat - latRange / 2,
      east: center.lng + lngRange / 2,
      west: center.lng - lngRange / 2
    };
  }, [mapCenter, mapZoom]);

  // Events data with optimizations
  const {
    events,
    previousEvents,
    loading,
    initialLoading,
    error,
    totalCount,
    updateMapBounds,
    refreshEvents,
    isClusteringEnabled,
    shouldShowZoomMessage
  } = useOptimizedEventMap({
    initialBounds,
    initialZoom: mapZoom,
    maxEvents: 1000,
    debounceMs: 100, // Reduced debounce for smoother updates
    enableRealtime: true,
    filters
  });

  // Create optimized marker icon - memoized
  const createMarkerIcon = useCallback((event: OptimizedEvent, isCluster = false): google.maps.Icon => {
    const size = isCluster ? 48 : 36;
    const color = event.is_paid ? '#10b981' : '#3b82f6';
    const textColor = '#ffffff';
    
    const svgIcon = `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
            <dropShadow dx="0" dy="2" stdDeviation="3" flood-color="rgba(0,0,0,0.3)"/>
          </filter>
        </defs>
        <circle cx="${size/2}" cy="${size/2}" r="${size/2-2}" fill="${color}" stroke="white" stroke-width="3" filter="url(#shadow)"/>
        ${isCluster ? 
          `<text x="${size/2}" y="${size/2+4}" text-anchor="middle" fill="${textColor}" font-size="14" font-weight="bold">${event.cluster_count}</text>` :
          `<circle cx="${size/2}" cy="${size/2}" r="6" fill="${textColor}"/>`
        }
        ${event.is_paid ? `<text x="${size/2}" y="${size/2-12}" text-anchor="middle" fill="${textColor}" font-size="10">€</text>` : ''}
      </svg>
    `;

    return {
      url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svgIcon)}`,
      size: new google.maps.Size(size, size),
      scaledSize: new google.maps.Size(size, size),
      anchor: new google.maps.Point(size / 2, size / 2)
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
    const truncateText = (text: string, maxLength: number) => {
      return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
    };

    return `
      <div class="p-4 max-w-sm" style="max-width: 280px;">
        ${event.cover_image_url ? 
          `<div class="mb-3">
            <img src="${event.cover_image_url}" alt="${event.title}" 
                 class="w-full h-32 object-cover rounded-lg shadow-sm" 
                 style="max-height: 128px; object-fit: cover;"/>
          </div>` : 
          ''
        }
        <h3 class="font-semibold text-lg mb-2 text-gray-900">${truncateText(event.title, 50)}</h3>
        ${isCluster ? 
          `<div class="mb-3 p-2 bg-blue-50 rounded-lg border border-blue-200">
            <p class="text-sm text-blue-800 font-medium text-center">
              📍 ${event.cluster_count} eventi in questa area
            </p>
          </div>` : 
          ''
        }
        <div class="space-y-2 text-sm text-gray-600">
          <div class="flex items-center gap-2">
            <span class="text-base">📅</span>
            <span class="font-medium">${formatDate(event.start_date)}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-base">📍</span>
            <span class="font-medium">${truncateText(event.location_name, 35)}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-base">👤</span>
            <span>${event.organizer_display_name}</span>
          </div>
          ${event.participant_count > 0 ? 
            `<div class="flex items-center gap-2">
              <span class="text-base">👥</span>
              <span>${event.participant_count} partecipant${event.participant_count === 1 ? 'e' : 'i'}</span>
            </div>` : 
            ''
          }
          <div class="flex items-center gap-2">
            ${event.is_paid ? 
              `<span class="text-base">💰</span>
              <span class="font-medium text-green-600">
                ${event.ticket_price ? `€${event.ticket_price}` : 'A pagamento'}
              </span>` : 
              `<span class="text-base">🆓</span>
              <span class="font-medium text-blue-600">Gratuito</span>`
            }
          </div>
        </div>
        <div class="mt-4 pt-3 border-t border-gray-200">
          <button 
            onclick="window.handleEventClick('${event.id}')"
            class="w-full text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm hover:shadow-md
                   ${event.is_paid ? 
                     'bg-green-600 hover:bg-green-700' : 
                     'bg-blue-600 hover:bg-blue-700'
                   }"
            style="transition: all 0.2s ease;"
          >
            ${isCluster ? '👀 Esplora Eventi' : '📋 Dettagli Evento'}
          </button>
        </div>
      </div>
    `;
  }, []);

  // Initialize Google Maps - simplified and robust approach
  const initializeMap = useCallback(async () => {
    if (isInitializing || isMapLoaded || !mapContainerRef.current || mapError) {
      console.log('🔄 Map initialization skipped:', { isInitializing, isMapLoaded, hasContainer: !!mapContainerRef.current, mapError });
      return;
    }

    setIsInitializing(true);
    console.log('🗺️ Inizializzazione mappa iniziata');

    try {
      setMapError(null);

      // Load Google Maps API
      console.log('📡 Caricamento Google Maps API...');
      const google = await loadGoogleMaps(['places', 'geometry']);
      console.log('✅ Google Maps API caricata con successo');

      // Get current center and zoom
      const center = {
        lat: urlState.lat || initialCenter.lat,
        lng: urlState.lng || initialCenter.lng
      };
      const zoom = urlState.zoom || initialZoom;

      // Create map instance
      const map = new google.maps.Map(mapContainerRef.current!, {
        center,
        zoom,
        mapTypeId: google.maps.MapTypeId.ROADMAP,
        streetViewControl: false,
        mapTypeControl: true,
        fullscreenControl: true,
        zoomControl: true,
        gestureHandling: 'greedy',
        disableDoubleClickZoom: false,
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'off' }]
          },
          {
            featureType: 'transit',
            stylers: [{ visibility: 'off' }]
          }
        ]
      });

      console.log('🗺️ Istanza mappa creata');

      // Setup bounds change handler with throttling and debouncing for better performance
      let boundsTimeout: NodeJS.Timeout;
      let lastBoundsUpdate = 0;
      const THROTTLE_DELAY = 100; // ms
      const DEBOUNCE_DELAY = 500; // ms

      const boundsListener = () => {
        const now = Date.now();
        
        // Throttle rapid calls
        if (now - lastBoundsUpdate < THROTTLE_DELAY) {
          return;
        }
        lastBoundsUpdate = now;

        // Debounce the actual update
        clearTimeout(boundsTimeout);
        boundsTimeout = setTimeout(() => {
          requestAnimationFrame(() => {
            const bounds = map.getBounds();
            const zoom = map.getZoom();
            const center = map.getCenter();

            if (!bounds || !center) return;

            const mapBounds: MapBounds = {
              north: bounds.getNorthEast().lat(),
              south: bounds.getSouthWest().lat(),
              east: bounds.getNorthEast().lng(),
              west: bounds.getSouthWest().lng()
            };

            updateMapBounds(mapBounds, zoom || 10, { 
              lat: center.lat(), 
              lng: center.lng() 
            });
          });
        }, DEBOUNCE_DELAY);
      };

      map.addListener('bounds_changed', boundsListener);

      // Setup global event click handler
      (window as any).handleEventClick = (eventId: string) => {
        if (onEventClick) {
          onEventClick(eventId);
        } else {
          // Fallback to direct navigation
          navigate(`/evento/${eventId}`);
        }
      };

      setMapInstance(map);
      setIsMapLoaded(true);
      console.log('✅ Mappa inizializzata con successo!');

      // Trigger initial load after a short delay
      const initialLoadTimeout = setTimeout(() => {
        const bounds = map.getBounds();
        const center = map.getCenter();
        const zoom = map.getZoom();
        
        if (bounds && center) {
          const mapBounds: MapBounds = {
            north: bounds.getNorthEast().lat(),
            south: bounds.getSouthWest().lat(),
            east: bounds.getNorthEast().lng(),
            west: bounds.getSouthWest().lng()
          };
          
          updateMapBounds(mapBounds, zoom || 10, { 
            lat: center.lat(), 
            lng: center.lng() 
          });
        }
      }, 200);

      // Store cleanup functions
      return () => {
        clearTimeout(boundsTimeout);
        clearTimeout(initialLoadTimeout);
        google.maps.event.clearListeners(map, 'bounds_changed');
        // Clean up global handler
        delete (window as any).handleEventClick;
      };

    } catch (error) {
      console.error('❌ Errore inizializzazione mappa:', error);
      setMapError('Errore nel caricamento della mappa');
      toast.error('Errore nel caricamento della mappa');
    } finally {
      setIsInitializing(false);
    }
  }, [
    isInitializing, 
    isMapLoaded, 
    mapError, 
    updateMapBounds,
    onEventClick,
    urlState.lat, 
    urlState.lng, 
    urlState.zoom,
    initialCenter.lat,
    initialCenter.lng,
    initialZoom
  ]);

  // Clear all markers efficiently
  const clearMarkers = useCallback(() => {
    if (markerClustererRef.current) {
      markerClustererRef.current.clearMarkers();
    }
    
    markersMapRef.current.forEach(marker => {
      marker.setMap(null);
    });
    markersMapRef.current.clear();
  }, []);

  // Update markers with high performance clustering and ultra-smooth animations
  const updateMarkers = useCallback(() => {
    if (!mapInstance || !window.google) {
      return;
    }

    console.log(`📍 Updating markers: ${events.length}`);
    
    // Get existing marker positions for comparison
    const existingMarkers = new Map<string, google.maps.Marker>();
    markersMapRef.current.forEach((marker, eventId) => {
      existingMarkers.set(eventId, marker);
    });

    // Identify which markers to keep, remove, or add
    const markersToKeep = new Set<string>();
    const markersToAdd: OptimizedEvent[] = [];
    const markersToRemove: string[] = [];

    // Check which events still exist
    events.forEach(event => {
      if (existingMarkers.has(event.id)) {
        markersToKeep.add(event.id);
      } else {
        markersToAdd.push(event);
      }
    });

    // Find markers to remove
    existingMarkers.forEach((marker, eventId) => {
      if (!markersToKeep.has(eventId)) {
        markersToRemove.push(eventId);
      }
    });

    // Smoothly remove old markers with fade animation
    markersToRemove.forEach(eventId => {
      const marker = existingMarkers.get(eventId);
      if (marker) {
        // Fade out animation
        marker.setOptions({ opacity: 0.5 });
        setTimeout(() => {
          marker.setMap(null);
          markersMapRef.current.delete(eventId);
        }, 150);
      }
    });

    // Add new markers with staggered fade-in animation
    const allMarkers: google.maps.Marker[] = [];
    
    // Keep existing markers
    markersToKeep.forEach(eventId => {
      const marker = existingMarkers.get(eventId);
      if (marker) {
        allMarkers.push(marker);
      }
    });

    // Add new markers with smooth entrance animation
    markersToAdd.forEach((event, index) => {
      const marker = new google.maps.Marker({
        position: { lat: event.lat, lng: event.lng },
        icon: createMarkerIcon(event, event.cluster_count > 1),
        title: event.cluster_count > 1 ? 
          `${event.cluster_count} eventi in questa area` : 
          event.title,
        optimized: true,
        clickable: true,
        opacity: 0,
        map: mapInstance
      });

      // Smooth fade-in with staggered timing
      setTimeout(() => {
        marker.setOptions({ 
          opacity: 1,
          animation: google.maps.Animation.DROP 
        });
        
        // Remove drop animation after completion
        setTimeout(() => {
          marker.setAnimation(null);
        }, 500);
      }, index * 30);

      // Add click listener with smooth info window
      marker.addListener('click', () => {
        // Subtle bounce animation on click
        marker.setAnimation(google.maps.Animation.BOUNCE);
        setTimeout(() => marker.setAnimation(null), 700);

        if (infoWindowRef.current) {
          infoWindowRef.current.close();
        }
        
        // Create info window with animation class
        infoWindowRef.current = new google.maps.InfoWindow({
          content: `<div class="animate-fade-in">${createInfoWindowContent(event)}</div>`,
          pixelOffset: new google.maps.Size(0, -10),
          disableAutoPan: false
        });
        
        infoWindowRef.current.open(mapInstance, marker);
      });

      allMarkers.push(marker);
      markersMapRef.current.set(event.id, marker);
    });

    // Update clusterer with all markers (keeping + new)
    if (markerClustererRef.current) {
      markerClustererRef.current.clearMarkers();
    }

    markerClustererRef.current = new MarkerClusterer({
      map: mapInstance,
      markers: allMarkers,
      renderer: {
        render: ({ count, position }) => {
          const marker = new google.maps.Marker({
            position,
            icon: {
              url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                <svg width="48" height="48" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
                      <dropShadow dx="0" dy="2" stdDeviation="2" flood-color="rgba(0,0,0,0.2)"/>
                    </filter>
                  </defs>
                  <circle cx="24" cy="24" r="22" fill="#3b82f6" stroke="white" stroke-width="3" filter="url(#shadow)"/>
                  <text x="24" y="28" text-anchor="middle" fill="white" font-size="14" font-weight="bold">${count}</text>
                </svg>
              `)}`,
              scaledSize: new google.maps.Size(48, 48),
              anchor: new google.maps.Point(24, 24)
            },
            opacity: 0.95
          });
          return marker;
        }
      }
    });

    console.log(`✅ Updated markers: ${markersToKeep.size} kept, ${markersToAdd.length} added, ${markersToRemove.length} removed`);
  }, [mapInstance, createMarkerIcon, createInfoWindowContent, events]);

  // Initialize map on mount with cleanup
  useEffect(() => {
    console.log('🚀 Map initialization effect triggered');
    console.log('📊 Current state:', { 
      hasContainer: !!mapContainerRef.current, 
      isMapLoaded, 
      isInitializing, 
      mapError 
    });
    
    if (!mapContainerRef.current || isMapLoaded || isInitializing || mapError) {
      return;
    }

    console.log('🗺️ All checks passed, starting map initialization');
    
    let cleanupFn: (() => void) | undefined;
    
    initializeMap().then((cleanup) => {
      cleanupFn = cleanup;
    }).catch((error) => {
      console.error('❌ Map initialization promise rejected:', error);
      setMapError('Errore durante l\'inizializzazione');
    });
    
    return () => {
      if (cleanupFn) {
        cleanupFn();
      }
    };
    
  }, []); // Empty deps to run only once

  // Update markers when events change - memoized for better performance
  useEffect(() => {
    if (isMapLoaded && mapInstance && events) {
      // Delay marker update to allow map to settle after bounds change
      const timeoutId = setTimeout(() => {
        requestAnimationFrame(() => {
          updateMarkers();
        });
      }, 100);
      
      return () => clearTimeout(timeoutId);
    }
  }, [isMapLoaded, mapInstance, events.length, updateMarkers]);

  // Debug logging
  useEffect(() => {
    console.log('🗺️ HighPerformanceEventMap - Events updated:', {
      eventsCount: events.length,
      loading,
      error,
      filters,
      initialBounds
    });
  }, [events, loading, error, filters, initialBounds]);

  // Show skeleton only during true initialization
  if ((!isMapLoaded && isInitializing) || (!isMapLoaded && !mapError && mapContainerRef.current)) {
    console.log('🔄 Mostrando MapEventsSkeleton - mappa non caricata', { 
      isMapLoaded, 
      isInitializing, 
      mapError,
      hasContainer: !!mapContainerRef.current 
    });
    return (
      <div className={`relative ${className}`} style={{ height }}>
        <div 
          ref={mapContainerRef} 
          className="w-full h-full rounded-lg shadow-lg border bg-muted animate-fade-in"
          style={{ minHeight: height }}
        >
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-4 animate-scale-in">
              <div className="relative">
                <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
                <div className="absolute inset-0 rounded-full border-2 border-primary/20 animate-pulse"></div>
              </div>
              <div className="space-y-2">
                <p className="text-lg font-semibold">Caricamento mappa</p>
                <p className="text-sm text-muted-foreground">
                  {isInitializing ? 'Inizializzazione Google Maps...' : 'Preparazione viewport...'}
                </p>
              </div>
              
              {/* Progress indicators */}
              <div className="mt-6 space-y-2">
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <div className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                    isMapLoaded ? 'bg-green-500' : 'bg-primary animate-pulse'
                  }`}></div>
                  <span>Connessione API</span>
                </div>
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <div className={`w-2 h-2 rounded-full transition-colors duration-300 ${
                    !initialLoading ? 'bg-green-500' : 'bg-secondary animate-pulse delay-100'
                  }`}></div>
                  <span>Caricamento eventi</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (mapError || error) {
    return (
      <Card className={`${className}`} style={{ height }}>
        <CardContent className="flex flex-col items-center justify-center h-full p-6">
          <AlertCircle className="h-12 w-12 text-destructive mb-4" />
          <h3 className="text-lg font-semibold mb-2">Errore nella mappa</h3>
          <p className="text-sm text-muted-foreground text-center mb-4">
            {mapError || error}
          </p>
          <div className="flex gap-2">
            <Button onClick={initializeMap} variant="outline" size="sm">
              <RotateCcw className="h-4 w-4 mr-2" />
              Ricarica Mappa
            </Button>
            <Button onClick={refreshEvents} variant="default" size="sm">
              <Loader2 className="h-4 w-4 mr-2" />
              Aggiorna Eventi
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`relative ${className}`} style={{ height }}>
      {/* Map Container */}
      <div 
        ref={mapContainerRef} 
        className="w-full h-full rounded-lg shadow-lg border"
        style={{ minHeight: height }}
      />

      {/* Loading Overlay with ultra-smooth transitions */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-md rounded-lg z-10 pointer-events-none animate-fade-in">
          <Card className="bg-background/95 shadow-elegant animate-scale-in">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <div className="absolute inset-0 rounded-full border-2 border-primary/20 animate-pulse"></div>
                </div>
                <div className="space-y-1">
                  <span className="text-sm font-medium">Aggiornamento eventi</span>
                  <div className="text-xs text-muted-foreground">
                    Ottimizzazione in corso...
                  </div>
                </div>
              </div>
              
              {/* Subtle progress bar */}
              <div className="mt-3 w-full bg-muted rounded-full h-1">
                <div className="bg-primary h-1 rounded-full animate-pulse" style={{ width: '60%' }}></div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Controls Overlay with hover animations */}
      <div className="absolute top-4 right-4 flex flex-col gap-2 z-20">
        <Button
          size="sm"
          variant="secondary"
          onClick={refreshEvents}
          disabled={loading}
          className="bg-background/95 backdrop-blur-sm shadow-md hover:shadow-lg hover-scale transition-all duration-200"
        >
          <RotateCcw className={`h-4 w-4 transition-transform duration-200 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {/* Info Panel with staggered animations */}
      <div className="absolute bottom-4 left-4 flex flex-col gap-2 z-20 animate-slide-in-left">
      {/* Event Count with smooth counter animation */}
        <Card className="bg-background/95 backdrop-blur-sm shadow-md hover:shadow-lg transition-all duration-300 animate-fade-in">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-primary transition-colors duration-200" />
              <span className="font-medium tabular-nums">
                <span className="inline-block transition-all duration-500 ease-out">
                  {events.length.toLocaleString()}
                </span>{' '}eventi
                {totalCount > events.length && (
                  <span className="text-muted-foreground">
                    {' '}di <span className="tabular-nums">{totalCount.toLocaleString()}</span>
                  </span>
                )}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Clustering Status with conditional animation */}
        {isClusteringEnabled && (
          <Card className="bg-blue-50/95 backdrop-blur-sm shadow-md border-blue-200 animate-slide-in-left" style={{ animationDelay: '100ms' }}>
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-sm text-blue-800">
                <ZoomIn className="h-4 w-4 animate-pulse" />
                <span className="font-medium">Modalità cluster attiva</span>
              </div>
              <p className="text-xs text-blue-600 mt-1">
                Zooma per vedere i singoli eventi
              </p>
            </CardContent>
          </Card>
        )}

        {/* Performance Warning with attention animation */}
        {shouldShowZoomMessage && (
          <Card className="bg-amber-50/95 backdrop-blur-sm shadow-md border-amber-200 animate-scale-in" style={{ animationDelay: '200ms' }}>
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-sm text-amber-800">
                <AlertCircle className="h-4 w-4 animate-bounce" />
                <span className="font-medium">Area molto popolata</span>
              </div>
              <p className="text-xs text-amber-600 mt-1">
                Zooma di più per performance ottimali
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default HighPerformanceEventMap;