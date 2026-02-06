import { db } from "./db";
import {
  profiles, addresses, nurses, bookings, nurseAvailability, nurseShifts, services, bookingActivities, bookingConsumables,
  doctors as doctorsTable, bookingChecklists, doctorTasks, bookingCommunications, serviceAddons,
  consumables as consumablesTable, consumableTracking, providerServiceAreas, providerServices,
  type Profile, type InsertProfile,
  type Address, type InsertAddress,
  type Nurse, type InsertNurse,
  type Booking, type InsertBooking,
  type Availability, type InsertAvailability,
  type Service, type InsertService,
  type BookingActivity, type InsertBookingActivity,
  type BookingConsumable, type InsertBookingConsumable,
  type Doctor, type InsertDoctor,
  type BookingChecklist, type InsertBookingChecklist,
  type DoctorTask, type InsertDoctorTask,
  type BookingCommunication, type InsertBookingCommunication,
  type ServiceAddon, type InsertServiceAddon,
  type Consumable, type InsertConsumable,
  type ConsumableTracking, type InsertConsumableTracking,
  type ProviderServiceArea, type InsertProviderServiceArea,
  type ProviderService, type InsertProviderService
} from "@shared/schema";
import { eq, and, gte, desc } from "drizzle-orm";

export interface IStorage {
  // Profiles
  getProfile(id: string): Promise<Profile | undefined>;
  createProfile(profile: InsertProfile): Promise<Profile>;
  updateProfile(id: string, data: Partial<InsertProfile>): Promise<Profile | undefined>;
  upsertProfile(profile: InsertProfile): Promise<Profile>;

  // Addresses
  getUserAddresses(userId: string): Promise<Address[]>;
  createAddress(address: InsertAddress): Promise<Address>;
  getAddress(id: string): Promise<Address | undefined>;

  // Nurses
  getNurses(): Promise<Nurse[]>;
  getAvailableNurses(): Promise<Nurse[]>;
  getNurse(id: string): Promise<Nurse | undefined>;
  createNurse(nurse: InsertNurse): Promise<Nurse>;

  // Services
  getServices(): Promise<Service[]>;
  getService(id: string): Promise<Service | undefined>;
  createService(service: InsertService): Promise<Service>;

  // Bookings
  getUserBookings(userId: string): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | undefined>;
  createBooking(booking: InsertBooking): Promise<Booking>;
  updateBooking(id: string, data: Partial<InsertBooking>): Promise<Booking | undefined>;

  // Booking Activities & Consumables
  getBookingActivities(bookingId: string): Promise<BookingActivity[]>;
  createBookingActivity(activity: InsertBookingActivity): Promise<BookingActivity>;
  updateBookingActivity(id: string, status: string): Promise<BookingActivity | undefined>;

  getBookingConsumables(bookingId: string): Promise<BookingConsumable[]>;
  createBookingConsumable(consumable: InsertBookingConsumable): Promise<BookingConsumable>;
  updateBookingConsumable(id: string, status: string): Promise<BookingConsumable | undefined>;

  // Availability
  getNurseAvailability(nurseId: string, date: Date): Promise<Availability[]>;
  createAvailability(availability: InsertAvailability): Promise<Availability>;
  blockTimeSlot(id: string, bookingId: string): Promise<Availability | undefined>;

  // Doctors
  getDoctors(): Promise<Doctor[]>;
  getDoctor(id: string): Promise<Doctor | undefined>;
  getDoctorByProfileId(profileId: string): Promise<Doctor | undefined>;
  createDoctor(doctor: InsertDoctor): Promise<Doctor>;

  // Booking Checklists
  getBookingChecklists(bookingId: string): Promise<BookingChecklist[]>;
  createBookingChecklist(checklist: InsertBookingChecklist): Promise<BookingChecklist>;
  updateBookingChecklist(id: string, data: Partial<InsertBookingChecklist>): Promise<BookingChecklist | undefined>;

  // Doctor Tasks
  getDoctorTasks(bookingId: string): Promise<DoctorTask[]>;
  createDoctorTask(task: InsertDoctorTask): Promise<DoctorTask>;
  updateDoctorTask(id: string, data: Partial<InsertDoctorTask>): Promise<DoctorTask | undefined>;

  // Consumables & Tracking
  getConsumables(): Promise<Consumable[]>;
  getConsumable(id: string): Promise<Consumable | undefined>;
  getConsumableBySku(sku: string): Promise<Consumable | undefined>;

  getConsumableTracking(consumableId: string): Promise<ConsumableTracking[]>;
  getConsumableTrackingBySerial(serialNumber: string): Promise<ConsumableTracking | undefined>;
  createConsumableTracking(tracking: InsertConsumableTracking): Promise<ConsumableTracking>;
  updateConsumableTracking(id: string, data: Partial<InsertConsumableTracking>): Promise<ConsumableTracking | undefined>;

  // Provider Assignments
  getProviderServiceAreas(providerId: string, providerType: string): Promise<ProviderServiceArea[]>;
  getProviderServices(providerId: string, providerType: string): Promise<ProviderService[]>;

