import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, uuid } from "drizzle-orm/pg-core";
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

export const insertProfileSchema = createInsertSchema(profiles).omit({ createdAt: true });
export const insertServiceableAreaSchema = createInsertSchema(serviceableAreas).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAddressSchema = createInsertSchema(addresses).omit({ id: true, createdAt: true });
export const insertNurseSchema = createInsertSchema(nurses).omit({ id: true, createdAt: true });
export const insertBookingSchema = createInsertSchema(bookings).omit({ id: true, createdAt: true });
export const insertAvailabilitySchema = createInsertSchema(availability).omit({ id: true });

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