/// <reference types="@types/google.maps" />
import React, { useEffect, useRef } from 'react';
import { loadGoogleMaps, geocodeAddress } from '@/lib/google-maps';

interface GoogleMapProps {
  address?: string;
  center?: { lat: number; lng: number };
  zoom?: number;
  height?: string;
  onLocationSelect?: (location: { lat: number; lng: number; address: string }) => void;
  markers?: Array<{ position: { lat: number; lng: number }; title: string; address?: string }>;
}

const GoogleMap: React.FC<GoogleMapProps> = ({
  address,
  center = { lat: 45.4642, lng: 9.1900 }, // Default to Milan
  zoom = 13,
  height = '300px',
  onLocationSelect,
  markers = []
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);

  useEffect(() => {
    const initMap = async () => {
      try {
        const google = await loadGoogleMaps(['places', 'geometry']);
        
        if (!mapRef.current) return;

        // Initialize map
        const map = new google.maps.Map(mapRef.current, {
          center: center,
          zoom: zoom,
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'off' }]
            }
          ]
        });

        mapInstanceRef.current = map;

        // Geocode address if provided
        if (address) {
          const coordinates = await geocodeAddress(address);
          if (coordinates) {
            map.setCenter(coordinates);
            
            new google.maps.Marker({
              position: coordinates,
              map: map,
              title: address,
              icon: {
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                  <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
                    <path d="M16 0C7.163 0 0 7.163 0 16c0 11 16 24 16 24s16-13 16-24c0-8.837-7.163-16-16-16z" fill="#dc2626"/>
                    <circle cx="16" cy="16" r="8" fill="white"/>
                    <circle cx="16" cy="16" r="4" fill="#dc2626"/>
                  </svg>
                `),
                scaledSize: new google.maps.Size(32, 40),
                anchor: new google.maps.Point(16, 40)
              }
            });
          }
        }

        // Add markers
        markers.forEach(marker => {
          new google.maps.Marker({
            position: marker.position,
            map: map,
            title: marker.title,
            icon: {
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
                  <path d="M16 0C7.163 0 0 7.163 0 16c0 11 16 24 16 24s16-13 16-24c0-8.837-7.163-16-16-16z" fill="#2563eb"/>
                  <circle cx="16" cy="16" r="8" fill="white"/>
                  <circle cx="16" cy="16" r="4" fill="#2563eb"/>
                </svg>
              `),
              scaledSize: new google.maps.Size(32, 40),
              anchor: new google.maps.Point(16, 40)
            }
          });
        });

        // Add click listener for location selection
        if (onLocationSelect) {
          map.addListener('click', async (e: google.maps.MapMouseEvent) => {
            if (e.latLng) {
              const geocoder = new google.maps.Geocoder();
              geocoder.geocode(
                { location: e.latLng },
                (results, status) => {
                  if (status === 'OK' && results && results[0]) {
                    onLocationSelect({
                      lat: e.latLng!.lat(),
                      lng: e.latLng!.lng(),
                      address: results[0].formatted_address
                    });
                  }
                }
              );
            }
          });
        }

        console.log('Google Map initialized successfully with', markers.length, 'markers');
      } catch (error) {
        console.error('Error loading Google Maps:', error);
      }
    };

    initMap();
  }, [address, center.lat, center.lng, zoom, onLocationSelect, markers]);


  return (
    <div 
      ref={mapRef} 
      style={{ height, width: '100%' }} 
      className="rounded-lg border border-border"
    />
  );
};

export default GoogleMap;