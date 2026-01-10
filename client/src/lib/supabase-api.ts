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

  // Addresses
  getUserAddresses: async (userId: string): Promise<Address[]> => {
    const { data, error } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false });
    
    if (error) throw error;
    return (data || []).map(toCamelCase);
  },

  createAddress: async (address: Partial<Address>): Promise<Address> => {
    const snakeAddress = toSnakeCase(address);
    const { data, error } = await supabase
      .from('addresses')
      .insert(snakeAddress)
      .select()
      .single();
    
    if (error) throw error;
    return toCamelCase(data);
  },

  updateAddress: async (id: string, updates: Partial<Address>): Promise<Address> => {
    const snakeUpdates = toSnakeCase(updates);
    const { data, error } = await supabase
      .from('addresses')
      .update(snakeUpdates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return toCamelCase(data);
  },

  deleteAddress: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('addresses')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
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
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .order('scheduled_date', { ascending: false });
    
    if (error) throw error;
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
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return (data || []).map(toCamelCase);
  },
};