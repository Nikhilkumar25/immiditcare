import { db } from "./db";
import { 
  profiles, addresses, nurses, bookings, availability,
  type Profile, type InsertProfile,
  type Address, type InsertAddress,
  type Nurse, type InsertNurse,
  type Booking, type InsertBooking,
  type Availability, type InsertAvailability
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
  
  // Bookings
  getUserBookings(userId: string): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | undefined>;
  createBooking(booking: InsertBooking): Promise<Booking>;
  updateBooking(id: string, data: Partial<InsertBooking>): Promise<Booking | undefined>;
  
  // Availability
  getNurseAvailability(nurseId: string, date: Date): Promise<Availability[]>;
  createAvailability(availability: InsertAvailability): Promise<Availability>;
  blockTimeSlot(id: string, bookingId: string): Promise<Availability | undefined>;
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

  // Availability
  async getNurseAvailability(nurseId: string, date: Date): Promise<Availability[]> {
    return db.select().from(availability)
      .where(
        and(
          eq(availability.nurseId, nurseId),
          gte(availability.date, date)
        )
      );
  }

  async createAvailability(avail: InsertAvailability): Promise<Availability> {
    const result = await db.insert(availability).values(avail).returning();
    return result[0];
  }

  async blockTimeSlot(id: string, bookingId: string): Promise<Availability | undefined> {
    const result = await db.update(availability)
      .set({ isBooked: true, bookingId })
      .where(eq(availability.id, id))
      .returning();
    return result[0];
  }
}

export const storage = new DatabaseStorage();