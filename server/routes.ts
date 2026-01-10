import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAddressSchema, insertBookingSchema, insertNurseSchema } from "@shared/schema";
import { z } from "zod";
import { supabaseAdmin } from "./supabaseAdmin";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Profiles - read from Supabase (master data source)
  app.get("/api/profile/:id", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', req.params.id)
        .single();
      
      if (error) {
        if (error.code === 'PGRST116') {
          return res.status(404).json({ error: "Profile not found" });
        }
        console.error('Supabase profile fetch error:', error);
        return res.status(500).json({ error: error.message });
      }
      
      res.json(data);
    } catch (error) {
      console.error('Profile fetch error:', error);
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  app.patch("/api/profile/:id", async (req, res) => {
    try {
      const profile = await storage.updateProfile(req.params.id, req.body);
      if (!profile) {
        return res.status(404).json({ error: "Profile not found" });
      }
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  app.put("/api/profile", async (req, res) => {
    try {
      const { id, phone, name, age, gender, bloodGroup } = req.body;
      if (!id) {
        return res.status(400).json({ error: "Profile ID is required" });
      }
      
      // Check if profile exists
      const { data: existingProfile } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();
      
      // Build update payload - never overwrite role from Supabase (master data)
      const profileData: Record<string, any> = {
        id,
        phone: phone || null,
        full_name: name || null,
        age: age ? parseInt(age) : null,
        gender: gender || null,
        blood_group: bloodGroup || null,
      };
      
      // Only set role for NEW profiles, never overwrite existing role
      if (!existingProfile) {
        profileData.role = 'user';
      }
      
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .upsert(profileData, { onConflict: 'id' })
        .select()
        .single();
      
      if (error) {
        console.error('Supabase profile upsert error:', error);
        return res.status(500).json({ error: error.message });
      }
      
      res.json(data);
    } catch (error) {
      console.error('Profile upsert error:', error);
      res.status(500).json({ error: "Failed to save profile" });
    }
  });

  // Addresses - using Supabase Admin
  app.get("/api/addresses/:userId", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('addresses')
        .select('*')
        .eq('user_id', req.params.userId)
        .order('is_default', { ascending: false });
      
      if (error) {
        console.error('Supabase fetch addresses error:', error);
        return res.status(500).json({ error: error.message });
      }
      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch addresses" });
    }
  });

  app.post("/api/addresses", async (req, res) => {
    try {
      const { userId, label, full, houseNumber, floorNumber, landmark, city, state, pincode, latitude, longitude, isDefault } = req.body;
      if (!userId || !label || !full) {
        return res.status(400).json({ error: "userId, label, and full are required" });
      }
      
      const { data, error } = await supabaseAdmin
        .from('addresses')
        .insert({
          user_id: userId,
          label,
          line1: full,
          house_number: houseNumber || null,
          floor_number: floorNumber || null,
          landmark: landmark || null,
          city: city || null,
          state: state || null,
          pincode: pincode || null,
          lat: latitude ? parseFloat(latitude) : null,
          lng: longitude ? parseFloat(longitude) : null,
          is_default: isDefault || false,
        })
        .select()
        .single();
      
      if (error) {
        console.error('Supabase create address error:', error);
        return res.status(500).json({ error: error.message });
      }
      res.status(201).json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to create address" });
    }
  });

  app.put("/api/addresses/:id", async (req, res) => {
    try {
      const { label, full, houseNumber, floorNumber, landmark, city, state, pincode, latitude, longitude, isDefault } = req.body;
      
      const updateData: any = {};
      if (label !== undefined) updateData.label = label;
      if (full !== undefined) updateData.line1 = full;
      if (houseNumber !== undefined) updateData.house_number = houseNumber || null;
      if (floorNumber !== undefined) updateData.floor_number = floorNumber || null;
      if (landmark !== undefined) updateData.landmark = landmark || null;
      if (city !== undefined) updateData.city = city || null;
      if (state !== undefined) updateData.state = state || null;
      if (pincode !== undefined) updateData.pincode = pincode || null;
      if (latitude !== undefined) updateData.lat = latitude ? parseFloat(latitude) : null;
      if (longitude !== undefined) updateData.lng = longitude ? parseFloat(longitude) : null;
      if (isDefault !== undefined) updateData.is_default = isDefault;
      
      const { data, error } = await supabaseAdmin
        .from('addresses')
        .update(updateData)
        .eq('id', req.params.id)
        .select()
        .single();
      
      if (error) {
        console.error('Supabase update address error:', error);
        return res.status(500).json({ error: error.message });
      }
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to update address" });
    }
  });

  app.delete("/api/addresses/:id", async (req, res) => {
    try {
      const { error } = await supabaseAdmin
        .from('addresses')
        .delete()
        .eq('id', req.params.id);
      
      if (error) {
        console.error('Supabase delete address error:', error);
        return res.status(500).json({ error: error.message });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete address" });
    }
  });

  // Nurses
  app.get("/api/nurses", async (req, res) => {
    try {
      const availableOnly = req.query.available === 'true';
      const nurses = availableOnly 
        ? await storage.getAvailableNurses()
        : await storage.getNurses();
      res.json(nurses);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch nurses" });
    }
  });

  app.get("/api/nurses/:id", async (req, res) => {
    try {
      const nurse = await storage.getNurse(req.params.id);
      if (!nurse) {
        return res.status(404).json({ error: "Nurse not found" });
      }
      res.json(nurse);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch nurse" });
    }
  });

  app.post("/api/nurses", async (req, res) => {
    try {
      const data = insertNurseSchema.parse(req.body);
      const nurse = await storage.createNurse(data);
      res.status(201).json(nurse);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create nurse" });
    }
  });

  // Bookings
  app.get("/api/bookings/:userId", async (req, res) => {
    try {
      const bookings = await storage.getUserBookings(req.params.userId);
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bookings" });
    }
  });

  app.get("/api/booking/:id", async (req, res) => {
    try {
      const booking = await storage.getBooking(req.params.id);
      if (!booking) {
        return res.status(404).json({ error: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch booking" });
    }
  });

  app.post("/api/bookings", async (req, res) => {
    try {
      const data = insertBookingSchema.parse(req.body);
      const booking = await storage.createBooking(data);
      res.status(201).json(booking);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create booking" });
    }
  });

  app.patch("/api/bookings/:id", async (req, res) => {
    try {
      // TODO: Add proper authentication check here
      // For MVP: Accept updates from any authenticated user
      // For production: Verify user owns the booking or is a nurse assigned to it
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ error: 'Status is required' });
      }

      const { data, error } = await supabaseAdmin
        .from('bookings')
        .update({ status })
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) {
        console.error('Error updating booking:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update booking' });
    }
  });

  // Admin endpoints - TODO: Add proper role-based authentication middleware
  // For MVP: These are accessible without auth for development
  // For production: Add middleware to verify admin role before processing
  app.get("/api/admin/users", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('role', 'user')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching users:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  });

  app.get("/api/admin/nurses", async (req, res) => {
    try {
      // TODO: Verify admin role before allowing access
      const { data, error } = await supabaseAdmin
        .from('nurses')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching nurses:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch nurses' });
    }
  });

  app.get("/api/admin/bookings", async (req, res) => {
    try {
      // TODO: Verify admin role before allowing access
      const { data, error } = await supabaseAdmin
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching bookings:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch bookings' });
    }
  });

  app.get("/api/admin/addresses", async (req, res) => {
    try {
      // TODO: Verify admin role before allowing access
      const { data, error } = await supabaseAdmin
        .from('addresses')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching addresses:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch addresses' });
    }
  });

  app.patch("/api/booking/:id", async (req, res) => {
    try {
      const booking = await storage.updateBooking(req.params.id, req.body);
      if (!booking) {
        return res.status(404).json({ error: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      res.status(500).json({ error: "Failed to update booking" });
    }
  });

  // Availability
  app.get("/api/availability/:nurseId", async (req, res) => {
    try {
      const date = req.query.date ? new Date(req.query.date as string) : new Date();
      const slots = await storage.getNurseAvailability(req.params.nurseId, date);
      res.json(slots);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch availability" });
    }
  });

  app.post("/api/availability", async (req, res) => {
    try {
      const availability = await storage.createAvailability(req.body);
      res.status(201).json(availability);
    } catch (error) {
      res.status(500).json({ error: "Failed to create availability" });
    }
  });

  app.patch("/api/availability/:id/block", async (req, res) => {
    try {
      const { bookingId } = req.body;
      if (!bookingId) {
        return res.status(400).json({ error: "bookingId is required" });
      }
      const availability = await storage.blockTimeSlot(req.params.id, bookingId);
      if (!availability) {
        return res.status(404).json({ error: "Availability slot not found" });
      }
      res.json(availability);
    } catch (error) {
      res.status(500).json({ error: "Failed to block time slot" });
    }
  });

  return httpServer;
}