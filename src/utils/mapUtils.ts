// utils/mapUtils.ts
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { createBarikoiClient } from 'barikoiapis';

const apiKey = Constants.expoConfig?.extra?.barikoiApiKey;

// Barikoi API client for search, geocoding, routing
export const barikoiClient = createBarikoiClient({ apiKey });

export const fetchBarikoiMapStyle = async (apiKey: string): Promise<any> => {
  const response = await fetch(
    `https://map.barikoi.com/styles/planet_map_pl/style.json?key=${apiKey}`
  );
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return await response.json();
};

export const useBarikoiMapStyle = () => {
  const [styleJson, setStyleJson] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadStyle = async () => {
      try {
        setLoading(true);
        setError(null);
        const style = await fetchBarikoiMapStyle(apiKey);
        setStyleJson(style);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load map style');
      } finally {
        setLoading(false);
      }
    };
    loadStyle();
  }, [apiKey]);

  return { styleJson, loading, error };
};

// Default coordinates for Bangladesh cities [longitude, latitude]
export const DEFAULT_COORDINATES = {
  DHAKA: [90.364159, 23.823724] as [number, number],
  CHITTAGONG: [91.8317, 22.3569] as [number, number],
  SYLHET: [91.8687, 24.8949] as [number, number],
};
