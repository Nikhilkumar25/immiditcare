const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';
const RATE_LIMIT_MS = 1100;

let lastRequestTime = 0;
const cache = new Map<string, any>();

async function throttledFetch(url: string): Promise<any> {
  const cached = cache.get(url);
  if (cached) return cached;

  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < RATE_LIMIT_MS) {
    await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_MS - timeSinceLastRequest));
  }
  lastRequestTime = Date.now();

  const response = await fetch(url, {
    headers: {
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`Nominatim API error: ${response.status}`);
  }

  const data = await response.json();
  cache.set(url, data);
  return data;
}

export interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
  address?: {
    road?: string;
    house_number?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
}

export interface ParsedAddress {
  full: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
}

export function parseNominatimResult(result: NominatimResult): ParsedAddress {
  const addr = result.address || {};
  const city = addr.city || addr.town || addr.village || addr.suburb || '';
  const state = addr.state || '';
  const pincode = addr.postcode || '';

  const parts = [];
  if (addr.house_number) parts.push(addr.house_number);
  if (addr.road) parts.push(addr.road);
  if (addr.suburb && addr.suburb !== city) parts.push(addr.suburb);
  if (city) parts.push(city);
  if (state) parts.push(state);
  if (pincode) parts.push(pincode);

  const full = parts.length > 0 ? parts.join(', ') : result.display_name;

  return {
    full,
    city,
    state,
    pincode,
    latitude: parseFloat(result.lat),
    longitude: parseFloat(result.lon)
  };
}

export async function searchAddress(query: string): Promise<ParsedAddress[]> {
  if (!query || query.length < 3) return [];

  const url = `${NOMINATIM_BASE_URL}/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=5`;
  const results: NominatimResult[] = await throttledFetch(url);
  return results.map(parseNominatimResult);
}

export async function reverseGeocode(lat: number, lng: number): Promise<ParsedAddress | null> {
  const roundedLat = Math.round(lat * 10000) / 10000;
  const roundedLng = Math.round(lng * 10000) / 10000;

  const url = `${NOMINATIM_BASE_URL}/reverse?format=json&lat=${roundedLat}&lon=${roundedLng}&addressdetails=1`;

  try {
    const result = await throttledFetch(url);
    if (!result || !result.lat) return null;
    return parseNominatimResult(result as NominatimResult);
  } catch (error) {
    console.error('Reverse geocode error:', error);
    return null;
  }
}
