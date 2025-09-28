import { useMemo } from 'react';
import { useRealtimeCities } from './useRealtimeCities';

export interface City {
  id: string;
  name: string;
  region: string;
  slug: string;
  is_active: boolean;
  latitude?: number;
  longitude?: number;
  zoom_level?: number;
}

export function useCitiesAutocomplete() {
  const { cities, loading, error } = useRealtimeCities();

  const activeCities = useMemo(() => 
    cities
      .filter(city => city.is_active)
      .sort((a, b) => a.name.localeCompare(b.name, 'it', { sensitivity: 'base' })),
    [cities]
  );

  const searchCities = useMemo(() => (query: string) => {
    if (!query || query.length < 2) return activeCities; // Mostra tutte le città invece di solo 10
    
    const normalizedQuery = query
      .toLowerCase()
      .replace(/[àáâãäå]/g, 'a')
      .replace(/[èéêë]/g, 'e')
      .replace(/[ìíîï]/g, 'i')
      .replace(/[òóôõö]/g, 'o')
      .replace(/[ùúûü]/g, 'u')
      .replace(/['\u2019]/g, ''); // Handle apostrophes
    
    return activeCities
      .filter(city => {
        const normalizedName = city.name
          .toLowerCase()
          .replace(/[àáâãäå]/g, 'a')
          .replace(/[èéêë]/g, 'e')
          .replace(/[ìíîï]/g, 'i')
          .replace(/[òóôõö]/g, 'o')
          .replace(/[ùúûü]/g, 'u')
          .replace(/['\u2019]/g, '');
        
        return normalizedName.includes(normalizedQuery) || 
               city.slug.includes(normalizedQuery);
      }); // Rimosse le limitazioni slice(0, 10)
  }, [activeCities]);

  const getCityBySlug = useMemo(() => (slug: string) => 
    activeCities.find(city => city.slug === slug), [activeCities]);

  const getCityById = useMemo(() => (id: string) => 
    activeCities.find(city => city.id === id), [activeCities]);

  return {
    cities: activeCities,
    loading,
    error,
    searchCities,
    getCityBySlug,
    getCityById
  };
}