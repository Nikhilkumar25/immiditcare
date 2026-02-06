
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

(async () => {
    try {
        console.log('Adding missing columns to bookings table...');

        // Doctor Consultation related
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS doctor_presence_requested BOOLEAN DEFAULT false NOT NULL;");
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS needs_consultation BOOLEAN DEFAULT false NOT NULL;");
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS consultation_type TEXT;");
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS consultation_price INTEGER DEFAULT 0 NOT NULL;");

        // Patient Notes
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS patient_notes TEXT;");

        // Prescription related (just in case)
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS prescription_url TEXT;");
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS prescription_status TEXT DEFAULT 'none' NOT NULL;");

        // Payment (just in case)
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT;");
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT;");
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending' NOT NULL;");

        console.log('Successfully added missing columns to bookings table.');
    } catch (err) {
        console.error('Error adding columns:', err);
    } finally {
        await pool.end();
    }
})();
