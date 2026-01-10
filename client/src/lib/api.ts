import type { Address, Booking, Nurse, Profile, InsertAddress, InsertBooking } from '@shared/schema';

const API_BASE = '/api';

export const api = {
  // Profiles
  getProfile: async (id: string): Promise<Profile> => {
    const res = await fetch(`${API_BASE}/profile/${id}`);
    if (!res.ok) throw new Error('Failed to fetch profile');
    return res.json();
  },

  updateProfile: async (id: string, data: Partial<Profile>): Promise<Profile> => {
    const res = await fetch(`${API_BASE}/profile/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update profile');
    return res.json();
  },

  // Addresses
  getUserAddresses: async (userId: string): Promise<Address[]> => {
    const res = await fetch(`${API_BASE}/addresses/${userId}`);
    if (!res.ok) throw new Error('Failed to fetch addresses');
    return res.json();
  },

  createAddress: async (address: InsertAddress): Promise<Address> => {
    const res = await fetch(`${API_BASE}/addresses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(address),
    });
    if (!res.ok) throw new Error('Failed to create address');
    return res.json();
  },

  // Nurses
  getNurses: async (availableOnly = false): Promise<Nurse[]> => {
    const params = availableOnly ? '?available=true' : '';
    const res = await fetch(`${API_BASE}/nurses${params}`);
    if (!res.ok) throw new Error('Failed to fetch nurses');
    return res.json();
  },

  getNurse: async (id: string): Promise<Nurse> => {
    const res = await fetch(`${API_BASE}/nurses/${id}`);
    if (!res.ok) throw new Error('Failed to fetch nurse');
    return res.json();
  },

  // Bookings
  getUserBookings: async (userId: string): Promise<Booking[]> => {
    const res = await fetch(`${API_BASE}/bookings/${userId}`);
    if (!res.ok) throw new Error('Failed to fetch bookings');
    return res.json();
  },

  createBooking: async (booking: InsertBooking): Promise<Booking> => {
    const res = await fetch(`${API_BASE}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(booking),
    });
    if (!res.ok) throw new Error('Failed to create booking');
    return res.json();
  },

  updateBooking: async (id: string, data: Partial<Booking>): Promise<Booking> => {
    const res = await fetch(`${API_BASE}/booking/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update booking');
    return res.json();
  },
};