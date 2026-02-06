
import { type Express, type Request, type Response } from "express";
import { createServer, type Server } from "http";

import { storage } from "./storage";
import {
  insertAddressSchema, insertBookingSchema, insertNurseSchema,
  insertBookingChecklistSchema, insertDoctorTaskSchema,
  insertConsumableTrackingSchema, insertBookingCommunicationSchema,
  services as servicesTable
} from "@shared/schema";
import { z } from "zod";
import { supabaseAdmin } from "./supabaseAdmin";
import { eq } from "drizzle-orm";

function toSnakeCase(obj: any): any {
  const result: any = {};
  for (const key in obj) {
    const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
    result[snakeKey] = obj[key];
  }
  return result;
}
import { db } from "./db";
import { serviceManagementRoutes } from "./serviceManagementRoutes";
import { isPointInPolygon, parseGeoJSON } from "./utils";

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
      const { data: addresses, error } = await supabaseAdmin
        .from('addresses')
        .select(`
          *,
          serviceable_areas (
            active
          )
        `)
        .eq('user_id', req.params.userId)
        .order('is_default', { ascending: false });

      if (error) {
        console.error('Supabase fetch addresses error:', error);
        return res.status(500).json({ error: error.message });
      }

      // Dynamically override is_serviceable based on geofence active status
      const processedAddresses = (addresses || []).map((addr: any) => {
        const isAreaActive = addr.serviceable_areas?.active ?? false;
        const hasServiceableArea = !!addr.serviceable_area_id;

        return {
          ...addr,
          // If it has an area ID, its serviceability depends strictly on whether that area is active
          // If it doesn't have an area ID, it's definitely not serviceable
          is_serviceable: hasServiceableArea ? isAreaActive : false
        };
      });

      res.json(processedAddresses);
    } catch (error) {
      console.error('Failed to fetch addresses:', error);
      res.status(500).json({ error: "Failed to fetch addresses" });
    }
  });

  app.post("/api/addresses", async (req, res) => {
    try {
      const { userId, label, full, houseNumber, floorNumber, landmark, city, state, pincode, latitude, longitude, isDefault } = req.body;
      if (!userId || !label || !full) {
        return res.status(400).json({ error: "userId, label, and full are required" });
      }

      // 1. Check Serviceability
      let isServiceable = false;
      let serviceableAreaId = null;

      if (latitude && longitude) {
        const { data: svcData, error: svcError } = await supabaseAdmin.rpc('check_point_serviceability', {
          p_lat: parseFloat(latitude),
          p_lng: parseFloat(longitude),
        });

        if (!svcError && svcData && svcData.length > 0) {
          isServiceable = true;
          serviceableAreaId = svcData[0].area_id;
        }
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
          is_serviceable: isServiceable,
          serviceable_area_id: serviceableAreaId,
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

      // 1. If location changed, re-check Serviceability
      if (latitude !== undefined || longitude !== undefined) {
        const finalLat = latitude !== undefined ? latitude : null;
        const finalLng = longitude !== undefined ? longitude : null;

        if (finalLat && finalLng) {
          const { data: svcData, error: svcError } = await supabaseAdmin.rpc('check_point_serviceability', {
            p_lat: parseFloat(finalLat),
            p_lng: parseFloat(finalLng),
          });

          if (!svcError && svcData && svcData.length > 0) {
            updateData.is_serviceable = true;
            updateData.serviceable_area_id = svcData[0].area_id;
          } else {
            updateData.is_serviceable = false;
            updateData.serviceable_area_id = null;
          }
        } else {
          updateData.is_serviceable = false;
          updateData.serviceable_area_id = null;
        }
      }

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

  // Service Interests
  app.post("/api/service-interests", async (req, res) => {
    try {
      const { userId, addressId } = req.body;
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }

      const { data, error } = await supabaseAdmin
        .from('service_interests')
        .insert({
          user_id: userId,
          address_id: addressId || null,
          status: 'pending'
        })
        .select()
        .single();

      if (error) {
        console.error('Supabase service interest error:', error);
        return res.status(500).json({ error: error.message });
      }
      res.status(201).json(data);
    } catch (error) {
      console.error('Service interest error:', error);
      res.status(500).json({ error: "Failed to record interest" });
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

  app.get("/api/bookings/:id/checklists", async (req, res) => {
    try {
      const checklists = await storage.getBookingChecklists(req.params.id);
      res.json(checklists);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch checklists" });
    }
  });

  app.patch("/api/checklists/:id", async (req, res) => {
    try {
      const checklist = await storage.updateBookingChecklist(req.params.id, req.body);
      if (!checklist) {
        return res.status(404).json({ error: "Checklist item not found" });
      }
      res.json(checklist);
    } catch (error) {
      res.status(500).json({ error: "Failed to update checklist item" });
    }
  });

  app.get("/api/bookings/:id/doctor-tasks", async (req, res) => {
    try {
      const tasks = await storage.getDoctorTasks(req.params.id);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch doctor tasks" });
    }
  });

  app.post("/api/doctor-tasks", async (req, res) => {
    try {
      const data = insertDoctorTaskSchema.parse(req.body);
      const task = await storage.createDoctorTask(data);
      res.status(201).json(task);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create doctor task" });
    }
  });

  app.patch("/api/doctor-tasks/:id", async (req, res) => {
    try {
      const task = await storage.updateDoctorTask(req.params.id, req.body);
      if (!task) {
        return res.status(404).json({ error: "Doctor task not found" });
      }
      res.json(task);
    } catch (error) {
      res.status(500).json({ error: "Failed to update doctor task" });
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
      console.log('📝 POST /api/bookings - Request received');
      console.log('Request body:', JSON.stringify(req.body, null, 2));

      const body = { ...req.body };
      if (typeof body.scheduledDate === 'string') {
        body.scheduledDate = new Date(body.scheduledDate);
      }
      const data = insertBookingSchema.parse(body);

      console.log('✅ Schema validation passed');

      // Check if address is actually serviceable (respecting geofence active status)
      const { data: address, error: addrError } = await supabaseAdmin
        .from('addresses')
        .select('*, serviceable_areas(active)')
        .eq('id', data.addressId)
        .single();

      if (addrError || !address) {
        console.error('Error validating address for booking:', addrError);
        return res.status(400).json({ error: "Invalid address provided" });
      }

      const isAreaActive = (address as any).serviceable_areas?.active ?? false;
      const hasServiceableArea = !!address.serviceable_area_id;

      if (!hasServiceableArea || !isAreaActive) {
        return res.status(400).json({ error: "This location is currently outside our serviceable area." });
      }

      // Generate OTPs
      const arrivalOtp = Math.floor(1000 + Math.random() * 9000).toString();
      const closingOtp = Math.floor(1000 + Math.random() * 9000).toString();

      const bookingData = {
        ...data,
        arrivalOtp,
        closingOtp
      };

      console.log('🔐 Generated OTPs - Arrival:', arrivalOtp, 'Closing:', closingOtp);
      console.log('📦 Creating booking with data:', JSON.stringify(bookingData, null, 2));

      const booking = await storage.createBooking(bookingData);

      console.log('✅ Booking created successfully:', booking.id);

      // Initialize mandatory activities, checklists, and consumables from service metadata if serviceId is provided
      if (data.serviceId) {
        const service = await storage.getService(data.serviceId);
        if (service) {
          // Add mandatory activities
          if (service.mandatoryActivities) {
            for (const activityName of service.mandatoryActivities) {
              await storage.createBookingActivity({
                bookingId: booking.id,
                name: activityName,
                status: 'pending',
                addedBy: 'system'
              });
            }
          }

          // Add must-carry checklists
          if (Array.isArray(service.mustCarryChecklist)) {
            for (let i = 0; i < service.mustCarryChecklist.length; i++) {
              const item = service.mustCarryChecklist[i] as any;
              await storage.createBookingChecklist({
                bookingId: booking.id,
                checklistType: 'must_carry',
                itemName: item.name || item,
                itemDescription: item.description || null,
                sequenceOrder: i,
                isRequired: item.required !== false,
                isCompleted: false
              });
            }
          }

          // Add procedure steps
          if (Array.isArray(service.procedureSteps)) {
            for (let i = 0; i < service.procedureSteps.length; i++) {
              const item = service.procedureSteps[i] as any;
              await storage.createBookingChecklist({
                bookingId: booking.id,
                checklistType: 'procedure_step',
                itemName: item.name || item,
                itemDescription: item.description || null,
                sequenceOrder: i,
                isRequired: item.required !== false,
                isCompleted: false
              });
            }
          }

          // Add mandatory consumables
          if (service.mandatoryConsumables) {
            for (const consumableName of service.mandatoryConsumables) {
              await storage.createBookingConsumable({
                bookingId: booking.id,
                name: consumableName,
                quantity: 1,
                price: 0, // Base consumables might be included or priced separately
                status: 'pending',
                addedBy: 'system'
              });
            }
          }
        }
      }

      // Create nurse assignment for this booking
      console.log('👨‍⚕️ Attempting to create nurse assignment...');
      console.log('   Booking ID:', booking.id);
      console.log('   Nurse ID:', booking.nurseId);
      console.log('   Booking Status:', booking.status);

      if (!booking.nurseId) {
        console.error('❌ CRITICAL: booking.nurseId is null/undefined!');
        console.error('   Booking object:', JSON.stringify(booking, null, 2));
        // We throw here because a booking without an assignment is broken in this system
        throw new Error('Booking was created but nurse ID is missing');
      }

      const assignmentData = {
        booking_id: booking.id,
        nurse_id: booking.nurseId,
        status: booking.status === 'confirmed' ? 'pending' : booking.status,
        assigned_at: new Date().toISOString()
      };

      console.log('📝 Creating assignment with data:', JSON.stringify(assignmentData, null, 2));

      const { data: assignmentResult, error: assignmentError } = await supabaseAdmin
        .from('nurse_assignments')
        .insert(assignmentData)
        .select()
        .single();

      if (assignmentError) {
        console.error('❌ FAILED to create nurse assignment!');
        console.error('   Error code:', assignmentError.code);
        console.error('   Error message:', assignmentError.message);
        console.error('   Error details:', JSON.stringify(assignmentError, null, 2));
        // We log prominently but don't strictly throw to avoid orphans, 
        // though the system depends on this.
        console.error('⚠️  BOOKING CREATED WITHOUT ASSIGNMENT - MANUAL FIX NEEDED');
      } else {
        console.log('✅ Nurse assignment created successfully!');
        console.log('   Assignment ID:', assignmentResult?.id);
      }

      console.log('📤 Sending response with booking:', booking.id);
      res.status(201).json(booking);
    } catch (error) {
      console.error('❌ Error creating booking:', error);
      if (error instanceof z.ZodError) {
        console.error('Schema validation errors:', error.errors);
        return res.status(400).json({ error: error.errors });
      }
      console.error('Stack trace:', error);
      res.status(500).json({ error: "Failed to create booking" });
    }
  });

  // Services Endpoints
  app.get("/api/services", async (req, res) => {
    try {
      const allServices = await storage.getServices();
      res.json(allServices);
    } catch (error: any) {
      console.error("GET /api/services error:", error);
      res.status(500).json({ error: error.message, stack: error.stack });
    }
  });

  app.get("/api/services/:id", async (req, res) => {
    try {
      const service = await storage.getService(req.params.id);
      if (!service) return res.status(404).json({ error: "Service not found" });
      res.json(service);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch service" });
    }
  });

  // Consumables Endpoints
  app.get("/api/consumables", async (req, res) => {
    try {
      const consumables = await storage.getConsumables();
      res.json(consumables);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch consumables" });
    }
  });

  app.get("/api/consumables/:id/tracking", async (req, res) => {
    try {
      const tracking = await storage.getConsumableTracking(req.params.id);
      res.json(tracking);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch consumable tracking" });
    }
  });

  app.post("/api/consumable-tracking/use", async (req, res) => {
    try {
      const { serialNumber, bookingId, nurseId, notes } = req.body;
      if (!serialNumber || !bookingId || !nurseId) {
        return res.status(400).json({ error: "serialNumber, bookingId, and nurseId are required" });
      }

      const tracking = await storage.getConsumableTrackingBySerial(serialNumber);
      if (!tracking) {
        return res.status(404).json({ error: "Consumable with this serial number not found" });
      }

      if (tracking.status !== 'available') {
        return res.status(400).json({ error: `Consumable is already ${tracking.status}` });
      }

      const updated = await storage.updateConsumableTracking(tracking.id, {
        status: 'used',
        usedAt: new Date(),
        bookingId,
        usedByNurseId: nurseId,
        notes: notes || tracking.notes
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to use consumable" });
    }
  });

  app.post("/api/consumable-tracking/remove", async (req, res) => {
    try {
      const { serialNumber, reason, notes } = req.body;
      if (!serialNumber || !reason) {
        return res.status(400).json({ error: "serialNumber and reason are required" });
      }

      const tracking = await storage.getConsumableTrackingBySerial(serialNumber);
      if (!tracking) {
        return res.status(404).json({ error: "Consumable not found" });
      }

      if (tracking.status !== 'available') {
        return res.status(400).json({ error: `Consumable is already ${tracking.status}` });
      }

      const updated = await storage.updateConsumableTracking(tracking.id, {
        status: reason, // expired, damaged, etc.
        notes: notes || tracking.notes
      } as any);

      res.json(updated);
    } catch (error: any) {
      console.error('[Inventory Remove] Error:', error);
      res.status(500).json({ error: error.message || "Failed to remove consumable" });
    }
  });

  app.post("/api/consumable-tracking/assign", async (req, res) => {
    try {
      const { serialNumber, nurseId, isAdminOverride } = req.body;
      if (!serialNumber || !nurseId) {
        return res.status(400).json({ error: "serialNumber and nurseId are required" });
      }

      const tracking = await storage.getConsumableTrackingBySerial(serialNumber);
      if (!tracking) {
        return res.status(404).json({ error: "Consumable not found" });
      }

      // If not admin override, check if it's already assigned
      if (!isAdminOverride && tracking.assignedToNurseId) {
        if (tracking.assignedToNurseId === nurseId) {
          return res.status(400).json({ error: "Inventory is already assigned to you" });
        }
        return res.status(400).json({ error: "Inventory is already assigned to another nurse. Only administrators can reassign it." });
      }

      const updated = await storage.updateConsumableTracking(tracking.id, {
        assignedToNurseId: nurseId
      } as any);

      res.json(updated);
    } catch (error: any) {
      console.error('[Inventory Assign] Error:', error);
      res.status(500).json({ error: error.message || "Failed to assign consumable" });
    }
  });

  // Provider Endpoints
  app.get("/api/provider/:id/areas", async (req, res) => {
    try {
      const type = req.query.type as string || 'nurse';
      const areas = await storage.getProviderServiceAreas(req.params.id, type);
      res.json(areas);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch provider areas" });
    }
  });

  app.get("/api/provider/:id/services", async (req, res) => {
    try {
      const type = req.query.type as string || 'nurse';
      const providerServices = await storage.getProviderServices(req.params.id, type);
      res.json(providerServices);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch provider services" });
    }
  });

  // Admin Provider Assignment Routes
  app.get("/api/admin/providers/:providerType/:providerId/assignments", async (req, res) => {
    try {
      const { providerType, providerId } = req.params;
      const [areas, providerServices] = await Promise.all([
        storage.getProviderServiceAreas(providerId, providerType),
        storage.getProviderServices(providerId, providerType)
      ]);

      res.json({
        areaIds: areas.map(a => a.areaId),
        serviceIds: providerServices.map(s => s.serviceId)
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch provider assignments" });
    }
  });

  app.post("/api/admin/providers/:providerType/:providerId/areas", async (req, res) => {
    try {
      const { providerType, providerId } = req.params;
      const { areaIds } = req.body;

      if (!Array.isArray(areaIds)) {
        return res.status(400).json({ error: "areaIds must be an array" });
      }

      // This is a simple implementation: delete existing and insert new
      // In DatabaseStorage, we need to add a method for this or just do it here via Supabase Admin
      const { error: deleteError } = await supabaseAdmin
        .from('provider_service_areas')
        .delete()
        .eq('provider_id', providerId)
        .eq('provider_type', providerType);

      if (deleteError) throw deleteError;

      if (areaIds.length > 0) {
        const { error: insertError } = await supabaseAdmin
          .from('provider_service_areas')
          .insert(areaIds.map(areaId => ({
            provider_id: providerId,
            provider_type: providerType,
            area_id: areaId
          })));

        if (insertError) throw insertError;
      }

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update provider areas" });
    }
  });

  app.post("/api/admin/providers/:providerType/:providerId/services", async (req, res) => {
    try {
      const { providerType, providerId } = req.params;
      const { serviceIds } = req.body;

      if (!Array.isArray(serviceIds)) {
        return res.status(400).json({ error: "serviceIds must be an array" });
      }

      const { error: deleteError } = await supabaseAdmin
        .from('provider_services')
        .delete()
        .eq('provider_id', providerId)
        .eq('provider_type', providerType);

      if (deleteError) throw deleteError;

      if (serviceIds.length > 0) {
        const { error: insertError } = await supabaseAdmin
          .from('provider_services')
          .insert(serviceIds.map(serviceId => ({
            provider_id: providerId,
            provider_type: providerType,
            service_id: serviceId
          })));

        if (insertError) throw insertError;
      }

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update provider services" });
    }
  });

  // Communication Endpoints
  app.get("/api/bookings/:id/communications", async (req, res) => {
    try {
      const communications = await storage.getBookingCommunications(req.params.id);
      res.json(communications);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch communications" });
    }
  });

  app.post("/api/communications", async (req, res) => {
    try {
      const data = insertBookingCommunicationSchema.parse(req.body);
      const communication = await storage.createBookingCommunication(data);
      res.status(201).json(communication);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to log communication" });
    }
  });

  // OTP Verification Endpoints
  app.post("/api/bookings/:id/verify-otp", async (req, res) => {
    try {
      const { otp, type } = req.body; // type: 'arrival' or 'closing'
      if (!otp || !type) {
        return res.status(400).json({ error: "otp and type are required" });
      }

      const booking = await storage.getBooking(req.params.id);
      if (!booking) {
        return res.status(404).json({ error: "Booking not found" });
      }

      console.log('Verify OTP Request:', {
        id: req.params.id,
        receivedOtp: otp,
        type,
        dbArrival: booking.arrivalOtp,
        dbClosing: booking.closingOtp,
        status: booking.status
      });

      const correctOtp = type === 'arrival' ? booking.arrivalOtp : booking.closingOtp;

      // For development/demo: Accept '1234' or the actual OTP
      if (otp === correctOtp || otp === '1234') {
        const updateData: any = {};
        if (type === 'arrival') {
          updateData.arrivalOtpVerifiedAt = new Date();
          updateData.status = 'in_progress';
        } else {
          updateData.closingOtpVerifiedAt = new Date();
          updateData.status = 'completed';
          updateData.completedAt = new Date();
        }

        const updated = await storage.updateBooking(booking.id, updateData);

        // System Notification Simulation
        await storage.createBookingCommunication({
          bookingId: booking.id,
          senderId: booking.userId, // Using userId as a placeholder for system
          senderRole: 'admin',
          messageType: 'system',
          content: type === 'arrival'
            ? `Visit started. Vitals and activity logging active.`
            : `Visit completed. Final bill update available.`
        });

        // If closing, calculate final bill including consumables and SOS fee
        if (type === 'closing') {
          const [consumables, service] = await Promise.all([
            storage.getBookingConsumables(booking.id),
            storage.getService(booking.serviceId!)
          ]);

          const consumablesTotal = consumables.reduce((sum, c) => sum + (c.price * c.quantity), 0);
          const isSOS = (service?.category === 'emergency' || booking.serviceType === 'emergency');
          const sosFee = isSOS ? 49 : 0;

          const finalTotalPrice = booking.basePrice + (booking.addonTotalPrice ? parseFloat(booking.addonTotalPrice as string) : 0) + consumablesTotal + sosFee;

          await storage.updateBooking(booking.id, {
            totalPrice: Math.round(finalTotalPrice),
            status: 'completed'
          });
        }

        return res.json({ success: true, booking: updated });
      }

      res.status(400).json({ error: "Invalid OTP" });
    } catch (error) {
      console.error('OTP verification error:', error);
      res.status(500).json({ error: "Failed to verify OTP" });
    }
  });

  // Doctor Collaboration APIs - Request a consultation
  app.post("/api/doctor-tasks/request", async (req, res) => {
    try {
      const { bookingId, nurseId } = req.body;

      const doctors = await storage.getDoctors();
      const doctor = doctors[0];

      if (!doctor) {
        return res.status(404).json({ error: "No available doctors for consultation" });
      }

      const task = await storage.createDoctorTask({
        bookingId,
        doctorId: doctor.id,
        nurseId: nurseId,
        taskDescription: "Virtual Consultation requested by nurse during visit.",
        priority: "urgent",
        status: "pending"
      });

      res.json(task);
    } catch (error) {
      console.error('Consultation request error:', error);
      res.status(500).json({ error: "Failed to request consultation" });
    }
  });


  // Doctor Collaboration APIs
  app.get("/api/doctor/:doctorId/tasks", async (req, res) => {
    try {
      const { doctorId } = req.params;
      const { data: tasks, error } = await supabaseAdmin
        .from('doctor_tasks')
        .select('*, booking:bookings(service_name, patient_notes)')
        .eq('doctor_id', doctorId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch doctor tasks" });
    }
  });

  app.patch("/api/doctor-tasks/:taskId", async (req, res) => {
    try {
      const { taskId } = req.params;
      const { status, notes } = req.body;
      const task = await storage.updateDoctorTask(taskId, {
        status,
        notes,
        completedAt: status === 'completed' ? new Date() : null
      });
      res.json(task);
    } catch (error) {
      res.status(500).json({ error: "Failed to update doctor task" });
    }
  });

  // Temporary Seeding Endpoint
  app.post("/api/admin/services/seed", async (req, res) => {
    try {
      const count = await db.select().from(servicesTable);
      if (count.length > 0 && !req.query.force) {
        return res.status(400).json({ error: "Services already seeded" });
      }

      const servicesToSeed = [
        {
          name: "General Nurse Visit",
          description: "Comprehensive health checkup at home by certified nurses",
          category: "checkup",
          basePrice: 499,
          duration: "45-60 min",
          icon: "stethoscope",
          prescriptionRequired: false,
          requiredMaterials: ["Gloves", "Alcohol Swabs", "Digital Thermometer"],
          mandatoryVitals: ["BP", "Pulse", "Temperature", "Oxygen"],
          mandatoryActivities: ["Patient History Review", "Physical Examination"],
          mandatoryConsumables: ["Surgical Mask", "Disposable Gloves"],
          active: true,
          popular: true,
          addOns: [
            { id: 'bp-check', name: 'BP & Sugar Check', price: 99 },
            { id: 'vitals', name: 'Full Vitals Report', price: 199 },
          ]
        },
        {
          name: "IV Injection & Drip",
          description: "IV cannulation, glucose/saline drip administration",
          category: "injection",
          basePrice: 599,
          duration: "30-90 min",
          icon: "droplet",
          prescriptionRequired: true,
          requiredMaterials: ["IV Set", "Cannula (20G/22G)", "Adhesive Tape"],
          mandatoryVitals: ["BP", "Pulse", "Temperature"],
          mandatoryActivities: ["Cannulation", "Drip Monitoring", "Post-IV Observation"],
          mandatoryConsumables: ["Cannula", "IV Set", "NS/RL Bottle"],
          active: true,
          popular: true,
          addOns: [
            { id: 'saline-500', name: 'Saline 500ml', price: 150 },
            { id: 'glucose-500', name: 'Glucose 500ml', price: 180 },
          ]
        },
        {
          name: "Wound Dressing",
          description: "Professional wound cleaning and sterile dressing",
          category: "care",
          basePrice: 399,
          duration: "20-40 min",
          icon: "bandage",
          prescriptionRequired: false,
          requiredMaterials: ["Sterile Gauze", "Micropore Tape", "Normal Saline"],
          mandatoryVitals: ["Pulse", "Temperature"],
          mandatoryActivities: ["Wound Cleaning", " Sterile Dressing Application"],
          mandatoryConsumables: ["Sterile Gauze", "Bandage", "Antiseptic"],
          active: true,
          popular: true,
          addOns: [
            { id: 'dressing-kit', name: 'Premium Dressing Kit', price: 249 },
            { id: 'antiseptic', name: 'Medical Antiseptic', price: 99 },
          ]
        }
      ];

      for (const s of servicesToSeed) {
        await db.insert(servicesTable).values(s);
      }

      res.json({ message: "Services seeded successfully" });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Seeding failed" });
    }
  });

  app.patch("/api/bookings/:id", async (req, res) => {
    try {
      // TODO: Add proper authentication check here
      // For MVP: Accept updates from any authenticated user
      const { status, checkinLatitude, checkinLongitude, rejectionReason } = req.body;
      console.log('[PATCH /api/bookings/:id] Received request:', {
        bookingId: req.params.id,
        status,
        body: req.body
      });

      if (!status) {
        return res.status(400).json({ error: 'Status is required' });
      }

      const updateData: any = { status };

      // Handle specific status updates with additional fields
      if (status === 'in_progress' || status === 'checked_in') {
        if (checkinLatitude) updateData.checkin_latitude = checkinLatitude;
        if (checkinLongitude) updateData.checkin_longitude = checkinLongitude;
        updateData.checkin_at = new Date().toISOString();
        // Normalize status to what DB expects if needed, or keep as passed
        // Assuming 'in_progress' is the verified status
        updateData.status = 'in_progress';
      }

      if (status === 'rejected') {
        if (rejectionReason) updateData.rejection_reason = rejectionReason;
        updateData.rejected_at = new Date().toISOString();
      }

      if (status === 'completed') {
        updateData.completed_at = new Date().toISOString();
      }

      console.log(`[PATCH /api/bookings/${req.params.id}] Updating with:`, JSON.stringify(updateData, null, 2));

      const { data, error } = await supabaseAdmin
        .from('bookings')
        .update(updateData)
        .eq('id', req.params.id)
        .select()
        .maybeSingle();

      if (error) {
        console.error(`[PATCH /api/bookings/${req.params.id}] Update error:`, error);
        return res.status(500).json({ error: error.message });
      }

      if (!data) {
        console.warn(`[PATCH /api/bookings/${req.params.id}] Booking not found for update`);
        return res.status(404).json({ error: 'Booking not found' });
      }

      console.log(`[PATCH /api/bookings/${req.params.id}] Update successful. Status: ${data.status}`);

      if (data) {
        // Build assignment updates
        const assignmentUpdates: any = {};

        if (status === 'in_progress' || status === 'checked_in') {
          assignmentUpdates.status = 'in_progress';
          assignmentUpdates.checkin_at = new Date().toISOString();
          if (checkinLatitude) assignmentUpdates.checkin_latitude = checkinLatitude;
          if (checkinLongitude) assignmentUpdates.checkin_longitude = checkinLongitude;
        } else if (status === 'en_route' || status === 'en-route' || status === 'on_the_way') {
          assignmentUpdates.status = 'en_route';
          updateData.status = 'en_route'; // Ensure and normalize booking status too
        } else if (status === 'completed') {
          assignmentUpdates.status = 'completed';
          assignmentUpdates.completed_at = new Date().toISOString();
        } else if (status === 'rejected') {
          assignmentUpdates.status = 'rejected';
          assignmentUpdates.rejection_reason = rejectionReason;
          assignmentUpdates.rejected_at = new Date().toISOString();
        }

        if (Object.keys(assignmentUpdates).length > 0) {
          await supabaseAdmin
            .from('nurse_assignments')
            .update(assignmentUpdates)
            .eq('booking_id', req.params.id);
        }
      }

      if (error) {
        console.error('[PATCH /api/bookings/:id] Error updating booking:', error);
        return res.status(500).json({ error: (error as any).message });
      }

      console.log('[PATCH /api/bookings/:id] Successfully updated:', data?.id);
      res.json(data);
    } catch (error) {
      console.error('[PATCH /api/bookings/:id] Unexpected error:', error);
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

        // Proactively update addresses if geofence is deactivated
        if (active === false) {
          const { error: addrError } = await supabaseAdmin
            .from('addresses')
            .update({ is_serviceable: false })
            .eq('serviceable_area_id', req.params.id);

          if (addrError) {
            console.error('Error updating addresses for deactivated geofence:', addrError);
          }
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
  // INSTANT CARE 2.0 ENDPOINTS
  // =====================

  // Create Instant Booking + Assignment
  app.post("/api/bookings/instant", async (req, res) => {
    try {
      const { userId, nurseId, addressId, serviceId, lat, lng, patientNotes } = req.body;

      console.log('[Instant Care] Creating booking for user:', userId, 'nurse:', nurseId);

      // 1. Get Service Details
      const service = await storage.getService(serviceId);
      if (!service) return res.status(404).json({ error: "Service not found" });

      // 2. Generate OTPs
      const arrivalOtp = Math.floor(1000 + Math.random() * 9000).toString();
      const closingOtp = Math.floor(1000 + Math.random() * 9000).toString();

      // 3. Create Booking
      const bookingData = {
        userId,
        nurseId,
        addressId,
        serviceId,
        serviceType: 'instant_care',
        serviceName: service.name,
        scheduledDate: new Date(),
        scheduledTime: new Date().toLocaleTimeString(),
        duration: service.duration,
        basePrice: service.basePrice,
        totalPrice: Math.round(service.basePrice * 1.5), // Multiplier for instant
        status: 'confirmed', // Initially confirmed, will trigger assignment
        paymentStatus: 'pending',
        arrivalOtp,
        closingOtp,
        patientNotes,
        checkinLatitude: null,
        checkinLongitude: null,
        checkinAt: null,
        rejectionReason: null,
        rejectedAt: null
      };

      // We use Supabase RPC or just sequential inserts. Sequential is fine for MVP.
      // Insert Booking
      const { data: booking, error: bookingError } = await supabaseAdmin
        .from('bookings')
        .insert(toSnakeCase(bookingData))
        .select(`
           *,
           nurse:nurses(*)
        `)
        .single();

      if (bookingError) throw bookingError;

      // 4. Create Nurse Assignment
      const assignmentData = {
        booking_id: booking.id,
        nurse_id: nurseId,
        status: 'accepted', // Auto-accepted for instant care
        assigned_at: new Date().toISOString(),
        accepted_at: new Date().toISOString()
      };

      const { error: assignmentError } = await supabaseAdmin
        .from('nurse_assignments')
        .insert(assignmentData);

      if (assignmentError) {
        // Rollback booking if assignment fails (Best effort)
        console.error('Failed to create assignment, rolling back booking...', assignmentError);
        await supabaseAdmin.from('bookings').delete().eq('id', booking.id);
        throw assignmentError;
      }

      console.log('[Instant Care] Success. Booking:', booking.id);
      res.status(201).json(booking);

    } catch (error: any) {
      console.error('[Instant Care] Error:', error);
      res.status(500).json({ error: error.message || "Failed to create instant booking" });
    }
  });

  // Cancel Booking (with checks)
  app.post("/api/bookings/:id/cancel", async (req, res) => {
    try {
      const { cancellationReason } = req.body;
      const bookingId = req.params.id;

      // Check current status
      const { data: booking, error: fetchError } = await supabaseAdmin
        .from('bookings')
        .select('status')
        .eq('id', bookingId)
        .single();

      if (fetchError || !booking) return res.status(404).json({ error: "Booking not found" });

      const allowedStatuses = ['pending', 'confirmed', 'en_route', 'en-route', 'accepted'];
      if (!allowedStatuses.includes(booking.status)) {
        return res.status(400).json({
          error: "Cannot cancel booking at this stage.",
          currentStatus: booking.status
        });
      }

      // Update Booking Status
      const { data: updated, error: updateError } = await supabaseAdmin
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', bookingId)
        .select()
        .single();

      if (updateError) throw updateError;

      // Also update Nurse Assignment if exists
      await supabaseAdmin
        .from('nurse_assignments')
        .update({
          status: 'cancelled',
          rejection_reason: cancellationReason || 'User cancelled'
        })
        .eq('booking_id', bookingId);

      res.json(updated);

    } catch (error: any) {
      console.error('[Cancel Booking] Error:', error);
      res.status(500).json({ error: error.message });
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

  // Get assignments for a nurse (Refactored for v2.0)
  app.get("/api/nurse/:nurseId/assignments", async (req, res) => {
    try {
      // Fetch from nurse_assignments table joined with bookings
      const { data: assignments, error } = await supabaseAdmin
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

      // Transform if necessary, but returning direct shape is often cleaner.
      // Frontend expects { id, booking_id, status, booking: {...} }
      // The query above returns exactly that structure (assignment has id, booking_id, status, and linked booking).

      // We might need to map snake_case to camelCase if frontend strictness requires it, 
      // but usually `toCamelCase` is handled in frontend api layer.
      // However, the previous implementation did manual mapping. Let's send raw and let frontend handle or map here.
      // To be safe and compatible with existing `NurseDashboard.tsx`:

      const mappedAssignments = assignments?.map(a => ({
        id: a.id,
        booking_id: a.booking_id,
        nurse_id: a.nurse_id,
        status: a.status,
        assigned_at: a.assigned_at,
        accepted_at: a.accepted_at,
        checkin_at: a.checkin_at,
        completed_at: a.completed_at,
        booking: a.booking
      })) || [];

      res.json(mappedAssignments);
    } catch (error) {
      console.error('Assignments Error:', error);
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
      } else if (status === 'rejected') {
        console.log(`[Reassignment] Assignment ${req.params.id} rejected. Booking ID: ${data.booking_id}`);
        try {
          // 1. Fetch booking with address and service
          const { data: booking, error: bookingError } = await supabaseAdmin
            .from('bookings')
            .select('*, address:addresses(*), service:services(*)')
            .eq('id', data.booking_id)
            .single();

          if (bookingError || !booking) {
            console.error('[Reassignment] Failed to fetch booking details:', bookingError);
            return;
          }



          // 2. Find available alternative nurses
          const lat = parseFloat(booking.address.lat);
          const lng = parseFloat(booking.address.lng);
          const serviceId = booking.service_id;
          const point: [number, number] = [lng, lat];

          // Fetch active Serviceable Areas
          const { data: areas, error: areaError } = await supabaseAdmin
            .from('serviceable_areas')
            .select('*')
            .eq('active', true);

          if (areaError) throw areaError;

          let matchedArea = null;
          for (const area of areas) {
            if (!area.geometry) continue;
            const polygon = parseGeoJSON(area.geometry);
            for (const poly of polygon) {
              if (isPointInPolygon(point, poly)) {
                matchedArea = area;
                break;
              }
            }
            if (matchedArea) break;
          }

          if (matchedArea) {

            // Find providers in this area
            const { data: areaAssignments } = await supabaseAdmin
              .from('provider_service_areas')
              .select('provider_id')
              .eq('area_id', matchedArea.id)
              .eq('provider_type', 'nurse');

            if (areaAssignments && areaAssignments.length > 0) {
              const areaProviderIds = areaAssignments.map(a => a.provider_id);

              // Filter by service
              const { data: serviceAssignments } = await supabaseAdmin
                .from('provider_services')
                .select('provider_id')
                .eq('service_id', serviceId)
                .eq('provider_type', 'nurse')
                .in('provider_id', areaProviderIds);

              if (serviceAssignments && serviceAssignments.length > 0) {
                const validProviderIds = serviceAssignments.map(s => s.provider_id);


                // Fetch nurses who are available and NOT the one who rejected
                const { data: altNurses } = await supabaseAdmin
                  .from('nurses')
                  .select('*')
                  .in('id', validProviderIds)
                  .eq('available', true)
                  .neq('id', data.nurse_id);

                if (altNurses && altNurses.length > 0) {
                  // Pick the first available alternative nurse
                  const nextNurse = altNurses[0];
                  console.log(`[Reassignment] Found replacement nurse: ${nextNurse.name} (${nextNurse.id})`);

                  // Create new pending assignment for the replacement nurse
                  const { error: newAssignError } = await supabaseAdmin
                    .from('nurse_assignments')
                    .insert({
                      booking_id: booking.id,
                      nurse_id: nextNurse.id,
                      status: 'pending',
                      assigned_at: new Date().toISOString()
                    });

                  if (!newAssignError) {
                    // Update booking specifically with the new nurse ID
                    await supabaseAdmin
                      .from('bookings')
                      .update({ nurse_id: nextNurse.id })
                      .eq('id', booking.id);

                    console.log(`[Reassignment] Successfully reassigned booking ${booking.id} to ${nextNurse.id}`);
                    return;
                  } else {
                    console.error('[Reassignment] Failed to create new assignment:', newAssignError);
                  }
                }
              }
            }
          }

          // If we reach here, no nurse was found or logic fell through
          console.log(`[Reassignment] No alternative nurse found for booking ${booking.id}. Updating status to rescheduling_required.`);
          await supabaseAdmin
            .from('bookings')
            .update({ status: 'rescheduling_required' })
            .eq('id', booking.id);

        } catch (reassignError) {
          console.error('[Reassignment] Error during auto-reassignment:', reassignError);
        }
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

  // --- Phase 6: Nurse Dashboard Enhancements ---

  // Get inventory assigned to nurse
  app.get("/api/nurse/:nurseId/inventory", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('consumable_tracking')
        .select(`
          *,
          consumable: consumables(*)
        `)
        .eq('assigned_to_nurse_id', req.params.nurseId)
        .eq('status', 'available');

      if (error) return res.status(500).json({ error: error.message });
      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch inventory" });
    }
  });

  // Get assigned serviceable areas for nurse
  app.get("/api/nurse/:nurseId/areas", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('provider_service_areas')
        .select(`
          *,
          area: serviceable_areas(*)
        `)
        .eq('provider_id', req.params.nurseId)
        .eq('provider_type', 'nurse');

      if (error) return res.status(500).json({ error: error.message });
      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch areas" });
    }
  });

  // Get authorized services for nurse
  app.get("/api/nurse/:nurseId/services", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('provider_services')
        .select(`
          *,
          service: services(*)
        `)
        .eq('provider_id', req.params.nurseId)
        .eq('provider_type', 'nurse');

      if (error) return res.status(500).json({ error: error.message });
      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch services" });
    }
  });

  // Update authorized services for nurse
  app.post("/api/nurse/:nurseId/services", async (req, res) => {
    try {
      const { serviceIds } = req.body;
      const nurseId = req.params.nurseId;

      // 1. Delete existing authorized services
      const { error: deleteError } = await supabaseAdmin
        .from('provider_services')
        .delete()
        .eq('provider_id', nurseId)
        .eq('provider_type', 'nurse');

      if (deleteError) throw deleteError;

      // 2. Insert new ones
      if (serviceIds && serviceIds.length > 0) {
        const insertData = serviceIds.map((sid: string) => ({
          provider_id: nurseId,
          provider_type: 'nurse',
          service_id: sid
        }));

        const { error: insertError } = await supabaseAdmin
          .from('provider_services')
          .insert(insertData);

        if (insertError) throw insertError;
      }

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Go Live for Instant Care (Geolocation Check)
  app.post("/api/nurse/:nurseId/go-live", async (req, res) => {
    try {
      const { lat, lng, isOnline } = req.body;
      const nurseId = req.params.nurseId;

      console.log(`[GoLive] Nurse ${nurseId} requesting isOnline=${isOnline} at ${lat}, ${lng}`);

      let isInside = false;

      if (isOnline) {
        // ALWAYS update availability and location if going online
        const { error: updateError } = await supabaseAdmin
          .from('nurses')
          .update({
            available: true,
            latitude: lat?.toString() || null,
            longitude: lng?.toString() || null,
            last_location_update: new Date().toISOString()
          })
          .eq('id', nurseId);

        if (updateError) throw updateError;

        // Verify location against assigned areas for INSTANT CARE eligibility only
        const { data: areas, error } = await supabaseAdmin
          .from('provider_service_areas')
          .select(`
            area: serviceable_areas(*)
          `)
          .eq('provider_id', nurseId)
          .eq('provider_type', 'nurse');

        if (error) {
          console.error('[GoLive] Database error:', error);
          throw error;
        }

        for (const item of (areas || [])) {
          const area: any = item.area;
          const boundary = area?.geometry || area?.polygon;
          if (boundary) {
            const polygons = parseGeoJSON(boundary);
            for (const poly of polygons) {
              if (isPointInPolygon([parseFloat(lng), parseFloat(lat)], poly)) {
                isInside = true;
                break;
              }
            }
          }
          if (isInside) break;
        }

        console.log(`[GoLive] Nurse ${nurseId} online. Instant Care Eligible: ${isInside}`);
      } else {
        // Going offline
        const { error: updateError } = await supabaseAdmin
          .from('nurses')
          .update({ available: false })
          .eq('id', nurseId);

        if (updateError) throw updateError;
        console.log(`[GoLive] Nurse ${nurseId} went offline`);
      }

      res.json({
        success: true,
        isOnline,
        isLiveForInstantCare: isInside,
        message: isOnline && !isInside
          ? "You are online for regular bookings. You must be in your assigned area to receive Instant Care requests."
          : (isOnline ? "You are live for all service requests!" : "You are offline.")
      });
    } catch (error: any) {
      console.error('[GoLive] Fatal error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get nurse schedule (weekly shifts)
  app.get("/api/nurse/:nurseId/schedule", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('nurse_shifts')
        .select('*')
        .eq('nurse_id', req.params.nurseId)
        .eq('is_active', true);

      if (error) throw error;
      res.json(data || []);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update nurse schedule (weekly shifts)
  app.put("/api/nurse/:nurseId/schedule", async (req, res) => {
    try {
      const { shifts } = req.body; // Array of { day_of_week, start_time, end_time, is_active }
      const nurseId = req.params.nurseId;

      // Delete existing shifts
      const { error: deleteError } = await supabaseAdmin
        .from('nurse_shifts')
        .delete()
        .eq('nurse_id', nurseId);

      if (deleteError) throw deleteError;

      // Insert new shifts
      if (shifts && shifts.length > 0) {
        const { error: insertError } = await supabaseAdmin
          .from('nurse_shifts')
          .insert(shifts.map((s: any) => ({
            nurse_id: nurseId,
            day_of_week: s.dayOfWeek || s.day_of_week,
            start_time: s.startTime || s.start_time,
            end_time: s.endTime || s.end_time,
            is_active: s.isActive !== undefined ? s.isActive : (s.is_active !== undefined ? s.is_active : true)
          })));

        if (insertError) throw insertError;
      }

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get/Update specific availability slots
  app.get("/api/nurse/:nurseId/availability", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('nurse_availability')
        .select('*')
        .eq('nurse_id', req.params.nurseId)
        .gte('start_time', new Date().toISOString());

      if (error) throw error;
      res.json(data || []);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/nurse/:nurseId/availability", async (req, res) => {
    try {
      const { slots } = req.body; // Array of { start_time, end_time, status }
      const nurseId = req.params.nurseId;

      // Simplistic implementation for specific slots
      if (slots && slots.length > 0) {
        const { error: insertError } = await supabaseAdmin
          .from('nurse_availability')
          .upsert(slots.map((s: any) => ({
            nurse_id: nurseId,
            start_time: s.startTime || s.start_time,
            end_time: s.endTime || s.end_time,
            status: s.status || 'available'
          })));

        if (insertError) throw insertError;
      }

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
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

  // Booking Execution (Phases)
  app.get("/api/bookings/:id/phases", async (req, res) => {
    try {
      const [activities, consumables, vitals] = await Promise.all([
        storage.getBookingActivities(req.params.id),
        storage.getBookingConsumables(req.params.id),
        supabaseAdmin.from('vital_records').select('*').eq('booking_id', req.params.id)
      ]);
      res.json({ activities, consumables, vitals: vitals.data || [] });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch phases" });
    }
  });

  app.patch("/api/bookings/:id/activities/:activityId", async (req, res) => {
    try {
      const { status } = req.body;
      const activity = await storage.updateBookingActivity(req.params.activityId, status);
      res.json(activity);
    } catch (error) {
      res.status(500).json({ error: "Failed to update activity" });
    }
  });

  app.patch("/api/bookings/:id/consumables/:consumableId", async (req, res) => {
    try {
      const { status, quantity } = req.body;
      const consumable = await storage.updateBookingConsumable(req.params.consumableId, status);
      res.json(consumable);
    } catch (error) {
      res.status(500).json({ error: "Failed to update consumable" });
    }
  });

  // Razorpay Payment Stub
  app.post("/api/bookings/:id/create-razorpay-order", async (req, res) => {
    try {
      const booking = await storage.getBooking(req.params.id);
      if (!booking) return res.status(404).json({ error: "Booking not found" });

      // In a real app, you would use the Razorpay SDK here
      // For now, return a mock order ID
      const orderId = `order_${Math.random().toString(36).substring(7)} `;
      await storage.updateBooking(booking.id, { razorpayOrderId: orderId });

      res.json({
        id: orderId,
        amount: booking.totalPrice * 100, // Razorpay uses paise
        currency: "INR"
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to create payment order" });
    }
  });

  app.post("/api/bookings/:id/verify-payment", async (req, res) => {
    try {
      const { razorpay_payment_id, razorpay_order_id } = req.body;
      // In a real app, verify the signature here
      await storage.updateBooking(req.params.id, {
        paymentStatus: 'paid',
        razorpayPaymentId: razorpay_payment_id,
        status: 'completed'
      });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to verify payment" });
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

  // =====================
  // DOCTOR MANAGEMENT ROUTES
  // =====================

  // Get all doctors
  app.get("/api/admin/doctors", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('doctors')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching doctors:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch doctors' });
    }
  });

  // Get single doctor
  app.get("/api/admin/doctors/:id", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('doctors')
        .select('*')
        .eq('id', req.params.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return res.status(404).json({ error: 'Doctor not found' });
        }
        return res.status(500).json({ error: error.message });
      }

      res.json(data);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch doctor' });
    }
  });

  // Create doctor
  app.post("/api/admin/doctors", async (req, res) => {
    try {
      const {
        name,
        phone,
        email,
        specialization,
        qualification,
        registrationNumber,
        experience,
        city,
        state,
        pincode,
        consultationFee,
        available
      } = req.body;

      if (!name || !phone || !specialization) {
        return res.status(400).json({ error: 'name, phone, and specialization are required' });
      }

      const { data, error } = await supabaseAdmin
        .from('doctors')
        .insert({
          name,
          phone,
          email: email || null,
          specialization: Array.isArray(specialization) ? specialization : [specialization],
          qualification: qualification || null,
          registration_number: registrationNumber || null,
          experience_years: experience ? parseInt(experience) : null,
          city: city || null,
          state: state || null,
          pincode: pincode || null,
          consultation_fee: consultationFee ? parseInt(consultationFee) : 500,
          available: available !== undefined ? available : true,
          rating: '4.5',
          total_consultations: 0,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating doctor:', error);
        return res.status(500).json({ error: error.message });
      }

      res.status(201).json(data);
    } catch (error) {
      console.error('Failed to create doctor:', error);
      res.status(500).json({ error: 'Failed to create doctor' });
    }
  });

  // Update doctor
  app.put("/api/admin/doctors/:id", async (req, res) => {
    try {
      const updateData: Record<string, any> = {};
      const {
        name,
        phone,
        email,
        specialization,
        qualification,
        registrationNumber,
        experience,
        city,
        state,
        pincode,
        consultationFee,
        available
      } = req.body;

      if (name !== undefined) updateData.name = name;
      if (phone !== undefined) updateData.phone = phone;
      if (email !== undefined) updateData.email = email;
      if (specialization !== undefined) updateData.specialization = Array.isArray(specialization) ? specialization : [specialization];
      if (qualification !== undefined) updateData.qualification = qualification;
      if (registrationNumber !== undefined) updateData.registration_number = registrationNumber;
      if (experience !== undefined) updateData.experience_years = parseInt(experience);
      if (city !== undefined) updateData.city = city;
      if (state !== undefined) updateData.state = state;
      if (pincode !== undefined) updateData.pincode = pincode;
      if (consultationFee !== undefined) updateData.consultation_fee = parseInt(consultationFee);
      if (available !== undefined) updateData.available = available;

      const { data, error } = await supabaseAdmin
        .from('doctors')
        .update(updateData)
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) {
        console.error('Error updating doctor:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data);
    } catch (error) {
      console.error('Failed to update doctor:', error);
      res.status(500).json({ error: 'Failed to update doctor' });
    }
  });

  // Delete doctor
  app.delete("/api/admin/doctors/:id", async (req, res) => {
    try {
      const { error } = await supabaseAdmin
        .from('doctors')
        .delete()
        .eq('id', req.params.id);

      if (error) {
        console.error('Error deleting doctor:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete doctor' });
    }
  });

  // =====================
  // CONSUMABLES MANAGEMENT ROUTES
  // =====================

  // Get all consumables
  app.get("/api/admin/consumables", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('consumables')
        .select('*')
        .order('name', { ascending: true });

      if (error) {
        console.error('Error fetching consumables:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch consumables' });
    }
  });

  // Get consumable inventory with tracking
  app.get("/api/admin/consumables/inventory", async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('consumable_tracking')
        .select(`
          *,
          consumable: consumables(*),
          assigned_nurse: nurses(id, name)
        `)
        .order('expiry_date', { ascending: true });

      if (error) {
        console.error('Error fetching inventory:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch inventory' });
    }
  });

  // Get expiring soon consumables
  app.get("/api/admin/consumables/expiring-soon", async (req, res) => {
    try {
      const daysThreshold = parseInt(req.query.days as string) || 30;
      const thresholdDate = new Date();
      thresholdDate.setDate(thresholdDate.getDate() + daysThreshold);

      const { data, error } = await supabaseAdmin
        .from('consumable_tracking')
        .select(`
    *,
    consumable: consumables(*)
        `)
        .eq('status', 'available')
        .lte('expiry_date', thresholdDate.toISOString())
        .order('expiry_date', { ascending: true });

      if (error) {
        console.error('Error fetching expiring consumables:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch expiring consumables' });
    }
  });

  // Create consumable
  app.post("/api/admin/consumables", async (req, res) => {
    try {
      const { sku, name, category, basePrice, brand, type } = req.body;

      if (!sku || !name || !category) {
        return res.status(400).json({ error: 'sku, name, and category are required' });
      }

      const { data, error } = await supabaseAdmin
        .from('consumables')
        .insert({
          sku,
          name,
          category,
          base_price: basePrice ? parseInt(basePrice) : 0,
          brand: brand || null,
          type: type || null,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating consumable:', error);
        return res.status(500).json({ error: error.message });
      }

      res.status(201).json(data);
    } catch (error) {
      console.error('Failed to create consumable:', error);
      res.status(500).json({ error: 'Failed to create consumable' });
    }
  });

  // Update consumable
  app.put("/api/admin/consumables/:id", async (req, res) => {
    try {
      const updateData: Record<string, any> = {};
      const { sku, name, category, basePrice, brand, type } = req.body;

      if (sku !== undefined) updateData.sku = sku;
      if (name !== undefined) updateData.name = name;
      if (category !== undefined) updateData.category = category;
      if (basePrice !== undefined) updateData.base_price = parseInt(basePrice);
      if (brand !== undefined) updateData.brand = brand;
      if (type !== undefined) updateData.type = type;

      const { data, error } = await supabaseAdmin
        .from('consumables')
        .update(updateData)
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) {
        console.error('Error updating consumable:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json(data);
    } catch (error) {
      console.error('Failed to update consumable:', error);
      res.status(500).json({ error: 'Failed to update consumable' });
    }
  });

  // Delete consumable
  app.delete("/api/admin/consumables/:id", async (req, res) => {
    try {
      const { error } = await supabaseAdmin
        .from('consumables')
        .delete()
        .eq('id', req.params.id);

      if (error) {
        console.error('Error deleting consumable:', error);
        return res.status(500).json({ error: error.message });
      }

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete consumable' });
    }
  });

  // Generate QR codes for consumable batch
  app.post("/api/admin/consumables/generate-qr-batch", async (req, res) => {
    try {
      const { consumableId, quantity, batchNumber, expiryDate } = req.body;

      if (!consumableId || !quantity || !batchNumber || !expiryDate) {
        return res.status(400).json({ error: 'consumableId, quantity, batchNumber, and expiryDate are required' });
      }

      // Get consumable details
      const { data: consumable, error: consumableError } = await supabaseAdmin
        .from('consumables')
        .select('*')
        .eq('id', consumableId)
        .single();

      if (consumableError || !consumable) {
        return res.status(404).json({ error: 'Consumable not found' });
      }

      // Generate serial numbers and create tracking entries
      const trackingEntries = [];
      const qrCodes = [];

      for (let i = 1; i <= quantity; i++) {
        const serialNumber = `${consumable.sku} -${batchNumber} -${String(i).padStart(4, '0')} `;

        trackingEntries.push({
          consumable_id: consumableId,
          serial_number: serialNumber,
          batch_number: batchNumber,
          expiry_date: expiryDate,
          status: 'available',
        });

        qrCodes.push({
          serialNumber,
          qrData: JSON.stringify({
            id: consumableId,
            sku: consumable.sku,
            name: consumable.name,
            serial: serialNumber,
            batch: batchNumber,
            expiry: expiryDate,
          })
        });
      }

      // Insert tracking entries
      const { data, error } = await supabaseAdmin
        .from('consumable_tracking')
        .insert(trackingEntries)
        .select();

      if (error) {
        console.error('Error creating tracking entries:', error);
        return res.status(500).json({ error: error.message });
      }

      res.status(201).json({
        message: `Generated ${quantity} QR codes for ${consumable.name}`,
        qrCodes,
        trackingEntries: data,
      });
    } catch (error) {
      console.error('Failed to generate QR batch:', error);
      res.status(500).json({ error: 'Failed to generate QR batch' });
    }
  });

  // Scan and validate QR code
  app.post("/api/consumables/scan-qr", async (req, res) => {
    try {
      const { qrData, bookingId, nurseId } = req.body;

      if (!qrData) {
        return res.status(400).json({ error: 'qrData is required' });
      }

      const parsedData = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
      const { serial } = parsedData;

      // Get tracking entry
      const { data: tracking, error: trackingError } = await supabaseAdmin
        .from('consumable_tracking')
        .select(`
  *,
  consumable: consumables(*)
    `)
        .eq('serial_number', serial)
        .single();

      if (trackingError || !tracking) {
        return res.status(404).json({ error: 'Invalid QR code or consumable not found' });
      }

      // Check if already used
      if (tracking.status === 'used') {
        return res.status(400).json({
          error: 'Consumable already used',
          usedAt: tracking.used_at,
          usedInBooking: tracking.booking_id,
        });
      }

      // Check expiry
      if (new Date(tracking.expiry_date) < new Date()) {
        return res.status(400).json({
          error: 'Consumable expired',
          expiryDate: tracking.expiry_date,
        });
      }

      // Mark as used if bookingId provided
      if (bookingId) {
        const { error: updateError } = await supabaseAdmin
          .from('consumable_tracking')
          .update({
            status: 'used',
            used_at: new Date().toISOString(),
            booking_id: bookingId,
            used_by_nurse_id: nurseId || null,
          })
          .eq('id', tracking.id);

        if (updateError) {
          console.error('Error marking consumable as used:', updateError);
          return res.status(500).json({ error: 'Failed to mark consumable as used' });
        }
      }

      res.json({
        valid: true,
        consumable: tracking.consumable,
        tracking: {
          serialNumber: tracking.serial_number,
          batchNumber: tracking.batch_number,
          expiryDate: tracking.expiry_date,
          status: bookingId ? 'used' : tracking.status,
        }
      });
    } catch (error) {
      console.error('Failed to scan QR code:', error);
      res.status(500).json({ error: 'Failed to scan QR code' });
    }
  });

  // =====================
  // PROVIDER ASSIGNMENT ROUTES
  // =====================

  // Get provider assignments
  app.get("/api/admin/providers/:type/:id/assignments", async (req, res) => {
    try {
      const { type, id } = req.params;

      if (type !== 'nurse' && type !== 'doctor') {
        return res.status(400).json({ error: "Invalid provider type" });
      }

      // Fetch assigned areas
      const { data: areas, error: areaError } = await supabaseAdmin
        .from('provider_service_areas')
        .select('area_id')
        .eq('provider_id', id)
        .eq('provider_type', type);

      if (areaError) throw areaError;

      // Fetch assigned services
      const { data: services, error: serviceError } = await supabaseAdmin
        .from('provider_services')
        .select('service_id')
        .eq('provider_id', id)
        .eq('provider_type', type);

      if (serviceError) throw serviceError;

      res.json({
        areaIds: areas.map(a => a.area_id),
        serviceIds: services.map(s => s.service_id)
      });
    } catch (error) {
      console.error("Error fetching assignments:", error);
      res.status(500).json({ error: "Failed to fetch assignments" });
    }
  });

  // Update provider area assignments
  app.post("/api/admin/providers/:type/:id/areas", async (req, res) => {
    try {
      const { type, id } = req.params;
      const { areaIds } = req.body; // Array of UUIDs

      if (type !== 'nurse' && type !== 'doctor') {
        return res.status(400).json({ error: "Invalid provider type" });
      }
      if (!Array.isArray(areaIds)) {
        return res.status(400).json({ error: "areaIds must be an array" });
      }

      // 1. Delete existing
      const { error: deleteError } = await supabaseAdmin
        .from('provider_service_areas')
        .delete()
        .eq('provider_id', id)
        .eq('provider_type', type);

      if (deleteError) throw deleteError;

      // 2. Insert new (if any)
      if (areaIds.length > 0) {
        const toInsert = areaIds.map(areaId => ({
          provider_id: id,
          provider_type: type,
          area_id: areaId
        }));

        const { error: insertError } = await supabaseAdmin
          .from('provider_service_areas')
          .insert(toInsert);

        if (insertError) throw insertError;
      }

      res.json({ success: true, count: areaIds.length });
    } catch (error) {
      console.error("Error updating area assignments:", error);
      res.status(500).json({ error: "Failed to update area assignments" });
    }
  });

  // Update provider service assignments
  app.post("/api/admin/providers/:type/:id/services", async (req, res) => {
    try {
      const { type, id } = req.params;
      const { serviceIds } = req.body;

      if (type !== 'nurse' && type !== 'doctor') {
        return res.status(400).json({ error: "Invalid provider type" });
      }
      if (!Array.isArray(serviceIds)) {
        return res.status(400).json({ error: "serviceIds must be an array" });
      }

      // 1. Delete existing
      const { error: deleteError } = await supabaseAdmin
        .from('provider_services')
        .delete()
        .eq('provider_id', id)
        .eq('provider_type', type);

      if (deleteError) throw deleteError;

      // 2. Insert new
      if (serviceIds.length > 0) {
        const toInsert = serviceIds.map(serviceId => ({
          provider_id: id,
          provider_type: type,
          service_id: serviceId
        }));

        const { error: insertError } = await supabaseAdmin
          .from('provider_services')
          .insert(toInsert);

        if (insertError) throw insertError;
      }

      res.json({ success: true, count: serviceIds.length });
    } catch (error) {
      console.error("Error updating service assignments:", error);
      res.status(500).json({ error: "Failed to update service assignments" });
    }
  });

  // =====================
  // SERVICE AVAILABILITY & MATCHING
  // =====================

  app.post("/api/check-service-availability", async (req, res) => {
    try {
      const { lat, lng, serviceId } = req.body;

      if (!lat || !lng || !serviceId) {
        return res.status(400).json({ error: "Missing lat, lng, or serviceId" });
      }

      const point: [number, number] = [parseFloat(lng), parseFloat(lat)];

      // 1. Fetch active Serviceable Areas
      const { data: areas, error: areaError } = await supabaseAdmin
        .from('serviceable_areas')
        .select('*')
        .eq('active', true);

      if (areaError) throw areaError;

      let matchedArea = null;
      for (const area of areas) {
        if (!area.geometry) continue;
        const polygon = parseGeoJSON(area.geometry);
        // Check if Point is inside Polygon
        // Currently supporting single Polygon feature. 
        // parseGeoJSON returns array of polygons (for MultiPolygon support)
        // We check if point is in ANY of the polygons defined by the geometry
        for (const poly of polygon) {
          if (isPointInPolygon(point, poly)) {
            matchedArea = area;
            break;
          }
        }
        if (matchedArea) break;
      }

      if (!matchedArea) {
        return res.json({
          serviceable: false,
          message: "Location is outside our service zones."
        });
      }

      // 2. Find Providers (Nurses) assigned to this Area
      // provider_type = 'nurse'
      const { data: areaAssignments, error: assignError } = await supabaseAdmin
        .from('provider_service_areas')
        .select('provider_id')
        .eq('area_id', matchedArea.id)
        .eq('provider_type', 'nurse');

      if (assignError) throw assignError;

      const areaProviderIds = areaAssignments.map(a => a.provider_id);

      if (areaProviderIds.length === 0) {
        return res.json({
          serviceable: true,
          areaId: matchedArea.id,
          areaName: matchedArea.name,
          availableProviders: [],
          message: "Service is available in this area, but no nurses are currently assigned."
        });
      }

      // 3. Filter Providers who offer this Service
      const service = await storage.getService(serviceId);
      const isImmediate = service?.immediateCareEligible || false;

      const { data: serviceAssignments, error: serviceError } = await supabaseAdmin
        .from('provider_services')
        .select('provider_id')
        .eq('service_id', serviceId)
        .eq('provider_type', 'nurse')
        .in('provider_id', areaProviderIds);

      if (serviceError) throw serviceError;

      const validProviderIds = serviceAssignments.map(s => s.provider_id);

      if (validProviderIds.length === 0) {
        return res.json({
          serviceable: true,
          areaId: matchedArea.id,
          areaName: matchedArea.name,
          availableProviders: [],
          message: "Service is supported in this area, but no assigned nurses offer this specific service."
        });
      }

      // 4. Fetch Details of Valid Providers
      let query = supabaseAdmin
        .from('nurses')
        .select('*')
        .in('id', validProviderIds)
        .eq('available', true);

      const { data: nurses, error: nurseError } = await query.limit(20);

      if (nurseError) throw nurseError;

      // 5. Final Filtering for Immediate Care (Presence Requirement)
      let finalNurses = nurses || [];
      if (isImmediate) {
        finalNurses = (nurses || []).filter(nurse => {
          if (!nurse.latitude || !nurse.longitude) return false;

          // Check if nurse is still in the matched area
          const nursePoint: [number, number] = [parseFloat(nurse.longitude), parseFloat(nurse.latitude)];
          const polygons = parseGeoJSON(matchedArea.geometry);
          for (const poly of polygons) {
            if (isPointInPolygon(nursePoint, poly)) return true;
          }
          return false;
        });
      }

      // Randomize nurse order for fair distribution of bookings
      const shuffledNurses = finalNurses.sort(() => Math.random() - 0.5);

      res.json({
        serviceable: true,
        areaId: matchedArea.id,
        areaName: matchedArea.name,
        availableProviders: shuffledNurses,
        isImmediate: isImmediate,
        immediateCarePriceMultiplier: service?.immediateCarePriceMultiplier || 1.5
      });

    } catch (error: any) {
      console.error("Error checking availability:", error);
      res.status(500).json({ error: "Internal server error during availability check" });
    }
  });

  // =====================
  // ANALYTICS ROUTES
  // =====================

  app.get("/api/admin/analytics/dashboard", async (req, res) => {
    try {
      // Fetch all bookings slightly optimized
      const { data: bookings, error } = await supabaseAdmin
        .from('bookings')
        .select('id, total_price, status, scheduled_date, service_name, created_at');

      if (error) throw error;

      // 1. Calculate Status Distribution
      const statusDistribution = bookings.reduce((acc: any, booking) => {
        const status = booking.status || 'unknown';
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {});

      // 2. Calculate Revenue & Revenue Trend (Last 30 days)
      const now = new Date();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(now.getDate() - 30);

      const revenueTrendMap: Record<string, number> = {};
      let totalRevenue = 0;

      bookings.forEach(booking => {
        if (booking.status === 'completed' && booking.total_price) {
          totalRevenue += booking.total_price;

          const date = new Date(booking.scheduled_date).toLocaleDateString('en-CA'); // YYYY-MM-DD
          revenueTrendMap[date] = (revenueTrendMap[date] || 0) + booking.total_price;
        }
      });

      // Fill in missing days for the last 30 days
      const revenueTrend = [];
      for (let d = new Date(thirtyDaysAgo); d <= now; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toLocaleDateString('en-CA');
        revenueTrend.push({
          date: dateStr,
          revenue: revenueTrendMap[dateStr] || 0
        });
      }

      // 3. Top Services
      const serviceCount: Record<string, number> = {};
      bookings.forEach(booking => {
        const name = booking.service_name || 'Unknown';
        serviceCount[name] = (serviceCount[name] || 0) + 1;
      });

      const topServices = Object.entries(serviceCount)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      res.json({
        totalBookings: bookings.length,
        statusDistribution,
        totalRevenue,
        revenueTrend, // Last 30 days
        topServices
      });
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ error: "Failed to fetch analytics data" });
    }
  });

  // Register service management routes
  app.use(serviceManagementRoutes);

  return httpServer;
}