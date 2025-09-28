import React, { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps, geocodeAddress } from '@/lib/google-maps';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { MapPin, Building } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface ActivityLocation {
  id: string;
  activity_name: string;
  address_street?: string;
  address_number?: string;
  address_city?: string;
  display_name?: string;
}

interface LocationDetails {
  address: string;
  locationName: string;
  city: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  placeId?: string;
  addressComponents?: {
    street?: string;
    streetNumber?: string;
    city?: string;
    province?: string;
    country?: string;
    postalCode?: string;
  };
  isValid?: boolean;
  validationErrors?: string[];
}

interface AddressAutocompleteProps {
  value: string;
  onChange: (address: string) => void;
  onLocationNameChange?: (locationName: string) => void;
  onLocationDetailsChange?: (details: LocationDetails) => void;
  placeholder?: string;
  disabled?: boolean;
  locationName?: string;
  enableRealtimeSync?: boolean;
  required?: boolean;
  showValidation?: boolean;
}

export const AddressAutocomplete: React.FC<AddressAutocompleteProps> = ({
  value,
  onChange,
  onLocationNameChange,
  onLocationDetailsChange,
  placeholder = "Inserisci l'indirizzo...",
  disabled = false,
  locationName,
  enableRealtimeSync = true,
  required = false,
  showValidation = false
}) => {
  const [autocompleteService, setAutocompleteService] = useState<google.maps.places.AutocompleteService | null>(null);
  const [placesService, setPlacesService] = useState<google.maps.places.PlacesService | null>(null);
  const [predictions, setPredictions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [activities, setActivities] = useState<ActivityLocation[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isManualInput, setIsManualInput] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [currentLocationDetails, setCurrentLocationDetails] = useState<LocationDetails | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Initialize Google Places API
    const initializeGooglePlaces = async () => {
      try {
        const google = await loadGoogleMaps(['places']);
        
        setAutocompleteService(new google.maps.places.AutocompleteService());
        
        // Create a temporary div for PlacesService
        const mapDiv = document.createElement('div');
        const map = new google.maps.Map(mapDiv);
        setPlacesService(new google.maps.places.PlacesService(map));
      } catch (error) {
        console.error('Error initializing Google Places:', error);
      }
    };

    // Fetch registered activities
    const fetchActivities = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, activity_name, address_street, address_number, address_city, display_name')
          .eq('user_type', 'activity')
          .not('activity_name', 'is', null);

        if (error) throw error;
        setActivities(data || []);
      } catch (error) {
        console.error('Error fetching activities:', error);
      }
    };

    initializeGooglePlaces();
    fetchActivities();
  }, []);


  const handleInputChange = (inputValue: string) => {
    onChange(inputValue);
    
    if (selectedActivityId) {
      // If switching from activity selection, clear it
      setSelectedActivityId(null);
      if (onLocationNameChange) {
        onLocationNameChange('');
      }
    }

    if (inputValue.trim().length > 2) {
      // Search both Google Places and registered activities
      searchAddresses(inputValue);
      setShowSuggestions(true);
    } else {
      setPredictions([]);
      setShowSuggestions(false);
    }
  };

  const searchAddresses = (query: string) => {
    // Search Google Places
    if (autocompleteService) {
      autocompleteService.getPlacePredictions(
        {
          input: query,
          componentRestrictions: { country: 'it' },
          types: ['establishment', 'geocode']
        },
        (results, status) => {
          if (status === google.maps.places.PlacesServiceStatus.OK && results) {
            setPredictions(results);
          } else {
            setPredictions([]);
          }
        }
      );
    }
  };

  const selectGooglePlacePrediction = (prediction: google.maps.places.AutocompletePrediction) => {
    if (placesService) {
        placesService.getDetails(
        {
          placeId: prediction.place_id,
          fields: ['name', 'formatted_address', 'geometry', 'address_components', 'place_id']
        },
        (place, status) => {
          if (status === google.maps.places.PlacesServiceStatus.OK && place) {
            const address = place.formatted_address || prediction.description;
            const locationName = place.name || '';
            
            // Extract address components
            const addressComponents: LocationDetails['addressComponents'] = {};
            let city = '';
            
            if (place.address_components) {
              place.address_components.forEach(component => {
                const types = component.types;
                if (types.includes('street_number')) {
                  addressComponents.streetNumber = component.long_name;
                }
                if (types.includes('route')) {
                  addressComponents.street = component.long_name;
                }
                if (types.includes('locality') || types.includes('administrative_area_level_3')) {
                  addressComponents.city = component.long_name;
                  city = component.long_name;
                }
                if (types.includes('administrative_area_level_2')) {
                  addressComponents.province = component.long_name;
                }
                if (types.includes('country')) {
                  addressComponents.country = component.long_name;
                }
                if (types.includes('postal_code')) {
                  addressComponents.postalCode = component.long_name;
                }
              });
            }

            // Validate address completeness
            const validation = validateAddress(address, addressComponents);
            
            // Create location details object
            const locationDetails: LocationDetails = {
              address,
              locationName,
              city: city || extractCityFromAddress(address),
              coordinates: {
                lat: place.geometry?.location?.lat() || 0,
                lng: place.geometry?.location?.lng() || 0
              },
              placeId: place.place_id,
              addressComponents,
              isValid: validation.isValid,
              validationErrors: validation.errors
            };
            
            setValidationErrors(validation.errors);

            // Update state and notify parent components
            onChange(address);
            if (onLocationNameChange && locationName) {
              onLocationNameChange(locationName);
            }
            if (onLocationDetailsChange && enableRealtimeSync) {
              onLocationDetailsChange(locationDetails);
            }
            
            setCurrentLocationDetails(locationDetails);
          } else {
            onChange(prediction.description);
          }
          setShowSuggestions(false);
          setPredictions([]);
        }
      );
    } else {
      onChange(prediction.description);
      setShowSuggestions(false);
      setPredictions([]);
    }
  };

  const selectActivity = (activity: ActivityLocation) => {
    const fullAddress = [
      activity.address_street,
      activity.address_number,
      activity.address_city
    ].filter(Boolean).join(' ');
    
    const locationName = activity.activity_name || activity.display_name || '';
    
    onChange(fullAddress);
    if (onLocationNameChange) {
      onLocationNameChange(locationName);
    }
    
    // Create location details for activity
    if (onLocationDetailsChange && enableRealtimeSync) {
      // Try to geocode the activity address to get coordinates
      geocodeAddressForActivity(fullAddress, locationName);
    }
    
    setSelectedActivityId(activity.id);
    setShowSuggestions(false);
    setPredictions([]);
  };

  const geocodeAddressForActivity = async (address: string, locationName: string) => {
    try {
      // Use the centralized geocoding function
      const coordinates = await geocodeAddress(address);
      if (coordinates && onLocationDetailsChange) {
        // Validate address for manual input
        const validation = validateAddress(address);
        
        const locationDetails: LocationDetails = {
          address,
          locationName,
          city: extractCityFromAddress(address),
          coordinates,
          placeId: undefined, // We don't have place_id from our geocoder
          isValid: validation.isValid,
          validationErrors: validation.errors
        };
        
        setValidationErrors(validation.errors);
        onLocationDetailsChange(locationDetails);
        setCurrentLocationDetails(locationDetails);
      }
    } catch (error) {
      console.warn('Geocoding failed:', error);
    }
  };

  const extractCityFromAddress = (address: string): string => {
    // Extract city from address string
    const parts = address.split(',');
    if (parts.length >= 2) {
      // Usually the city is the second-to-last or last part
      const cityPart = parts[parts.length - 2]?.trim() || parts[parts.length - 1]?.trim();
      return cityPart || '';
    }
    return '';
  };

  const validateAddress = (address: string, components?: LocationDetails['addressComponents']) => {
    const errors: string[] = [];
    let isValid = true;

    if (!address || address.trim().length < 5) {
      errors.push("Indirizzo troppo corto");
      isValid = false;
    }

    // Check for essential components if available
    if (components) {
      if (!components.street) {
        errors.push("Nome della via mancante");
        isValid = false;
      }
      if (!components.city) {
        errors.push("Città mancante");
        isValid = false;
      }
    } else {
      // Basic validation for manual input
      if (!/\d/.test(address)) {
        errors.push("Numero civico mancante");
        isValid = false;
      }
      if (address.split(',').length < 2) {
        errors.push("Formato indirizzo incompleto (es: Via Roma 12, Milano)");
        isValid = false;
      }
    }

    return { isValid, errors };
  };

  const filteredActivities = activities.filter(activity => {
    const searchTerm = value.toLowerCase();
    return (
      activity.activity_name?.toLowerCase().includes(searchTerm) ||
      activity.display_name?.toLowerCase().includes(searchTerm) ||
      `${activity.address_street} ${activity.address_number} ${activity.address_city}`.toLowerCase().includes(searchTerm)
    );
  });

  const enableManualInput = () => {
    setIsManualInput(true);
    setShowSuggestions(false);
    setPredictions([]);
    if (selectedActivityId) {
      setSelectedActivityId(null);
      if (onLocationNameChange) {
        onLocationNameChange('');
      }
      // Clear location details when switching to manual input
      if (onLocationDetailsChange && enableRealtimeSync) {
        setCurrentLocationDetails(null);
      }
    }
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  // Real-time sync effect for manual input
  useEffect(() => {
    if (isManualInput && value && enableRealtimeSync && value.length > 5) {
      // Debounce geocoding for manual input
      const timer = setTimeout(() => {
        geocodeAddressForActivity(value, locationName || '');
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [value, isManualInput, enableRealtimeSync, locationName]);

  return (
    <div className="relative">
      <div className="flex space-x-2">
        <div className="flex-1 relative">
          <Input
            ref={inputRef}
            value={value}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder={selectedActivityId ? "Indirizzo selezionato dall'attività" : placeholder}
            disabled={disabled || (selectedActivityId !== null && !isManualInput)}
            onFocus={() => {
              if (!isManualInput && value.trim().length > 2) {
                setShowSuggestions(true);
              }
            }}
            onBlur={() => {
              // Delay hiding suggestions to allow clicking
              setTimeout(() => setShowSuggestions(false), 200);
            }}
          />
          
          {/* Suggestions Dropdown */}
          {showSuggestions && (predictions.length > 0 || filteredActivities.length > 0) && (
            <div className="absolute z-50 w-full mt-1 bg-background border border-border rounded-md shadow-lg max-h-60 overflow-y-auto">
              {/* Registered Activities */}
              {filteredActivities.length > 0 && (
                <>
                  <div className="px-3 py-2 text-xs font-medium text-muted-foreground bg-muted/50">
                    Attività Registrate
                  </div>
                  {filteredActivities.map((activity) => (
                    <button
                      key={activity.id}
                      className="w-full px-3 py-2 text-left hover:bg-muted/50 focus:bg-muted/50 focus:outline-none border-b border-border last:border-b-0"
                      onClick={() => selectActivity(activity)}
                      type="button"
                    >
                      <div className="flex items-start space-x-2">
                        <Building className="w-4 h-4 mt-1 text-primary flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">
                            {activity.activity_name || activity.display_name}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {[activity.address_street, activity.address_number, activity.address_city]
                              .filter(Boolean).join(' ')}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </>
              )}
              
              {/* Google Places Predictions */}
              {predictions.length > 0 && (
                <>
                  {filteredActivities.length > 0 && (
                    <div className="px-3 py-2 text-xs font-medium text-muted-foreground bg-muted/50 border-t border-border">
                      Suggerimenti Google Maps
                    </div>
                  )}
                  {predictions.map((prediction) => (
                    <button
                      key={prediction.place_id}
                      className="w-full px-3 py-2 text-left hover:bg-muted/50 focus:bg-muted/50 focus:outline-none border-b border-border last:border-b-0"
                      onClick={() => selectGooglePlacePrediction(prediction)}
                      type="button"
                    >
                      <div className="flex items-start space-x-2">
                        <MapPin className="w-4 h-4 mt-1 text-muted-foreground flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm truncate">{prediction.description}</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
        
        {selectedActivityId && !isManualInput && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={enableManualInput}
            className="whitespace-nowrap"
          >
            Modifica
          </Button>
        )}
      </div>
      
      {selectedActivityId && !isManualInput && (
        <p className="text-xs text-muted-foreground mt-1">
          Indirizzo prelevato dall'attività registrata
        </p>
      )}
      
      {isManualInput && (
        <p className="text-xs text-muted-foreground mt-1">
          Modalità inserimento manuale attiva
        </p>
      )}
      
      {/* Validation errors */}
      {showValidation && validationErrors.length > 0 && (
        <div className="text-xs text-red-600 mt-1 space-y-1">
          {validationErrors.map((error, index) => (
            <div key={index} className="flex items-center gap-1">
              <div className="w-1 h-1 bg-red-500 rounded-full"></div>
              <span>{error}</span>
            </div>
          ))}
        </div>
      )}

      {/* Real-time sync status indicator */}
      {enableRealtimeSync && currentLocationDetails && (
        <div className={`text-xs mt-1 flex items-center gap-1 ${
          currentLocationDetails.isValid ? 'text-green-600' : 'text-orange-600'
        }`}>
          <div className={`w-2 h-2 rounded-full animate-pulse ${
            currentLocationDetails.isValid ? 'bg-green-500' : 'bg-orange-500'
          }`}></div>
          <span>
            {currentLocationDetails.isValid ? 'Sincronizzato' : 'Indirizzo parziale'} con Google Maps
            {currentLocationDetails.city && ` • ${currentLocationDetails.city}`}
            {currentLocationDetails.coordinates.lat !== 0 && 
             ` • ${currentLocationDetails.coordinates.lat.toFixed(4)}, ${currentLocationDetails.coordinates.lng.toFixed(4)}`}
          </span>
        </div>
      )}
    </div>
  );
};

export default AddressAutocomplete;