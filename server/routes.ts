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
      const { data, error } = await supabaseAdmin
        .from('bookings')
        .select('*')
        .eq('id', req.params.id)
        .single();
      
      if (error) {
        if (error.code === 'PGRST116') {
          return res.status(404).json({ error: "Booking not found" });
        }
        return res.status(500).json({ error: error.message });
      }
      res.json(data);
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
        .select('*');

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

  // Serviceable Areas - Admin only
  app.get("/api/admin/serviceable-areas", async (req, res) => {
    try {
      // Select all columns to discover actual table structure
      const { data, error } = await supabaseAdmin
        .from('serviceable_areas')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching serviceable areas:', error);
        return res.status(500).json({ error: error.message });
      }

      // Return data with defaults for any missing columns the frontend expects
      // Use polygon (JSONB) if available, otherwise fall back to geometry
      const areasWithDefaults = (data || []).map(area => ({
        id: area.id,
        name: area.name,
        active: area.active ?? area.is_active ?? true,
        createdAt: area.created_at || area.createdAt || new Date().toISOString(),
        version: area.version ?? 1,
        geometry: area.polygon || area.geometry || null,
      }));

      res.json(areasWithDefaults);
    } catch (error) {
      console.error('Failed to fetch serviceable areas:', error);
      res.status(500).json({ error: 'Failed to fetch serviceable areas' });
    }
  });

  app.post("/api/admin/serviceable-areas", async (req, res) => {
    try {
      const { name, geometry, active, createdBy } = req.body;
      
      if (!name || !geometry) {
        return res.status(400).json({ error: 'name and geometry are required' });
      }

      const geometryJson = typeof geometry === 'string' ? geometry : JSON.stringify(geometry);
      const polygonData = typeof geometry === 'string' ? JSON.parse(geometry) : geometry;

      // Insert using direct Supabase insert with polygon JSONB
      // The geometry column will be set via a trigger or we skip it if PostGIS isn't working
      const { data: insertData, error: insertError } = await supabaseAdmin
        .from('serviceable_areas')
        .insert({
          name,
          polygon: polygonData,
          active: active ?? true,
          created_by: createdBy || null,
        })
        .select()
        .single();

      if (insertError) {
        console.log('Direct insert failed:', insertError.message);
        
        // Fallback: Try RPC function
        const { data: rpcData, error: rpcError } = await supabaseAdmin.rpc('create_serviceable_area', {
          p_name: name,
          p_geometry: geometryJson,
          p_active: active ?? true,
          p_created_by: createdBy || null,
        });

        if (rpcError) {
          console.error('RPC also failed:', rpcError.message);
          return res.status(500).json({ 
            error: 'Failed to save area.',
            details: rpcError.message 
          });
        }

        return res.status(201).json({
          ...rpcData,
          geometry: polygonData,
        });
      }

      res.status(201).json({
        ...insertData,
        geometry: insertData.polygon || polygonData,
      });
    } catch (error) {
      console.error('Failed to create serviceable area:', error);
      res.status(500).json({ error: 'Failed to create serviceable area' });
    }
  });

  app.put("/api/admin/serviceable-areas/:id", async (req, res) => {
    try {
      const { name, geometry, active } = req.body;
      const updateData: Record<string, any> = { updated_at: new Date().toISOString() };

      if (name !== undefined) updateData.name = name;
      if (active !== undefined) updateData.active = active;

      // If geometry is being updated, use RPC function
      if (geometry) {
        const { data, error } = await supabaseAdmin.rpc('update_serviceable_area_geometry', {
          p_area_id: req.params.id,
          p_geometry: JSON.stringify(geometry),
          p_name: name,
          p_active: active,
        });

        if (error) {
          console.error('Error updating serviceable area geometry:', error);
          return res.status(500).json({ error: error.message });
        }

        res.json(data);
      } else {
        // Simple update without geometry change
        const { data, error } = await supabaseAdmin
          .from('serviceable_areas')
          .update(updateData)
          .eq('id', req.params.id)
          .select()
          .single();

        if (error) {
          console.error('Error updating serviceable area:', error);
          return res.status(500).json({ error: error.message });
        }

        res.json(data);
      }
    } catch (error) {
      console.error('Failed to update serviceable area:', error);
      res.status(500).json({ error: 'Failed to update serviceable area' });
    }
  });

  app.delete("/api/admin/serviceable-areas/:id", async (req, res) => {
    try {
      const { error } = await supabaseAdmin
        .from('serviceable_areas')
        .delete()
        .eq('id', req.params.id);

      if (error) {
        console.error('Error deleting serviceable area:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Failed to delete serviceable area:', error);
      res.status(500).json({ error: 'Failed to delete serviceable area' });
    }
  });

  // Check if a point is serviceable
  app.post("/api/check-serviceability", async (req, res) => {
    try {
      const { latitude, longitude } = req.body;

      if (!latitude || !longitude) {
        return res.status(400).json({ error: 'latitude and longitude are required' });
      }

      const { data, error } = await supabaseAdmin.rpc('check_point_serviceability', {
        p_lat: parseFloat(latitude),
        p_lng: parseFloat(longitude),
      });

      if (error) {
        console.error('Error checking serviceability:', error);
        return res.status(500).json({ error: error.message });
      }

      // Return first matching area or null
      const result = data && data.length > 0 ? data[0] : null;
      res.json({
        isServiceable: !!result,
        area: result ? { id: result.area_id, name: result.area_name } : null,
      });
    } catch (error) {
      console.error('Failed to check serviceability:', error);
      res.status(500).json({ error: 'Failed to check serviceability' });
    }
  });

  // =====================
  // NURSE API ENDPOINTS
  // =====================

  // Get nurse by profile ID
  app.get("/api/nurse/profile/:profileId", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('nurses')
        .select('*')
        .eq('profile_id', req.params.profileId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return res.status(404).json({ error: "Nurse profile not found" });
        }
        return res.status(500).json({ error: error.message });
      }

      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch nurse profile" });
    }
  });

  // Get assignments for a nurse
  app.get("/api/nurse/:nurseId/assignments", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('nurse_assignments')
        .select(`
          *,
          booking:bookings(
            *,
            user:profiles(*),
            address:addresses(*)
          )
        `)
        .eq('nurse_id', req.params.nurseId)
        .order('assigned_at', { ascending: false });

      if (error) {
        console.error('Error fetching assignments:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch assignments" });
    }
  });

  // Update assignment status (accept/reject/checkin/checkout)
  app.patch("/api/nurse/assignment/:id", async (req, res) => {
    try {
      const { status, rejectionReason, checkinLatitude, checkinLongitude } = req.body;
      const updateData: Record<string, any> = { status };

      if (status === 'accepted') {
        updateData.accepted_at = new Date().toISOString();
      } else if (status === 'rejected') {
        updateData.rejected_at = new Date().toISOString();
        updateData.rejection_reason = rejectionReason;
      } else if (status === 'checked_in') {
        updateData.checkin_at = new Date().toISOString();
        updateData.checkin_latitude = checkinLatitude;
        updateData.checkin_longitude = checkinLongitude;
      } else if (status === 'completed') {
        updateData.checkout_at = new Date().toISOString();
        updateData.completed_at = new Date().toISOString();
      }

      const { data, error } = await supabaseAdmin
        .from('nurse_assignments')
        .update(updateData)
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) {
        console.error('Error updating assignment:', error);
        return res.status(500).json({ error: error.message });
      }

      // Also update booking status if needed
      if (status === 'accepted' || status === 'checked_in' || status === 'completed') {
        const bookingStatus = status === 'completed' ? 'completed' : status === 'checked_in' ? 'in_progress' : 'confirmed';
        await supabaseAdmin
          .from('bookings')
          .update({ status: bookingStatus })
          .eq('id', data.booking_id);
      }

      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to update assignment" });
    }
  });

  // Create vital record
  app.post("/api/vitals", async (req, res) => {
    try {
      const {
        bookingId,
        nurseId,
        bloodPressureSystolic,
        bloodPressureDiastolic,
        pulse,
        temperature,
        oxygenSaturation,
        respirationRate,
        weight,
        bloodGlucose,
        notes
      } = req.body;

      const { data, error } = await supabaseAdmin
        .from('vital_records')
        .insert({
          booking_id: bookingId,
          nurse_id: nurseId,
          blood_pressure_systolic: bloodPressureSystolic,
          blood_pressure_diastolic: bloodPressureDiastolic,
          pulse,
          temperature,
          oxygen_saturation: oxygenSaturation,
          respiration_rate: respirationRate,
          weight,
          blood_glucose: bloodGlucose,
          notes
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating vital record:', error);
        return res.status(500).json({ error: error.message });
      }

      res.status(201).json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to create vital record" });
    }
  });

  // Get vitals for a booking
  app.get("/api/vitals/:bookingId", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('vital_records')
        .select('*')
        .eq('booking_id', req.params.bookingId)
        .order('recorded_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch vitals" });
    }
  });

  // Create care note
  app.post("/api/care-notes", async (req, res) => {
    try {
      const { bookingId, nurseId, noteText, attachments } = req.body;

      const { data, error } = await supabaseAdmin
        .from('care_notes')
        .insert({
          booking_id: bookingId,
          nurse_id: nurseId,
          note_text: noteText,
          attachments: attachments || []
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating care note:', error);
        return res.status(500).json({ error: error.message });
      }

      res.status(201).json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to create care note" });
    }
  });

  // Get care notes for a booking
  app.get("/api/care-notes/:bookingId", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('care_notes')
        .select('*')
        .eq('booking_id', req.params.bookingId)
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch care notes" });
    }
  });

  // Submit patient feedback
  app.post("/api/feedback", async (req, res) => {
    try {
      const { bookingId, patientId, nurseId, rating, comment } = req.body;

      const { data, error } = await supabaseAdmin
        .from('patient_feedback')
        .insert({
          booking_id: bookingId,
          patient_id: patientId,
          nurse_id: nurseId,
          rating,
          comment
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating feedback:', error);
        return res.status(500).json({ error: error.message });
      }

      // Update nurse rating (simplified avg calculation)
      const { data: allFeedback } = await supabaseAdmin
        .from('patient_feedback')
        .select('rating')
        .eq('nurse_id', nurseId);

      if (allFeedback && allFeedback.length > 0) {
        const avgRating = allFeedback.reduce((sum, f) => sum + f.rating, 0) / allFeedback.length;
        await supabaseAdmin
          .from('nurses')
          .update({ rating: avgRating.toFixed(1), reviews: allFeedback.length })
          .eq('id', nurseId);
      }

      res.status(201).json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to submit feedback" });
    }
  });

  // Admin: Get pending nurse applications
  app.get("/api/admin/nurse-applications", async (req, res) => {
    try {
      const status = req.query.status as string || 'pending';
      
      const { data, error } = await supabaseAdmin
        .from('nurses')
        .select('*')
        .eq('status', status)
        .order('created_at', { ascending: false });

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch applications" });
    }
  });

  // Admin: Approve/reject nurse application
  app.patch("/api/admin/nurse/:id/status", async (req, res) => {
    try {
      const { status, rejectionReason, approvedBy } = req.body;
      const updateData: Record<string, any> = { status };

      if (status === 'approved') {
        updateData.verified = true;
        updateData.available = true;
        updateData.approved_at = new Date().toISOString();
        updateData.approved_by = approvedBy;
      } else if (status === 'rejected') {
        updateData.rejection_reason = rejectionReason;
      }

      const { data, error } = await supabaseAdmin
        .from('nurses')
        .update(updateData)
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      // Update profile role to nurse if approved
      if (status === 'approved' && data.profile_id) {
        await supabaseAdmin
          .from('profiles')
          .update({ role: 'nurse' })
          .eq('id', data.profile_id);
      }

      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to update nurse status" });
    }
  });

  // Public: Submit nurse application
  app.post("/api/nurse-applications", async (req, res) => {
    try {
      const {
        name, email, phone, qualification, institution, graduationYear,
        currentCity, currentState, currentPincode,
        lastEmployer, lastWorkCity, lastWorkState, experienceYears, experienceDetails,
        aadhaarFrontUrl, aadhaarBackUrl, degreeCertificateUrl
      } = req.body;

      if (!name || !email || !phone || !qualification || !institution || !currentCity || !currentState) {
        return res.status(400).json({ error: 'Required fields are missing' });
      }

      const { data, error } = await supabaseAdmin
        .from('nurse_applications')
        .insert({
          name,
          email,
          phone,
          qualification,
          institution,
          graduation_year: graduationYear,
          current_city: currentCity,
          current_state: currentState,
          current_pincode: currentPincode,
          last_employer: lastEmployer,
          last_work_city: lastWorkCity,
          last_work_state: lastWorkState,
          experience_years: experienceYears,
          experience_details: experienceDetails,
          aadhaar_front_url: aadhaarFrontUrl,
          aadhaar_back_url: aadhaarBackUrl,
          degree_certificate_url: degreeCertificateUrl,
          status: 'pending'
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating nurse application:', error);
        return res.status(500).json({ error: error.message });
      }

      res.status(201).json(data);
    } catch (error) {
      res.status(500).json({ error: 'Failed to submit application' });
    }
  });

  // Admin: Get all nurse applications
  app.get("/api/admin/applications", async (req, res) => {
    try {
      const status = req.query.status as string;
      
      let query = supabaseAdmin
        .from('nurse_applications')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (status) {
        query = query.eq('status', status);
      }

      const { data, error } = await query;

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch applications' });
    }
  });

  // Admin: Get single application details
  app.get("/api/admin/applications/:id", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('nurse_applications')
        .select('*')
        .eq('id', req.params.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return res.status(404).json({ error: 'Application not found' });
        }
        return res.status(500).json({ error: error.message });
      }

      res.json(data);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch application' });
    }
  });

  // Admin: Update application status (approve/reject)
  app.patch("/api/admin/applications/:id", async (req, res) => {
    try {
      const { status, rejectionReason, adminNotes, reviewedBy } = req.body;
      
      const updateData: Record<string, any> = {
        status,
        reviewed_at: new Date().toISOString(),
        reviewed_by: reviewedBy,
      };

      if (rejectionReason) {
        updateData.rejection_reason = rejectionReason;
      }
      if (adminNotes) {
        updateData.admin_notes = adminNotes;
      }

      const { data, error } = await supabaseAdmin
        .from('nurse_applications')
        .update(updateData)
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) {
        return res.status(500).json({ error: error.message });
      }

      res.json(data);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update application' });
    }
  });

  // Admin: Create nurse profile from approved application
  app.post("/api/admin/create-nurse-from-application", async (req, res) => {
    try {
      const { applicationId, nurseData } = req.body;

      // Create nurse profile with all application data
      const { data: nurse, error: nurseError } = await supabaseAdmin
        .from('nurses')
        .insert({
          name: nurseData.name,
          phone: nurseData.phone,
          email: nurseData.email,
          experience: nurseData.experience,
          specializations: nurseData.specializations || [],
          city: nurseData.city,
          state: nurseData.state,
          pincode: nurseData.pincode,
          bio: nurseData.experienceDetails || '',
          status: 'approved',
          verified: true,
          available: true,
          rating: '4.5',
          reviews: 0,
        })
        .select()
        .single();

      if (nurseError) {
        console.error('Error creating nurse:', nurseError);
        return res.status(500).json({ error: nurseError.message });
      }

      // Link nurse to application
      await supabaseAdmin
        .from('nurse_applications')
        .update({ 
          nurse_id: nurse.id, 
          status: 'approved',
          reviewed_at: new Date().toISOString()
        })
        .eq('id', applicationId);

      res.status(201).json(nurse);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create nurse profile' });
    }
  });

  // Admin: Assign nurse to booking
  app.post("/api/admin/assign-nurse", async (req, res) => {
    try {
      const { bookingId, nurseId } = req.body;

      // Create assignment
      const { data, error } = await supabaseAdmin
        .from('nurse_assignments')
        .insert({
          booking_id: bookingId,
          nurse_id: nurseId,
          status: 'pending'
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating assignment:', error);
        return res.status(500).json({ error: error.message });
      }

      // Update booking with nurse
      await supabaseAdmin
        .from('bookings')
        .update({ nurse_id: nurseId, status: 'assigned' })
        .eq('id', bookingId);

      res.status(201).json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to assign nurse" });
    }
  });

  return httpServer;
}