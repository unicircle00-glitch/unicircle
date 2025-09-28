import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export interface MapUrlState {
  lat?: number;
  lng?: number;
  zoom?: number;
  eventType?: string;
  city?: string;
  isPaid?: boolean;
}

export const useUrlMapState = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [urlState, setUrlState] = useState<MapUrlState>({});

  // Parse URL parameters
  const parseUrlState = useCallback((): MapUrlState => {
    const params = new URLSearchParams(location.search);
    
    return {
      lat: params.get('lat') ? parseFloat(params.get('lat')!) : undefined,
      lng: params.get('lng') ? parseFloat(params.get('lng')!) : undefined,
      zoom: params.get('zoom') ? parseInt(params.get('zoom')!) : undefined,
      eventType: params.get('tipo') || undefined,
      city: params.get('citta') || undefined,
      isPaid: params.get('pagamento') === 'true' ? true : params.get('pagamento') === 'false' ? false : undefined
    };
  }, [location.search]);

  // Update URL with new state
  const updateUrlState = useCallback((newState: Partial<MapUrlState>) => {
    const params = new URLSearchParams(location.search);
    
    // Update or remove parameters
    Object.entries(newState).forEach(([key, value]) => {
      const paramKey = key === 'eventType' ? 'tipo' : 
                       key === 'isPaid' ? 'pagamento' :
                       key === 'city' ? 'citta' : key;
      
      if (value !== undefined && value !== null) {
        params.set(paramKey, value.toString());
      } else {
        params.delete(paramKey);
      }
    });

    // Navigate with new params (replace to avoid history pollution)
    const newSearch = params.toString();
    const newUrl = `${location.pathname}${newSearch ? `?${newSearch}` : ''}`;
    
    navigate(newUrl, { replace: true });
  }, [navigate, location.pathname, location.search]);

  // Update map center and zoom with debouncing to prevent infinite loops
  const updateMapPosition = useCallback((lat: number, lng: number, zoom: number) => {
    // Round values to prevent tiny differences from causing updates
    const roundedLat = Math.round(lat * 10000) / 10000;
    const roundedLng = Math.round(lng * 10000) / 10000;
    const roundedZoom = Math.round(zoom);
    
    // Check if values actually changed significantly
    const currentLat = urlState.lat ? Math.round(urlState.lat * 10000) / 10000 : undefined;
    const currentLng = urlState.lng ? Math.round(urlState.lng * 10000) / 10000 : undefined;
    const currentZoom = urlState.zoom;
    
    if (currentLat === roundedLat && currentLng === roundedLng && currentZoom === roundedZoom) {
      return; // No significant change, don't update
    }
    
    updateUrlState({ 
      lat: roundedLat, 
      lng: roundedLng, 
      zoom: roundedZoom 
    });
  }, [updateUrlState, urlState.lat, urlState.lng, urlState.zoom]);

  // Update filters
  const updateFilters = useCallback((filters: {
    eventType?: string;
    city?: string;
    isPaid?: boolean;
  }) => {
    updateUrlState(filters);
  }, [updateUrlState]);

  // Clear all state
  const clearUrlState = useCallback(() => {
    navigate(location.pathname, { replace: true });
  }, [navigate, location.pathname]);

  // Parse state on location change
  useEffect(() => {
    setUrlState(parseUrlState());
  }, [parseUrlState]);

  return {
    urlState,
    updateMapPosition,
    updateFilters,
    clearUrlState
  };
};