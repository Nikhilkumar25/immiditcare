import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, Search, Navigation, MapPin } from 'lucide-react';
import { searchAddress, reverseGeocode, type ParsedAddress } from '@/lib/nominatim';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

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

function DraggableMarker({ 
  position, 
  onPositionChange 
}: { 
  position: [number, number]; 
  onPositionChange: (lat: number, lng: number) => void;
}) {
  const markerRef = useRef<L.Marker>(null);

  const eventHandlers = {
    dragend() {
      const marker = markerRef.current;
      if (marker) {
        const { lat, lng } = marker.getLatLng();
        onPositionChange(lat, lng);
      }
    },
  };

  return (
    <Marker
      draggable
      eventHandlers={eventHandlers}
      position={position}
      ref={markerRef}
    />
  );
}

function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function RecenterMap({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  const prevPositionRef = useRef({ lat, lng });
  
  useEffect(() => {
    if (prevPositionRef.current.lat !== lat || prevPositionRef.current.lng !== lng) {
      map.setView([lat, lng], map.getZoom());
      prevPositionRef.current = { lat, lng };
    }
  }, [lat, lng, map]);
  
  return null;
}

const DEFAULT_CENTER = { lat: 28.6139, lng: 77.2090 };

export function MapAddressPicker({ onLocationSelect, initialLat, initialLng }: MapAddressPickerProps) {
  const [markerPosition, setMarkerPosition] = useState<[number, number]>([
    initialLat || DEFAULT_CENTER.lat,
    initialLng || DEFAULT_CENTER.lng
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ParsedAddress[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isGeolocating, setIsGeolocating] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handlePositionChange = useCallback(async (lat: number, lng: number) => {
    setMarkerPosition([lat, lng]);
    setIsReverseGeocoding(true);
    const result = await reverseGeocode(lat, lng);
    setIsReverseGeocoding(false);
    if (result) {
      onLocationSelect({
        lat: result.latitude,
        lng: result.longitude,
        address: result.full,
        city: result.city,
        state: result.state,
        pincode: result.pincode,
      });
    }
  }, [onLocationSelect]);

  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.length > 2) {
      searchTimeoutRef.current = setTimeout(async () => {
        setIsSearching(true);
        const results = await searchAddress(searchQuery);
        setSearchResults(results);
        setIsSearching(false);
      }, 500);
    } else {
      setSearchResults([]);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery]);

  const handleSelectSearchResult = (result: ParsedAddress) => {
    setMarkerPosition([result.latitude, result.longitude]);
    setSearchResults([]);
    setSearchQuery('');
    onLocationSelect({
      lat: result.latitude,
      lng: result.longitude,
      address: result.full,
      city: result.city,
      state: result.state,
      pincode: result.pincode,
    });
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setIsGeolocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setMarkerPosition([latitude, longitude]);
        setIsReverseGeocoding(true);
        const result = await reverseGeocode(latitude, longitude);
        setIsReverseGeocoding(false);
        setIsGeolocating(false);
        if (result) {
          onLocationSelect({
            lat: result.latitude,
            lng: result.longitude,
            address: result.full,
            city: result.city,
            state: result.state,
            pincode: result.pincode,
          });
        }
      },
      (error) => {
        setIsGeolocating(false);
        console.error('Geolocation error:', error);
        alert('Unable to get your location. Please enable location access or search for your address.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    if (initialLat && initialLng) {
      handlePositionChange(initialLat, initialLng);
    }
  }, []);

  return (
    <div className="space-y-3">
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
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
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleGetCurrentLocation}
            disabled={isGeolocating}
            data-testid="btn-current-location"
          >
            {isGeolocating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Navigation className="h-4 w-4" />
            )}
          </Button>
        </div>

        {searchResults.length > 0 && (
          <Card className="absolute top-full mt-1 w-full z-[1000] max-h-60 overflow-y-auto">
            {searchResults.map((result, index) => (
              <button
                key={index}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b last:border-b-0 transition-colors"
                onClick={() => handleSelectSearchResult(result)}
                data-testid={`search-result-${index}`}
              >
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 line-clamp-2">{result.full}</p>
                    {result.city && (
                      <p className="text-xs text-gray-500">
                        {[result.city, result.state, result.pincode].filter(Boolean).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </Card>
        )}
      </div>

      <div className="relative rounded-lg overflow-hidden border border-gray-200" style={{ height: '400px' }}>
        <MapContainer
          center={markerPosition}
          zoom={15}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <DraggableMarker
            position={markerPosition}
            onPositionChange={handlePositionChange}
          />
          <MapClickHandler onMapClick={handlePositionChange} />
          <RecenterMap lat={markerPosition[0]} lng={markerPosition[1]} />
        </MapContainer>
        
        {isReverseGeocoding && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 z-[1000]">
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
