'use client';

import { useState, useCallback } from 'react';

export type GeolocationStatus = 'idle' | 'loading' | 'success' | 'denied' | 'error';

export interface GeolocationState {
  status: GeolocationStatus;
  latitude: number | null;
  longitude: number | null;
  error: string | null;
  cityName: string | null;
}

export interface UseGeolocationReturn extends GeolocationState {
  requestLocation: () => void;
  reset: () => void;
}

const CITY_COORDINATES: Record<string, { lat: number; lng: number; name: string }> = {
  mumbai: { lat: 19.076, lng: 72.8777, name: 'Mumbai' },
  delhi: { lat: 28.6139, lng: 77.209, name: 'Delhi' },
  bangalore: { lat: 12.9716, lng: 77.5946, name: 'Bangalore' },
  bengaluru: { lat: 12.9716, lng: 77.5946, name: 'Bangalore' },
  chennai: { lat: 13.0827, lng: 80.2707, name: 'Chennai' },
  kolkata: { lat: 22.5726, lng: 88.3639, name: 'Kolkata' },
  hyderabad: { lat: 17.385, lng: 78.4867, name: 'Hyderabad' },
  pune: { lat: 18.5204, lng: 73.8567, name: 'Pune' },
  jaipur: { lat: 26.9124, lng: 75.7873, name: 'Jaipur' },
  goa: { lat: 15.2993, lng: 74.124, name: 'Goa' },
  udaipur: { lat: 24.5854, lng: 73.7125, name: 'Udaipur' },
  manali: { lat: 32.2396, lng: 77.1887, name: 'Manali' },
  kerala: { lat: 10.8505, lng: 76.2711, name: 'Kerala' },
  agra: { lat: 27.1767, lng: 78.0081, name: 'Agra' },
  varanasi: { lat: 25.3176, lng: 82.9739, name: 'Varanasi' },
  shimla: { lat: 31.1048, lng: 77.1734, name: 'Shimla' },
  darjeeling: { lat: 27.041, lng: 88.2663, name: 'Darjeeling' },
  rishikesh: { lat: 30.0869, lng: 78.2676, name: 'Rishikesh' },
  amritsar: { lat: 31.634, lng: 74.8723, name: 'Amritsar' },
  mysore: { lat: 12.2958, lng: 76.6394, name: 'Mysore' },
  tirupati: { lat: 13.6288, lng: 79.4192, name: 'Tirupati' },
};

function findNearestCity(lat: number, lng: number): string {
  let nearestCity = 'Your Location';
  let minDistance = Infinity;

  for (const [, city] of Object.entries(CITY_COORDINATES)) {
    const distance = Math.sqrt(
      Math.pow(lat - city.lat, 2) + Math.pow(lng - city.lng, 2)
    );

    if (distance < minDistance) {
      minDistance = distance;
      nearestCity = city.name;
    }
  }

  // Only return city name if within ~200km (roughly 2 degrees)
  if (minDistance > 2) {
    return `Near ${nearestCity}`;
  }

  return nearestCity;
}

export function useGeolocation(): UseGeolocationReturn {
  const [state, setState] = useState<GeolocationState>({
    status: 'idle',
    latitude: null,
    longitude: null,
    error: null,
    cityName: null,
  });

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setState({
        status: 'error',
        latitude: null,
        longitude: null,
        error: 'Geolocation is not supported by your browser.',
        cityName: null,
      });
      return;
    }

    setState((prev) => ({ ...prev, status: 'loading', error: null }));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const cityName = findNearestCity(latitude, longitude);

        setState({
          status: 'success',
          latitude,
          longitude,
          error: null,
          cityName,
        });
      },
      (error) => {
        let errorMessage = 'Unable to retrieve location.';
        let status: GeolocationStatus = 'error';

        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied. Please search manually.';
            status = 'denied';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out.';
            break;
        }

        setState({
          status,
          latitude: null,
          longitude: null,
          error: errorMessage,
          cityName: null,
        });
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000, // Cache for 5 minutes
      }
    );
  }, []);

  const reset = useCallback(() => {
    setState({
      status: 'idle',
      latitude: null,
      longitude: null,
      error: null,
      cityName: null,
    });
  }, []);

  return {
    ...state,
    requestLocation,
    reset,
  };
}
