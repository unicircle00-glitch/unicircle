import { Loader, Libraries } from '@googlemaps/js-api-loader';
import { supabase } from '@/integrations/supabase/client';

let googleMapsLoader: Loader | null = null;
let googleInstance: typeof google | null = null;
let isLoading = false;
let loadPromise: Promise<typeof google> | null = null;

export const getGoogleMapsApiKey = async (): Promise<string> => {
  try {
    const { data, error } = await supabase.functions.invoke('get-maps-key');
    
    if (error) throw error;
    
    return data.apiKey;
  } catch (error) {
    console.error('Error fetching Google Maps API key:', error);
    throw new Error('Failed to load Google Maps API key');
  }
};

export const loadGoogleMaps = async (libraries: Libraries = ['places', 'geometry']): Promise<typeof google> => {
  // If we already have a Google instance, return it
  if (googleInstance) {
    return googleInstance;
  }

  // If we're already loading, wait for the existing promise
  if (isLoading && loadPromise) {
    return loadPromise;
  }

  isLoading = true;

  try {
    console.log('🗺️ Starting Google Maps API loading...');
    const apiKey = await getGoogleMapsApiKey();
    
    if (!apiKey) {
      throw new Error('Google Maps API key is empty or undefined');
    }
    
    console.log('🔑 Google Maps API key obtained successfully');
    
    // Create loader only once
    if (!googleMapsLoader) {
      googleMapsLoader = new Loader({
        apiKey: apiKey,
        version: 'weekly',
        libraries: libraries,
        id: '__googleMapsScriptId' // Unique ID to prevent duplicate loading
      });
    }

    loadPromise = googleMapsLoader.load();
    googleInstance = await loadPromise;
    
    console.log('✅ Google Maps loaded successfully');
    return googleInstance;
  } catch (error) {
    console.error('❌ Error loading Google Maps:', error);
    
    // Reset loading state on error
    isLoading = false;
    loadPromise = null;
    googleMapsLoader = null;
    
    // Throw a more descriptive error
    if (error instanceof Error) {
      throw new Error(`Google Maps loading failed: ${error.message}`);
    } else {
      throw new Error('Google Maps loading failed with unknown error');
    }
  } finally {
    isLoading = false;
  }
};

export const geocodeAddress = async (address: string): Promise<{ lat: number; lng: number } | null> => {
  try {
    const google = await loadGoogleMaps(['places', 'geometry']);
    const geocoder = new google.maps.Geocoder();
    
    return new Promise((resolve) => {
      geocoder.geocode({ address: `${address}, Italy` }, (results, status) => {
        if (status === 'OK' && results && results[0]) {
          const location = results[0].geometry.location;
          resolve({
            lat: location.lat(),
            lng: location.lng()
          });
        } else {
          console.warn(`Geocoding failed for ${address}: ${status}`);
          resolve(null);
        }
      });
    });
  } catch (error) {
    console.error('Error in geocodeAddress:', error);
    return null;
  }
};

export const getGoogleInstance = (): typeof google | null => {
  return googleInstance;
};