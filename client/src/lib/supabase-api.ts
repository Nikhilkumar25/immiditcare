import { supabase } from './supabase';
import type {
  Booking, Nurse, Profile, Address, Service,
  BookingActivity, BookingConsumable,
  BookingChecklist, DoctorTask, Consumable, ConsumableTracking,
  BookingCommunication, VitalRecord
} from '@shared/schema';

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
  if (Array.isArray(obj)) {
    return obj.map(v => toCamelCase(v));
  }
  if (obj === null || typeof obj !== 'object' || obj instanceof Date) {
    return obj;
  }
  const result: any = {};
  for (const key in obj) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    result[camelKey] = toCamelCase(obj[key]);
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
  getBooking: async (id: string): Promise<Booking> => {
    const { data, error } = await supabase
      .from('bookings')
      .select('*, nurse:nurses(*)')
      .eq('id', id)
      .single();

    if (error) throw error;
    return toCamelCase(data);
  },
  getUserBookings: async (userId: string): Promise<Booking[]> => {
    const { data, error } = await supabase
      .from('bookings')
      .select('*, nurse:nurses(*)')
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
    // We MUST call the server API to ensure server-side logic (assignments, OTPs, activities) is triggered
    const response = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(booking),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to create booking');
    }

    const data = await response.json();
    return toCamelCase(data);
  },

  updateBooking: async (id: string, updates: Partial<Booking>): Promise<Booking> => {
    const response = await fetch(`/api/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to update booking');
    }

    const data = await response.json();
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

  createInstantBooking: async (data: any): Promise<Booking> => {
    const response = await fetch('/api/bookings/instant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create instant booking');
    }
    const booking = await response.json();
    return toCamelCase(booking);
  },

  cancelBooking: async (bookingId: string, reason?: string): Promise<any> => {
    const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cancellationReason: reason }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to cancel booking');
    }
    return response.json();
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

  async checkServiceAvailability(lat: number, lng: number, serviceId: string): Promise<{
    serviceable: boolean;
    areaId?: string;
    areaName?: string;
    availableProviders?: any[];
    message?: string;
    isImmediate?: boolean;
    immediateCarePriceMultiplier?: number;
  }> {
    const response = await fetch('/api/check-service-availability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lng, serviceId }),
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to check availability');
    }
    return await response.json();
  },

  // Services
  getServices: async (): Promise<Service[]> => {
    const response = await fetch('/api/services');
    if (!response.ok) throw new Error('Failed to fetch services');
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  getService: async (id: string): Promise<Service> => {
    const response = await fetch(`/api/services/${id}`);
    if (!response.ok) throw new Error('Failed to fetch service');
    const data = await response.json();
    return toCamelCase(data);
  },

  // Booking Execution (Phases)
  getBookingPhases: async (bookingId: string): Promise<{ activities: BookingActivity[]; consumables: BookingConsumable[]; vitals: any[] }> => {
    const response = await fetch(`/api/bookings/${bookingId}/phases`);
    if (!response.ok) throw new Error('Failed to fetch phases');
    const data = await response.json();
    return {
      activities: (data.activities || []).map(toCamelCase),
      consumables: (data.consumables || []).map(toCamelCase),
      vitals: (data.vitals || []).map(toCamelCase)
    };
  },

  updateBookingActivity: async (bookingId: string, activityId: string, status: string): Promise<BookingActivity> => {
    const response = await fetch(`/api/bookings/${bookingId}/activities/${activityId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) throw new Error('Failed to update activity');
    const data = await response.json();
    return toCamelCase(data);
  },

  updateBookingConsumable: async (bookingId: string, consumableId: string, status: string, quantity?: number): Promise<BookingConsumable> => {
    const response = await fetch(`/api/bookings/${bookingId}/consumables/${consumableId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, quantity }),
    });
    if (!response.ok) throw new Error('Failed to update consumable');
    const data = await response.json();
    return toCamelCase(data);
  },

  // Payments
  createRazorpayOrder: async (bookingId: string): Promise<any> => {
    const response = await fetch(`/api/bookings/${bookingId}/create-razorpay-order`, {
      method: 'POST'
    });
    if (!response.ok) throw new Error('Failed to create payment order');
    return await response.json();
  },

  verifyPayment: async (bookingId: string, paymentData: any): Promise<any> => {
    const response = await fetch(`/api/bookings/${bookingId}/verify-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(paymentData),
    });
    if (!response.ok) throw new Error('Failed to verify payment');
    return await response.json();
  },

  // New Enhanced APIs
  getBookingChecklists: async (bookingId: string): Promise<BookingChecklist[]> => {
    const response = await fetch(`/api/bookings/${bookingId}/checklists`);
    if (!response.ok) throw new Error('Failed to fetch checklists');
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  updateChecklist: async (checklistId: string, updates: Partial<BookingChecklist>): Promise<BookingChecklist> => {
    const response = await fetch(`/api/checklists/${checklistId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) throw new Error('Failed to update checklist');
    const data = await response.json();
    return toCamelCase(data);
  },

  getDoctorTasks: async (bookingId: string): Promise<DoctorTask[]> => {
    const response = await fetch(`/api/bookings/${bookingId}/doctor-tasks`);
    if (!response.ok) throw new Error('Failed to fetch doctor tasks');
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  requestDoctorConsultation: async (bookingId: string, nurseId: string): Promise<any> => {
    const response = await fetch('/api/doctor-tasks/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId, nurseId }),
    });
    if (!response.ok) throw new Error('Failed to request consultation');
    return response.json();
  },

  createDoctorTask: async (task: Partial<DoctorTask>): Promise<DoctorTask> => {
    const response = await fetch('/api/doctor-tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task),
    });
    if (!response.ok) throw new Error('Failed to create doctor task');
    const data = await response.json();
    return toCamelCase(data);
  },

  updateDoctorTask: async (taskId: string, updates: Partial<DoctorTask>): Promise<DoctorTask> => {
    const response = await fetch(`/api/doctor-tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) throw new Error('Failed to update doctor task');
    const data = await response.json();
    return toCamelCase(data);
  },

  getConsumables: async (): Promise<Consumable[]> => {
    const response = await fetch('/api/consumables');
    if (!response.ok) throw new Error('Failed to fetch consumables');
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  useConsumable: async (trackingData: { serialNumber: string; bookingId: string; nurseId: string; notes?: string }): Promise<ConsumableTracking> => {
    const response = await fetch('/api/consumable-tracking/use', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(trackingData),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to use consumable');
    }
    const data = await response.json();
    return toCamelCase(data);
  },

  verifyOtp: async (bookingId: string, otp: string, type: 'arrival' | 'closing'): Promise<{ success: boolean; booking: Booking }> => {
    const response = await fetch(`/api/bookings/${bookingId}/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ otp, type }),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to verify OTP');
    }
    const data = await response.json();
    return {
      success: data.success,
      booking: toCamelCase(data.booking)
    };
  },

  getBookingCommunications: async (bookingId: string): Promise<BookingCommunication[]> => {
    const response = await fetch(`/api/bookings/${bookingId}/communications`);
    if (!response.ok) throw new Error('Failed to fetch communications');
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  logCommunication: async (comm: Partial<BookingCommunication>): Promise<BookingCommunication> => {
    const response = await fetch('/api/communications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(comm),
    });
    if (!response.ok) throw new Error('Failed to log communication');
    const data = await response.json();
    return toCamelCase(data);
  },

  getBookingVitals: async (bookingId: string): Promise<VitalRecord[]> => {
    const { data, error } = await supabase
      .from('vital_records')
      .select('*')
      .eq('booking_id', bookingId)
    if (error) throw error;
    return (data || []).map(toCamelCase);
  },

  getNurseInventory: async (nurseId: string): Promise<any[]> => {
    const response = await fetch(`/api/nurse/${nurseId}/inventory`);
    if (!response.ok) throw new Error('Failed to fetch inventory');
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  getNurseAreas: async (nurseId: string): Promise<any[]> => {
    const response = await fetch(`/api/nurse/${nurseId}/areas`);
    if (!response.ok) throw new Error('Failed to fetch areas');
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  getNurseServices: async (nurseId: string): Promise<any[]> => {
    const response = await fetch(`/api/nurse/${nurseId}/services`);
    if (!response.ok) throw new Error('Failed to fetch services');
    const data = await response.json();
    return (data || []).map(toCamelCase);
  },

  updateNurseServices: async (nurseId: string, serviceIds: string[]): Promise<any> => {
    const response = await fetch(`/api/nurse/${nurseId}/services`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serviceIds }),
    });
    if (!response.ok) throw new Error('Failed to update authorized services');
    return response.json();
  },

  goLive: async (nurseId: string, lat: number, lng: number, isOnline: boolean): Promise<any> => {
    const response = await fetch(`/api/nurse/${nurseId}/go-live`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lng, isOnline }),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || errorData.error || 'Failed to toggle live status');
    }
    return response.json();
  },

  getNurseSchedule: async (nurseId: string): Promise<any[]> => {
    const response = await fetch(`/api/nurse/${nurseId}/schedule`);
    if (!response.ok) throw new Error('Failed to fetch schedule');
    return response.json();
  },

  updateNurseSchedule: async (nurseId: string, shifts: any[]): Promise<any> => {
    const response = await fetch(`/api/nurse/${nurseId}/schedule`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shifts }),
    });
    if (!response.ok) throw new Error('Failed to update schedule');
    return response.json();
  },

  getNurseAvailability: async (nurseId: string): Promise<any[]> => {
    const response = await fetch(`/api/nurse/${nurseId}/availability`);
    if (!response.ok) throw new Error('Failed to fetch availability');
    return response.json();
  },

  updateAvailabilitySlots: async (nurseId: string, slots: any[]): Promise<any> => {
    const response = await fetch(`/api/nurse/${nurseId}/availability`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slots }),
    });
    if (!response.ok) throw new Error('Failed to update availability schedule');
    return response.json();
  },

  getDoctorProfile: async (profileId: string): Promise<any | null> => {
    const { data, error } = await supabase
      .from('doctors')
      .select('*')
      .eq('profile_id', profileId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return toCamelCase(data);
  },

  updateDoctorAvailability: async (doctorId: string, available: boolean): Promise<any> => {
    const { data, error } = await supabase
      .from('doctors')
      .update({ available })
      .eq('id', doctorId)
      .select()
      .single();

    if (error) throw error;
    return toCamelCase(data);
  },

  removeInventory: async (serialNumber: string, reason: string, notes?: string): Promise<any> => {
    const response = await fetch('/api/consumable-tracking/remove', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serialNumber, reason, notes }),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to remove inventory');
    }
    return response.json();
  },

  assignInventory: async (serialNumber: string, nurseId: string, isAdminOverride = false): Promise<any> => {
    const response = await fetch('/api/consumable-tracking/assign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serialNumber, nurseId, isAdminOverride }),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to assign inventory');
    }
    return response.json();
  },

  createServiceInterest: async (data: { userId: string; addressId?: string }): Promise<any> => {
    const response = await fetch('/api/service-interests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to record interest');
    }
    return response.json();
  },
};
