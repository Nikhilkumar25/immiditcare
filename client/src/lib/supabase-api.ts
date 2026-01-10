import { supabase } from './supabase';
import type { Booking, Nurse, Profile, Address } from '@shared/schema';

// Helper to convert camelCase to snake_case for Supabase
function toSnakeCase(obj: any): any {
  const result: any = {};
  for (const key in obj) {
    const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
    result[snakeKey] = obj[key];
  }
  return result;
}

// Helper to convert snake_case to camelCase from Supabase
function toCamelCase(obj: any): any {
  const result: any = {};
  for (const key in obj) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    result[camelKey] = obj[key];
  }
  return result;
}

// Transform Supabase address to frontend Address format
function transformAddress(data: any): any {
  const camelData = toCamelCase(data);
  return {
    ...camelData,
    full: camelData.line1 || camelData.full || '',
    latitude: camelData.lat?.toString() || camelData.latitude || null,
    longitude: camelData.lng?.toString() || camelData.longitude || null,
  };
}

export const supabaseApi = {
  // Profiles
  getProfile: async (id: string): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return toCamelCase(data);
  },

  // Addresses - using backend API
  getUserAddresses: async (userId: string): Promise<Address[]> => {
    const response = await fetch(`/api/addresses/${userId}`);
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to fetch addresses');
    }
    const data = await response.json();
    return (data || []).map(transformAddress);
  },

  createAddress: async (address: Partial<Address>): Promise<Address> => {
    const response = await fetch('/api/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(address),
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to create address');
    }
    const data = await response.json();
    return transformAddress(data);
  },

  updateAddress: async (id: string, updates: Partial<Address>): Promise<Address> => {
    const response = await fetch(`/api/addresses/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to update address');
    }
    const data = await response.json();
    return transformAddress(data);
  },

  deleteAddress: async (id: string): Promise<void> => {
    const response = await fetch(`/api/addresses/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to delete address');
    }
  },

  // Bookings
  getUserBookings: async (userId: string): Promise<Booking[]> => {
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('user_id', userId)
      .order('scheduled_date', { ascending: false });
    
    if (error) throw error;
    return (data || []).map(toCamelCase);
  },

  getAllBookings: async (): Promise<Booking[]> => {
    const response = await fetch('/api/admin/bookings');
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to fetch bookings');
    }
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  createBooking: async (booking: Partial<Booking>): Promise<Booking> => {
    const snakeBooking = toSnakeCase(booking);
    const { data, error } = await supabase
      .from('bookings')
      .insert(snakeBooking)
      .select()
      .single();
    
    if (error) throw error;
    return toCamelCase(data);
  },

  updateBooking: async (id: string, updates: Partial<Booking>): Promise<Booking> => {
    const snakeUpdates = toSnakeCase(updates);
    const { data, error } = await supabase
      .from('bookings')
      .update(snakeUpdates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return toCamelCase(data);
  },

  updateBookingStatus: async (id: string, status: string): Promise<Booking> => {
    const response = await fetch(`/api/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to update booking');
    }
    const data = await response.json();
    return toCamelCase(data);
  },

  // Nurses
  getNurses: async (availableOnly = false): Promise<Nurse[]> => {
    let query = supabase.from('nurses').select('*');
    
    if (availableOnly) {
      query = query.eq('available', true);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    return (data || []).map(toCamelCase);
  },

  getNurse: async (id: string): Promise<Nurse> => {
    const { data, error } = await supabase
      .from('nurses')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return toCamelCase(data);
  },

  // Admin - All Users
  getAllProfiles: async (): Promise<Profile[]> => {
    const response = await fetch('/api/admin/users');
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to fetch profiles');
    }
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  getAllAddresses: async (): Promise<Address[]> => {
    const response = await fetch('/api/admin/addresses');
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to fetch addresses');
    }
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  getAllNurses: async (): Promise<any[]> => {
    const response = await fetch('/api/admin/nurses');
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to fetch nurses');
    }
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  // Serviceable Areas
  getAllServiceableAreas: async (): Promise<any[]> => {
    const response = await fetch('/api/admin/serviceable-areas');
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to fetch serviceable areas');
    }
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  createServiceableArea: async (areaData: { name: string; geometry: any; city?: string }): Promise<any> => {
    // Call Supabase RPC directly - it handles GeoJSON-to-PostGIS conversion and sets created_by via auth.uid()
    const { data, error } = await supabase.rpc('admin_create_serviceable_area', {
      p_name: areaData.name,
      p_polygon: areaData.geometry,
      p_city: areaData.city || null,
    });
    
    if (error) {
      throw new Error(error.message || 'Failed to create serviceable area');
    }
    
    return data;
  },

  updateServiceableArea: async (id: string, updates: { name?: string; geometry?: any; active?: boolean }): Promise<any> => {
    const response = await fetch(`/api/admin/serviceable-areas/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to update serviceable area');
    }
    const data = await response.json();
    return toCamelCase(data);
  },

  deleteServiceableArea: async (id: string): Promise<void> => {
    const response = await fetch(`/api/admin/serviceable-areas/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to delete serviceable area');
    }
  },

  checkAddressServiceability: async (latitude: string, longitude: string): Promise<{ isServiceable: boolean; area: any }> => {
    const response = await fetch('/api/check-serviceability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ latitude, longitude }),
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to check serviceability');
    }
    return await response.json();
  },
};