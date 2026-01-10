import { useState, useCallback, useRef, useEffect } from 'react';
import Map, { Marker, NavigationControl, GeolocateControl, MapLayerMouseEvent, MarkerDragEvent, GeolocateResultEvent } from 'react-map-gl/mapbox';
import { Search, MapPin, Loader2, Navigation } from 'lucide-react';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Card } from './ui/card';
import 'mapbox-gl/dist/mapbox-gl.css';

interface MapAddressPickerProps {
  onLocationSelect: (location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
    state: string;
    pincode: string;
  }) => void;
  initialLat?: number;
  initialLng?: number;
}

interface GeocodingFeature {
  place_name: string;
  center: [number, number];
  context?: Array<{ id: string; text: string }>;
  properties?: {
    address?: string;
  };
  text: string;
}

const MAPBOX_TOKEN = (import.meta.env.VITE_MAPBOX_TOKEN as string) || '';
const DEFAULT_CENTER = { lat: 28.6139, lng: 77.2090 }; // Delhi

export function MapAddressPicker({ onLocationSelect, initialLat, initialLng }: MapAddressPickerProps) {
  const [viewport, setViewport] = useState({
    latitude: initialLat || DEFAULT_CENTER.lat,
    longitude: initialLng || DEFAULT_CENTER.lng,
    zoom: 14,
  });
  
  const [markerPosition, setMarkerPosition] = useState({
    latitude: initialLat || DEFAULT_CENTER.lat,
    longitude: initialLng || DEFAULT_CENTER.lng,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodingFeature[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout>();

  // Search for addresses using Mapbox Geocoding API
  const searchAddress = useCallback(async (query: string) => {
    if (!query.trim() || !MAPBOX_TOKEN) return;

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?` +
        `access_token=${MAPBOX_TOKEN}&` +
        `country=IN&` +
        `limit=5&` +
        `autocomplete=true`
      );
      const data = await response.json();
      setSearchResults(data.features || []);
    } catch (error) {
      console.error('Geocoding error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Debounced search
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.length > 2) {
      searchTimeoutRef.current = setTimeout(() => {
        searchAddress(searchQuery);
      }, 300);
    } else {
      setSearchResults([]);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, searchAddress]);

  // Reverse geocoding to get address from coordinates
  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    if (!MAPBOX_TOKEN) return;

    setIsReverseGeocoding(true);
    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?` +
        `access_token=${MAPBOX_TOKEN}&` +
        `country=IN`
      );
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        const context = feature.context || [];
        
        // Extract address components
        const cityObj = context.find((c: any) => c.id.startsWith('place'));
        const stateObj = context.find((c: any) => c.id.startsWith('region'));
        const postcodeObj = context.find((c: any) => c.id.startsWith('postcode'));
        
        onLocationSelect({
          lat,
          lng,
          address: feature.place_name,
          city: cityObj?.text || '',
          state: stateObj?.text || '',
          pincode: postcodeObj?.text || '',
        });
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error);
    } finally {
      setIsReverseGeocoding(false);
    }
  }, [onLocationSelect]);

  // Handle search result selection
  const handleSelectResult = (result: GeocodingFeature) => {
    const [lng, lat] = result.center;
    setViewport({
      latitude: lat,
      longitude: lng,
      zoom: 16,
    });
    setMarkerPosition({ latitude: lat, longitude: lng });
    setSearchQuery('');
    setSearchResults([]);
    reverseGeocode(lat, lng);
  };

  // Handle map click to place marker
  const handleMapClick = useCallback((event: MapLayerMouseEvent) => {
    const { lngLat } = event;
    setMarkerPosition({
      latitude: lngLat.lat,
      longitude: lngLat.lng,
    });
    reverseGeocode(lngLat.lat, lngLat.lng);
  }, [reverseGeocode]);

  // Handle marker drag
  const handleMarkerDrag = useCallback((event: MarkerDragEvent) => {
    const { lngLat } = event;
    setMarkerPosition({
      latitude: lngLat.lat,
      longitude: lngLat.lng,
    });
  }, []);

  const handleMarkerDragEnd = useCallback((event: MarkerDragEvent) => {
    const { lngLat } = event;
    reverseGeocode(lngLat.lat, lngLat.lng);
  }, [reverseGeocode]);

  if (!MAPBOX_TOKEN) {
    return (
      <Card className="p-6 text-center">
        <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-600">Map functionality requires a Mapbox token.</p>
        <p className="text-sm text-gray-500 mt-2">Please add VITE_MAPBOX_TOKEN to environment variables.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          type="text"
          placeholder="Search for an address..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
          data-testid="input-map-search"
        />
        {isSearching && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-gray-400" />
        )}
        
        {/* Search Results Dropdown */}
        {searchResults.length > 0 && (
          <Card className="absolute top-full mt-1 w-full z-10 max-h-60 overflow-y-auto">
            {searchResults.map((result, index) => (
              <button
                key={index}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b last:border-b-0 transition-colors"
                onClick={() => handleSelectResult(result)}
                data-testid={`search-result-${index}`}
              >
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{result.text}</p>
                    <p className="text-xs text-gray-500 truncate">{result.place_name}</p>
                  </div>
                </div>
              </button>
            ))}
          </Card>
        )}
      </div>

      {/* Map */}
      <div className="relative rounded-lg overflow-hidden border border-gray-200" style={{ height: '400px' }}>
        <Map
          {...viewport}
          onMove={(evt: any) => setViewport(evt.viewState)}
          onClick={handleMapClick}
          mapboxAccessToken={MAPBOX_TOKEN}
          mapStyle="mapbox://styles/mapbox/streets-v12"
          style={{ width: '100%', height: '100%' }}
        >
          <NavigationControl position="top-right" />
          <GeolocateControl
            position="top-right"
            trackUserLocation
            onGeolocate={(e: GeolocateResultEvent) => {
              const { latitude, longitude } = e.coords;
              setMarkerPosition({ latitude, longitude });
              reverseGeocode(latitude, longitude);
            }}
          />
          
          <Marker
            latitude={markerPosition.latitude}
            longitude={markerPosition.longitude}
            draggable
            onDrag={handleMarkerDrag}
            onDragEnd={handleMarkerDragEnd}
          >
            <div className="relative">
              <MapPin className="w-8 h-8 text-red-500 fill-red-500/20 drop-shadow-lg" />
            </div>
          </Marker>
        </Map>

        {isReverseGeocoding && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Fetching address...</span>
          </div>
        )}
      </div>

      <div className="text-sm text-gray-500 flex items-start gap-2">
        <Navigation className="w-4 h-4 mt-0.5 flex-shrink-0" />
        <p>
          Search for a location, click on the map, or drag the marker to pin your exact address.
          The address details will be auto-filled below.
        </p>
      </div>
    </div>
  );
}