  // Communications
  getBookingCommunications(bookingId: string): Promise<BookingCommunication[]>;
  createBookingCommunication(communication: InsertBookingCommunication): Promise<BookingCommunication>;
}

export class DatabaseStorage implements IStorage {
  // Profiles
  async getProfile(id: string): Promise<Profile | undefined> {
    const result = await db.select().from(profiles).where(eq(profiles.id, id)).limit(1);
    return result[0];
  }

  async createProfile(profile: InsertProfile): Promise<Profile> {
    const result = await db.insert(profiles).values(profile).returning();
    return result[0];
  }

  async updateProfile(id: string, data: Partial<InsertProfile>): Promise<Profile | undefined> {
    const result = await db.update(profiles).set(data).where(eq(profiles.id, id)).returning();
    return result[0];
  }

  async upsertProfile(profile: InsertProfile): Promise<Profile> {
    const existing = await this.getProfile(profile.id);
    if (existing) {
      const result = await db.update(profiles).set(profile).where(eq(profiles.id, profile.id)).returning();
      return result[0];
    } else {
      const result = await db.insert(profiles).values(profile).returning();
      return result[0];
    }
  }

  // Addresses
  async getUserAddresses(userId: string): Promise<Address[]> {
    return db.select().from(addresses).where(eq(addresses.userId, userId));
  }

  async createAddress(address: InsertAddress): Promise<Address> {
    const result = await db.insert(addresses).values(address).returning();
    return result[0];
  }

  async getAddress(id: string): Promise<Address | undefined> {
    const result = await db.select().from(addresses).where(eq(addresses.id, id)).limit(1);
    return result[0];
  }

  // Nurses
  async getNurses(): Promise<Nurse[]> {
    return db.select().from(nurses);
  }

  async getAvailableNurses(): Promise<Nurse[]> {
    return db.select().from(nurses).where(eq(nurses.available, true));
  }

  async getNurse(id: string): Promise<Nurse | undefined> {
    const result = await db.select().from(nurses).where(eq(nurses.id, id)).limit(1);
    return result[0];
  }

  async createNurse(nurse: InsertNurse): Promise<Nurse> {
    const result = await db.insert(nurses).values(nurse).returning();
    return result[0];
  }

  // Bookings
  async getUserBookings(userId: string): Promise<Booking[]> {
    return db.select().from(bookings)
      .where(eq(bookings.userId, userId))
      .orderBy(desc(bookings.scheduledDate));
  }

  async getBooking(id: string): Promise<Booking | undefined> {
    const result = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
    return result[0];
  }

  async createBooking(booking: InsertBooking): Promise<Booking> {
    const result = await db.insert(bookings).values(booking).returning();
    return result[0];
  }

  async updateBooking(id: string, data: Partial<InsertBooking>): Promise<Booking | undefined> {
    const result = await db.update(bookings).set(data).where(eq(bookings.id, id)).returning();
    return result[0];
  }

  // Services
  async getServices(): Promise<Service[]> {
    const allServices = await db.select().from(services);
    // Sort active services first
    return allServices.sort((a, b) => {
      const activeA = a.active === true ? 1 : 0;
      const activeB = b.active === true ? 1 : 0;
      return activeB - activeA;
    });
  }

  async getService(id: string): Promise<Service | undefined> {
    const result = await db.select().from(services).where(eq(services.id, id)).limit(1);
    return result[0];
  }

  async createService(service: InsertService): Promise<Service> {
    const result = await db.insert(services).values(service).returning();
    return result[0];
  }

  // Booking Activities & Consumables
  async getBookingActivities(bookingId: string): Promise<BookingActivity[]> {
    return db.select().from(bookingActivities).where(eq(bookingActivities.bookingId, bookingId));
  }

  async createBookingActivity(activity: InsertBookingActivity): Promise<BookingActivity> {
    const result = await db.insert(bookingActivities).values(activity).returning();
    return result[0];
  }

  async updateBookingActivity(id: string, status: string): Promise<BookingActivity | undefined> {
    const result = await db.update(bookingActivities)
      .set({ status, completedAt: status === 'completed' ? new Date() : null })
      .where(eq(bookingActivities.id, id))
      .returning();
    return result[0];
  }

  async getBookingConsumables(bookingId: string): Promise<BookingConsumable[]> {
    return db.select().from(bookingConsumables).where(eq(bookingConsumables.bookingId, bookingId));
  }

  async createBookingConsumable(consumable: InsertBookingConsumable): Promise<BookingConsumable> {
    const result = await db.insert(bookingConsumables).values(consumable).returning();
    return result[0];
  }

  async updateBookingConsumable(id: string, status: string): Promise<BookingConsumable | undefined> {
    const result = await db.update(bookingConsumables)
      .set({ status })
      .where(eq(bookingConsumables.id, id))
      .returning();
    return result[0];
  }

  // Availability
  async getNurseAvailability(nurseId: string, date: Date): Promise<Availability[]> {
    return db.select().from(nurseAvailability)
      .where(
        and(
          eq(nurseAvailability.nurseId, nurseId),
          gte(nurseAvailability.startTime, date)
        )
      );
  }

