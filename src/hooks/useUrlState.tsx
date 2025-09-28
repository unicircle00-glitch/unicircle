import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export function useUrlState<T extends Record<string, any>>(
  initialState: T,
  paramPrefix = ''
): [T, (updates: Partial<T>) => void, () => void] {
  const navigate = useNavigate();
  const location = useLocation();
  const [state, setState] = useState<T>(initialState);

  // Parse URL parameters on mount and location change
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const urlState: Partial<T> = {};

    Object.keys(initialState).forEach(key => {
      const paramKey = paramPrefix ? `${paramPrefix}_${key}` : key;
      const value = searchParams.get(paramKey);
      
      if (value !== null) {
        // Parse different value types
        const initialValue = initialState[key as keyof T];
        
        if (Array.isArray(initialValue)) {
          (urlState as any)[key] = value ? value.split(',') : [];
        } else if (typeof initialValue === 'boolean') {
          (urlState as any)[key] = value === 'true';
        } else if (typeof initialValue === 'number') {
          (urlState as any)[key] = parseInt(value);
        } else {
          (urlState as any)[key] = value;
        }
      }
    });

    if (Object.keys(urlState).length > 0) {
      setState(prev => ({ ...prev, ...urlState }));
    }
  }, [location.search, initialState, paramPrefix]);

  // Update URL when state changes
  const updateState = useCallback((updates: Partial<T>) => {
    const newState = { ...state, ...updates };
    setState(newState);

    const searchParams = new URLSearchParams(location.search);
    
    Object.entries(updates).forEach(([key, value]) => {
      const paramKey = paramPrefix ? `${paramPrefix}_${key}` : key;
      
      if (value === undefined || value === null || 
          (Array.isArray(value) && value.length === 0) ||
          value === '' || value === false) {
        searchParams.delete(paramKey);
      } else if (Array.isArray(value)) {
        searchParams.set(paramKey, value.join(','));
      } else {
        searchParams.set(paramKey, String(value));
      }
    });

    const newSearch = searchParams.toString();
    const newUrl = `${location.pathname}${newSearch ? `?${newSearch}` : ''}`;
    
    if (newUrl !== `${location.pathname}${location.search}`) {
      navigate(newUrl, { replace: true });
    }
  }, [state, location, navigate, paramPrefix]);

  // Clear all filters
  const clearState = useCallback(() => {
    setState(initialState);
    navigate(location.pathname, { replace: true });
  }, [initialState, navigate, location.pathname]);

  return [state, updateState, clearState];
}