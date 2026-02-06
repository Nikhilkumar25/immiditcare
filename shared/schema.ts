import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, uuid, decimal, jsonb } from "drizzle-orm/pg-core";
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
  immediateCareResponseTimeMinutes: integer("immediate_care_response_time_minutes").default(20),
  immediateCareRadiusMeters: integer("immediate_care_radius_meters").default(5000),
  createdBy: uuid("created_by").references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const services = pgTable("services", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  basePrice: integer("base_price").notNull(),
  duration: text("duration").notNull(),
  icon: text("icon").notNull(),
  prescriptionRequired: boolean("prescription_required").default(false).notNull(),
  requiredMaterials: text("required_materials").array().default(sql`ARRAY[]::text[]`),
  mandatoryVitals: text("mandatory_vitals").array().default(sql`ARRAY[]::text[]`),
  mandatoryActivities: text("mandatory_activities").array().default(sql`ARRAY[]::text[]`),
  mandatoryConsumables: text("mandatory_consumables").array().default(sql`ARRAY[]::text[]`),
  mustCarryChecklist: jsonb("must_carry_checklist").default([]),
  procedureSteps: jsonb("procedure_steps").default([]),
  optionalAddons: jsonb("optional_addons").default([]),
  doctorRecommendedAddons: jsonb("doctor_recommended_addons").default([]),
  requiresDoctor: boolean("requires_doctor").default(false),
  immediateCareEligible: boolean("immediate_care_eligible").default(false),
  immediateCarePriceMultiplier: decimal("immediate_care_price_multiplier").default("1.5"),
  active: boolean("active").default(true).notNull(),
  popular: boolean("popular").default(false).notNull(),
  addOns: jsonb("add_ons").default([]),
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
  lastLocationUpdate: timestamp("last_location_update"),
  rejectionReason: text("rejection_reason"),
  approvedAt: timestamp("approved_at"),
  approvedBy: uuid("approved_by").references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const doctors = pgTable("doctors", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id").references(() => profiles.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  specialization: text("specialization").array().notNull().default(sql`ARRAY[]::text[]`),
  qualification: text("qualification"),
  registrationNumber: text("registration_number"),
  experienceYears: integer("experience_years"),
  city: text("city"),
  state: text("state"),
  pincode: text("pincode"),
  consultationFee: integer("consultation_fee").notNull().default(500),
  available: boolean("available").notNull().default(true),
  rating: text("rating").notNull().default("4.5"),
  totalConsultations: integer("total_consultations").notNull().default(0),
  bio: text("bio"),
  photoUrl: text("photo_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  nurseId: uuid("nurse_id").references(() => nurses.id, { onDelete: 'set null' }),
  addressId: uuid("address_id").references(() => addresses.id, { onDelete: 'set null' }),
  serviceId: uuid("service_id").references(() => services.id, { onDelete: 'set null' }),
  serviceType: text("service_type").notNull(),
  serviceName: text("service_name").notNull(),
  scheduledDate: timestamp("scheduled_date").notNull(),
  scheduledTime: text("scheduled_time").notNull(),
  duration: text("duration").notNull(),
  basePrice: integer("base_price").notNull(),
  addons: text("addons").array().default(sql`ARRAY[]::text[]`),
  totalPrice: integer("total_price").notNull(),
  arrivalOtp: text("arrival_otp"),
  closingOtp: text("closing_otp"),
  arrivalOtpVerifiedAt: timestamp("arrival_otp_verified_at"),
  closingOtpVerifiedAt: timestamp("closing_otp_verified_at"),
  approvedAddons: jsonb("approved_addons").default([]),
  addonTotalPrice: decimal("addon_total_price").default("0"),
  prescriptionUrl: text("prescription_url"),
  prescriptionStatus: text("prescription_status").notNull().default("none"), // none, pending, verified, rejected
  needsConsultation: boolean("needs_consultation").default(false).notNull(),
  consultationType: text("consultation_type"), // pre-service, during-service
  doctorPresenceRequested: boolean("doctor_presence_requested").default(false).notNull(),
  consultationPrice: integer("consultation_price").default(0).notNull(),
  paymentStatus: text("payment_status").notNull().default("pending"), // pending, paid
  razorpayOrderId: text("razorpay_order_id"),
  razorpayPaymentId: text("razorpay_payment_id"),
  patientNotes: text("patient_notes"),
  status: text("status").notNull().default("pending"),
  rating: integer("rating"),
  feedback: text("feedback"),
  checkinLatitude: text("checkin_latitude"),
  checkinLongitude: text("checkin_longitude"),
  checkinAt: timestamp("checkin_at"),
  rejectionReason: text("rejection_reason"),
  rejectedAt: timestamp("rejected_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bookingChecklists = pgTable("booking_checklists", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  checklistType: text("checklist_type").notNull(), // must_carry, procedure_step
  itemName: text("item_name").notNull(),
  itemDescription: text("item_description"),
  sequenceOrder: integer("sequence_order").default(0),
  isRequired: boolean("is_required").default(true),
  isCompleted: boolean("is_completed").default(false),
  completedAt: timestamp("completed_at"),
  completedBy: uuid("completed_by").references(() => profiles.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const doctorTasks = pgTable("doctor_tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  doctorId: uuid("doctor_id").notNull().references(() => doctors.id),
  nurseId: uuid("nurse_id").notNull().references(() => nurses.id),
  taskDescription: text("task_description").notNull(),
  priority: text("priority").default("normal"), // urgent, normal, low
  status: text("status").default("pending"), // pending, in_progress, completed, cancelled
  assignedAt: timestamp("assigned_at").defaultNow(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const bookingCommunications = pgTable("booking_communications", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  senderId: uuid("sender_id").notNull().references(() => profiles.id),
  senderRole: text("sender_role").notNull(), // customer, nurse, doctor, admin
  messageType: text("message_type").notNull(), // text, voice_call, video_call, system
  content: text("content"),
  callDurationSeconds: integer("call_duration_seconds"),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

export const serviceAddons = pgTable("service_addons", {
  id: uuid("id").primaryKey().defaultRandom(),
  serviceId: uuid("service_id").notNull().references(() => services.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  description: text("description"),
  price: integer("price").notNull(),
  addonType: text("addon_type").notNull(), // optional, doctor_recommended
  isActive: boolean("is_active").default(true),
  displayOrder: integer("display_order").default(0),
  iconUrl: text("icon_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const consumables = pgTable("consumables", {
  id: uuid("id").primaryKey().defaultRandom(),
  sku: text("sku").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  basePrice: integer("base_price").notNull().default(0),
  brand: text("brand"),
  type: text("type"),
  description: text("description"),
  unit: text("unit").default("piece"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const consumableTracking = pgTable("consumable_tracking", {
  id: uuid("id").primaryKey().defaultRandom(),
  consumableId: uuid("consumable_id").notNull().references(() => consumables.id, { onDelete: 'cascade' }),
  serialNumber: text("serial_number").notNull().unique(),
  batchNumber: text("batch_number").notNull(),
  expiryDate: timestamp("expiry_date").notNull(),
  status: text("status").notNull().default("available"), // available, used, expired, damaged
  usedAt: timestamp("used_at"),
  bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: 'set null' }),
  usedByNurseId: uuid("used_by_nurse_id").references(() => nurses.id, { onDelete: 'set null' }),
  assignedToNurseId: uuid("assigned_to_nurse_id").references(() => nurses.id, { onDelete: 'set null' }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const providerServiceAreas = pgTable("provider_service_areas", {
  id: uuid("id").primaryKey().defaultRandom(),
  providerId: uuid("provider_id").notNull(), // references nurses.id or doctors.id
  providerType: text("provider_type").notNull(), // nurse, doctor
  areaId: uuid("area_id").notNull().references(() => serviceableAreas.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const providerServices = pgTable("provider_services", {
  id: uuid("id").primaryKey().defaultRandom(),
  providerId: uuid("provider_id").notNull(), // references nurses.id or doctors.id
  providerType: text("provider_type").notNull(), // nurse, doctor
  serviceId: uuid("service_id").notNull().references(() => services.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const nurseShifts = pgTable("nurse_shifts", {
  id: uuid("id").primaryKey().defaultRandom(),
  nurseId: uuid("nurse_id").notNull().references(() => nurses.id, { onDelete: 'cascade' }),
  dayOfWeek: integer("day_of_week").notNull(), // 0-6 (Sun-Sat)
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const nurseAvailability = pgTable("nurse_availability", {
  id: uuid("id").primaryKey().defaultRandom(),
  nurseId: uuid("nurse_id").notNull().references(() => nurses.id, { onDelete: 'cascade' }),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  status: text("status").default("available"),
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

export const bookingActivities = pgTable("booking_activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  status: text("status").notNull().default("pending"), // pending, completed
  completedAt: timestamp("completed_at"),
  addedBy: text("added_by").notNull().default("system"), // system, nurse, doctor, user
  notes: text("notes"),
});

export const bookingConsumables = pgTable("booking_consumables", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  quantity: integer("quantity").notNull().default(1),
  price: integer("price").notNull().default(0),
  status: text("status").notNull().default("pending"), // pending, used
  addedBy: text("added_by").notNull().default("system"), // system, nurse, doctor, user
});

export const _serviceInterests = pgTable("service_interests", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  addressId: uuid("address_id").references(() => addresses.id, { onDelete: 'set null' }),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertServiceInterestSchema = createInsertSchema(_serviceInterests).omit({ id: true, createdAt: true });
export type ServiceInterest = typeof _serviceInterests.$inferSelect;
export type InsertServiceInterest = z.infer<typeof insertServiceInterestSchema>;

export const insertProfileSchema = createInsertSchema(profiles).omit({ createdAt: true });
export const insertServiceableAreaSchema = createInsertSchema(serviceableAreas).omit({ id: true, createdAt: true, updatedAt: true });
export const insertServiceSchema = createInsertSchema(services).omit({ id: true, createdAt: true });
export const insertAddressSchema = createInsertSchema(addresses).omit({ id: true, createdAt: true });
export const insertNurseSchema = createInsertSchema(nurses).omit({ id: true, createdAt: true });
export const insertDoctorSchema = createInsertSchema(doctors).omit({ id: true, createdAt: true, updatedAt: true });
export const insertBookingSchema = createInsertSchema(bookings).omit({ id: true, createdAt: true });
export const insertBookingChecklistSchema = createInsertSchema(bookingChecklists).omit({ id: true, createdAt: true, updatedAt: true });
export const insertDoctorTaskSchema = createInsertSchema(doctorTasks).omit({ id: true, createdAt: true, updatedAt: true });
export const insertBookingCommunicationSchema = createInsertSchema(bookingCommunications).omit({ id: true, createdAt: true });
export const insertServiceAddonSchema = createInsertSchema(serviceAddons).omit({ id: true, createdAt: true, updatedAt: true });
export const insertConsumableSchema = createInsertSchema(consumables).omit({ id: true, createdAt: true, updatedAt: true });
export const insertConsumableTrackingSchema = createInsertSchema(consumableTracking).omit({ id: true, createdAt: true });
export const insertProviderServiceAreaSchema = createInsertSchema(providerServiceAreas).omit({ id: true, createdAt: true });
export const insertProviderServiceSchema = createInsertSchema(providerServices).omit({ id: true, createdAt: true });
export const insertNurseShiftSchema = createInsertSchema(nurseShifts).omit({ id: true });
export const insertNurseAvailabilitySchema = createInsertSchema(nurseAvailability).omit({ id: true, status: true });
export const insertNurseAssignmentSchema = createInsertSchema(nurseAssignments).omit({ id: true, assignedAt: true });
export const insertVitalRecordSchema = createInsertSchema(vitalRecords).omit({ id: true, recordedAt: true });
export const insertCareNoteSchema = createInsertSchema(careNotes).omit({ id: true, createdAt: true });
export const insertPatientFeedbackSchema = createInsertSchema(patientFeedback).omit({ id: true, createdAt: true });
export const insertBookingActivitySchema = createInsertSchema(bookingActivities).omit({ id: true });
export const insertBookingConsumableSchema = createInsertSchema(bookingConsumables).omit({ id: true });

export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;

export type ServiceableArea = typeof serviceableAreas.$inferSelect;
export type InsertServiceableArea = z.infer<typeof insertServiceableAreaSchema>;

export type Service = typeof services.$inferSelect;
export type InsertService = z.infer<typeof insertServiceSchema>;

export type Address = typeof addresses.$inferSelect;
export type InsertAddress = z.infer<typeof insertAddressSchema>;

export type Nurse = typeof nurses.$inferSelect;
export type InsertNurse = z.infer<typeof insertNurseSchema>;

export type Doctor = typeof doctors.$inferSelect;
export type InsertDoctor = z.infer<typeof insertDoctorSchema>;

export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;

export type BookingChecklist = typeof bookingChecklists.$inferSelect;
export type InsertBookingChecklist = z.infer<typeof insertBookingChecklistSchema>;

export type DoctorTask = typeof doctorTasks.$inferSelect;
export type InsertDoctorTask = z.infer<typeof insertDoctorTaskSchema>;

export type BookingCommunication = typeof bookingCommunications.$inferSelect;
export type InsertBookingCommunication = z.infer<typeof insertBookingCommunicationSchema>;

export type ServiceAddon = typeof serviceAddons.$inferSelect;
export type InsertServiceAddon = z.infer<typeof insertServiceAddonSchema>;

export type Consumable = typeof consumables.$inferSelect;
export type InsertConsumable = z.infer<typeof insertConsumableSchema>;

export type ConsumableTracking = typeof consumableTracking.$inferSelect;
export type InsertConsumableTracking = z.infer<typeof insertConsumableTrackingSchema>;

export type ProviderServiceArea = typeof providerServiceAreas.$inferSelect;
export type InsertProviderServiceArea = z.infer<typeof insertProviderServiceAreaSchema>;

export type ProviderService = typeof providerServices.$inferSelect;
export type InsertProviderService = z.infer<typeof insertProviderServiceSchema>;

export type NurseShift = typeof nurseShifts.$inferSelect;
export type InsertNurseShift = z.infer<typeof insertNurseShiftSchema>;

export type NurseAvailability = typeof nurseAvailability.$inferSelect;
export type InsertNurseAvailability = z.infer<typeof insertNurseAvailabilitySchema>;

// For legacy compatibility where "Availability" might still be used
export type Availability = NurseAvailability;
export type InsertAvailability = InsertNurseAvailability;

export type NurseAssignment = typeof nurseAssignments.$inferSelect;
export type InsertNurseAssignment = z.infer<typeof insertNurseAssignmentSchema>;

export type VitalRecord = typeof vitalRecords.$inferSelect;
export type InsertVitalRecord = z.infer<typeof insertVitalRecordSchema>;

export type CareNote = typeof careNotes.$inferSelect;
export type InsertCareNote = z.infer<typeof insertCareNoteSchema>;

export type PatientFeedback = typeof patientFeedback.$inferSelect;
export type InsertPatientFeedback = z.infer<typeof insertPatientFeedbackSchema>;

export type BookingActivity = typeof bookingActivities.$inferSelect;
export type InsertBookingActivity = z.infer<typeof insertBookingActivitySchema>;

export type BookingConsumable = typeof bookingConsumables.$inferSelect;
export type InsertBookingConsumable = z.infer<typeof insertBookingConsumableSchema>;