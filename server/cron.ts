
import { db } from "./db";
import { bookings } from "@shared/schema";
import { eq, and, lte, inArray } from "drizzle-orm";

export function setupCronJobs() {
    console.log("[Cron] Setting up background jobs...");

    // Run every 5 minutes
    setInterval(async () => {
        try {
            console.log("[Cron] Checking for expired bookings...");
            const now = new Date();
            // Calculate 2 hours ago
            const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

            // We need to compare scheduled_date + scheduled_time with twoHoursAgo.
            // Since scheduled_time is text (e.g., "10:30 AM" or "14:00"), rigorous comparison in SQL is hard 
            // without proper casting. However, scheduled_date is a TIMESTAMP.
            // If we assume scheduled_date holds the correct date AND time (as is common with JS Dates), 
            // we can use it. If scheduled_date is midnight-normalized, we rely on filtering in JS.

            // Let's fetch active bookings that MIGHT be expired (scheduled_date <= now)
            // Statuses that imply "not started": pending, confirmed, accepted, assigned, on_the_way
            // We exclude: in_progress, completed, rejected, cancelled

            const activeBookings = await db
                .select()
                .from(bookings)
                .where(
                    and(
                        inArray(bookings.status, ['pending', 'confirmed', 'accepted', 'assigned', 'on_the_way']),
                        lte(bookings.scheduledDate, now) // Optimization: only fetch past bookings
                    )
                );

            let cancelledCount = 0;

            for (const booking of activeBookings) {
                // Construct the full scheduled DateTime
                let scheduledDateTime = new Date(booking.scheduledDate);

                // If scheduledDate is midnight (often the case if just date is picked), 
                // parse scheduledTime if possible.
                // Assuming booking.scheduledDate is the source of truth for "Day".
                // If booking.scheduledTime exists, try to parse it. 
                // "14:30" or "2:30 PM"
                const timeString = booking.scheduledTime;
                if (timeString) {
                    // Basic parsing for "HH:mm" or "h:mm A"
                    // This is a rough heuristics. If scheduledDate ALREADY has time, this might add double time.
                    // BUT, usually scheduledDate from DatePicker is set to 00:00 or current time.
                    // Let's check if scheduledDate has non-zero time.
                    const hasTime = scheduledDateTime.getHours() !== 0 || scheduledDateTime.getMinutes() !== 0;

                    if (!hasTime && timeString.includes(':')) {
                        // Parse time string
                        const [time, modifier] = timeString.split(' ');
                        let [hours, minutes] = time.split(':').map(Number);

                        if (modifier === 'PM' && hours < 12) hours += 12;
                        if (modifier === 'AM' && hours === 12) hours = 0;

                        if (!isNaN(hours) && !isNaN(minutes)) {
                            scheduledDateTime.setHours(hours, minutes, 0, 0);
                        }
                    }
                }

                // Compare
                if (scheduledDateTime <= twoHoursAgo) {
                    // It's been more than 2 hours since scheduled start
                    await db
                        .update(bookings)
                        .set({
                            status: 'cancelled',
                            patientNotes: (booking.patientNotes || '') + '\n[System]: Auto-cancelled due to inactivity (>2hrs past schedule).'
                        })
                        .where(eq(bookings.id, booking.id));

                    cancelledCount++;
                    console.log(`[Cron] Auto-cancelled booking ${booking.id} (Scheduled: ${scheduledDateTime.toISOString()})`);
                }
            }

            if (cancelledCount > 0) {
                console.log(`[Cron] Auto-cancelled ${cancelledCount} expired bookings.`);
            }

        } catch (error) {
            console.error("[Cron] Error processing expired bookings:", error);
        }
    }, 5 * 60 * 1000); // 5 minutes
}