  async createAvailability(avail: InsertAvailability): Promise<Availability> {
    const result = await db.insert(nurseAvailability).values(avail).returning();
    return result[0];
  }

  async blockTimeSlot(id: string, bookingId: string): Promise<Availability | undefined> {
    const result = await db.update(nurseAvailability)
      .set({ status: 'booked', bookingId })
      .where(eq(nurseAvailability.id, id))
      .returning();
    return result[0];
  }

  // Doctors
  async getDoctors(): Promise<Doctor[]> {
    return db.select().from(doctorsTable);
  }

  async getDoctor(id: string): Promise<Doctor | undefined> {
    const result = await db.select().from(doctorsTable).where(eq(doctorsTable.id, id)).limit(1);
    return result[0];
  }

  async getDoctorByProfileId(profileId: string): Promise<Doctor | undefined> {
    const result = await db.select().from(doctorsTable).where(eq(doctorsTable.profileId, profileId)).limit(1);
    return result[0];
  }

  async createDoctor(doctor: InsertDoctor): Promise<Doctor> {
    const result = await db.insert(doctorsTable).values(doctor).returning();
    return result[0];
  }

  // Booking Checklists
  async getBookingChecklists(bookingId: string): Promise<BookingChecklist[]> {
    return db.select().from(bookingChecklists).where(eq(bookingChecklists.bookingId, bookingId));
  }

  async createBookingChecklist(checklist: InsertBookingChecklist): Promise<BookingChecklist> {
    const result = await db.insert(bookingChecklists).values(checklist).returning();
    return result[0];
  }

  async updateBookingChecklist(id: string, data: Partial<InsertBookingChecklist>): Promise<BookingChecklist | undefined> {
    const result = await db.update(bookingChecklists).set(data).where(eq(bookingChecklists.id, id)).returning();
    return result[0];
  }

  // Doctor Tasks
  async getDoctorTasks(bookingId: string): Promise<DoctorTask[]> {
    return db.select().from(doctorTasks).where(eq(doctorTasks.bookingId, bookingId));
  }

  async createDoctorTask(task: InsertDoctorTask): Promise<DoctorTask> {
    const result = await db.insert(doctorTasks).values(task).returning();
    return result[0];
  }

  async updateDoctorTask(id: string, data: Partial<InsertDoctorTask>): Promise<DoctorTask | undefined> {
    const result = await db.update(doctorTasks).set(data).where(eq(doctorTasks.id, id)).returning();
    return result[0];
  }

  // Consumables & Tracking
  async getConsumables(): Promise<Consumable[]> {
    return db.select().from(consumablesTable);
  }

  async getConsumable(id: string): Promise<Consumable | undefined> {
    const result = await db.select().from(consumablesTable).where(eq(consumablesTable.id, id)).limit(1);
    return result[0];
  }

  async getConsumableBySku(sku: string): Promise<Consumable | undefined> {
    const result = await db.select().from(consumablesTable).where(eq(consumablesTable.sku, sku)).limit(1);
    return result[0];
  }

  async getConsumableTracking(consumableId: string): Promise<ConsumableTracking[]> {
    return db.select().from(consumableTracking).where(eq(consumableTracking.consumableId, consumableId));
  }

  async getConsumableTrackingBySerial(serialNumber: string): Promise<ConsumableTracking | undefined> {
    const result = await db.select().from(consumableTracking).where(eq(consumableTracking.serialNumber, serialNumber)).limit(1);
    return result[0];
  }

  async createConsumableTracking(tracking: InsertConsumableTracking): Promise<ConsumableTracking> {
    const result = await db.insert(consumableTracking).values(tracking).returning();
    return result[0];
  }

  async updateConsumableTracking(id: string, data: Partial<InsertConsumableTracking>): Promise<ConsumableTracking | undefined> {
    const result = await db.update(consumableTracking).set(data).where(eq(consumableTracking.id, id)).returning();
    return result[0];
  }

  // Provider Assignments
  async getProviderServiceAreas(providerId: string, providerType: string): Promise<ProviderServiceArea[]> {
    return db.select().from(providerServiceAreas).where(
      and(
        eq(providerServiceAreas.providerId, providerId),
        eq(providerServiceAreas.providerType, providerType)
      )
    );
  }

  async getProviderServices(providerId: string, providerType: string): Promise<ProviderService[]> {
    return db.select().from(providerServices).where(
      and(
        eq(providerServices.providerId, providerId),
        eq(providerServices.providerType, providerType)
      )
    );
  }

  // Communications
  async getBookingCommunications(bookingId: string): Promise<BookingCommunication[]> {
    return db.select().from(bookingCommunications).where(eq(bookingCommunications.bookingId, bookingId));
  }

  async createBookingCommunication(communication: InsertBookingCommunication): Promise<BookingCommunication> {
    const result = await db.insert(bookingCommunications).values(communication).returning();
    return result[0];
  }
}

export const storage = new DatabaseStorage();