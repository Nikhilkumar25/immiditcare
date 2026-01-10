import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, uuid, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  phone: text("phone"),
  fullName: text("full_name"),
  email: text("email"),
  age: integer("age"),
  gender: text("gender"),
  bloodGroup: text("blood_group"),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const serviceableAreas = pgTable("serviceable_areas", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  active: boolean("active").default(true).notNull(),
  geometry: text("geometry").notNull(), // GeoJSON polygon - actual PostGIS geometry in Supabase
  version: integer("version").default(1).notNull(),
  createdBy: uuid("created_by").references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const addresses = pgTable("addresses", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  label: text("label").notNull(),
  full: text("full").notNull(),
  houseNumber: text("house_number"),
  floorNumber: text("floor_number"),
  landmark: text("landmark"),
  city: text("city"),
  state: text("state"),
  pincode: text("pincode"),
  latitude: text("latitude"),
  longitude: text("longitude"),
  isDefault: boolean("is_default").default(false),
  isServiceable: boolean("is_serviceable").default(false),
  serviceableAreaId: uuid("serviceable_area_id").references(() => serviceableAreas.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const nurses = pgTable("nurses", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id").references(() => profiles.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  experience: text("experience").notNull(),
  specializations: text("specializations").array().notNull(),
  rating: text("rating").notNull().default("4.5"),
  reviews: integer("reviews").notNull().default(0),
  verified: boolean("verified").default(false),
  available: boolean("available").default(true),
  status: text("status").notNull().default("pending"),
  bio: text("bio"),
  govtIdNumber: text("govt_id_number"),
  govtIdUrl: text("govt_id_url"),
  certificationUrl: text("certification_url"),
  photoUrl: text("photo_url"),
  city: text("city"),
  state: text("state"),
  pincode: text("pincode"),
  latitude: text("latitude"),
  longitude: text("longitude"),
  rejectionReason: text("rejection_reason"),
  approvedAt: timestamp("approved_at"),
  approvedBy: uuid("approved_by").references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  nurseId: uuid("nurse_id").references(() => nurses.id, { onDelete: 'set null' }),
  addressId: uuid("address_id").references(() => addresses.id, { onDelete: 'set null' }),
  serviceType: text("service_type").notNull(),
  serviceName: text("service_name").notNull(),
  scheduledDate: timestamp("scheduled_date").notNull(),
  scheduledTime: text("scheduled_time").notNull(),
  duration: text("duration").notNull(),
  basePrice: integer("base_price").notNull(),
  addons: text("addons").array().default(sql`ARRAY[]::text[]`),
  totalPrice: integer("total_price").notNull(),
  prescriptionUrl: text("prescription_url"),
  patientNotes: text("patient_notes"),
  status: text("status").notNull().default("pending"),
  rating: integer("rating"),
  feedback: text("feedback"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const availability = pgTable("availability", {
  id: uuid("id").primaryKey().defaultRandom(),
  nurseId: uuid("nurse_id").notNull().references(() => nurses.id, { onDelete: 'cascade' }),
  date: timestamp("date").notNull(),
  timeSlot: text("time_slot").notNull(),
  isBooked: boolean("is_booked").default(false),
  bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: 'set null' }),
});

export const nurseAssignments = pgTable("nurse_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  nurseId: uuid("nurse_id").notNull().references(() => nurses.id, { onDelete: 'cascade' }),
  status: text("status").notNull().default("pending"),
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
  acceptedAt: timestamp("accepted_at"),
  rejectedAt: timestamp("rejected_at"),
  rejectionReason: text("rejection_reason"),
  checkinAt: timestamp("checkin_at"),
  checkinLatitude: text("checkin_latitude"),
  checkinLongitude: text("checkin_longitude"),
  checkoutAt: timestamp("checkout_at"),
  completedAt: timestamp("completed_at"),
});

export const vitalRecords = pgTable("vital_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  nurseId: uuid("nurse_id").notNull().references(() => nurses.id, { onDelete: 'cascade' }),
  bloodPressureSystolic: integer("blood_pressure_systolic"),
  bloodPressureDiastolic: integer("blood_pressure_diastolic"),
  pulse: integer("pulse"),
  temperature: text("temperature"),
  oxygenSaturation: integer("oxygen_saturation"),
  respirationRate: integer("respiration_rate"),
  weight: text("weight"),
  bloodGlucose: integer("blood_glucose"),
  notes: text("notes"),
  recordedAt: timestamp("recorded_at").defaultNow().notNull(),
});

export const careNotes = pgTable("care_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  nurseId: uuid("nurse_id").notNull().references(() => nurses.id, { onDelete: 'cascade' }),
  noteText: text("note_text").notNull(),
  attachments: text("attachments").array().default(sql`ARRAY[]::text[]`),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const patientFeedback = pgTable("patient_feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  patientId: uuid("patient_id").notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  nurseId: uuid("nurse_id").notNull().references(() => nurses.id, { onDelete: 'cascade' }),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertProfileSchema = createInsertSchema(profiles).omit({ createdAt: true });
export const insertServiceableAreaSchema = createInsertSchema(serviceableAreas).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAddressSchema = createInsertSchema(addresses).omit({ id: true, createdAt: true });
export const insertNurseSchema = createInsertSchema(nurses).omit({ id: true, createdAt: true });
export const insertBookingSchema = createInsertSchema(bookings).omit({ id: true, createdAt: true });
export const insertAvailabilitySchema = createInsertSchema(availability).omit({ id: true });
export const insertNurseAssignmentSchema = createInsertSchema(nurseAssignments).omit({ id: true, assignedAt: true });
export const insertVitalRecordSchema = createInsertSchema(vitalRecords).omit({ id: true, recordedAt: true });
export const insertCareNoteSchema = createInsertSchema(careNotes).omit({ id: true, createdAt: true });
export const insertPatientFeedbackSchema = createInsertSchema(patientFeedback).omit({ id: true, createdAt: true });

export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;

export type ServiceableArea = typeof serviceableAreas.$inferSelect;
export type InsertServiceableArea = z.infer<typeof insertServiceableAreaSchema>;

export type Address = typeof addresses.$inferSelect;
export type InsertAddress = z.infer<typeof insertAddressSchema>;

export type Nurse = typeof nurses.$inferSelect;
export type InsertNurse = z.infer<typeof insertNurseSchema>;

export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;

export type Availability = typeof availability.$inferSelect;
export type InsertAvailability = z.infer<typeof insertAvailabilitySchema>;

export type NurseAssignment = typeof nurseAssignments.$inferSelect;
export type InsertNurseAssignment = z.infer<typeof insertNurseAssignmentSchema>;

export type VitalRecord = typeof vitalRecords.$inferSelect;
export type InsertVitalRecord = z.infer<typeof insertVitalRecordSchema>;

export type CareNote = typeof careNotes.$inferSelect;
export type InsertCareNote = z.infer<typeof insertCareNoteSchema>;

export type PatientFeedback = typeof patientFeedback.$inferSelect;
export type InsertPatientFeedback = z.infer<typeof insertPatientFeedbackSchema>;