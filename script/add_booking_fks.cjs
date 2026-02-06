
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

(async () => {
    try {
        console.log('Adding missing FK columns to bookings table...');

        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS service_id UUID REFERENCES services(id);");
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS nurse_id UUID REFERENCES nurses(id);");
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS address_id UUID REFERENCES addresses(id);");
        await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS service_type TEXT;");

        console.log('Successfully added missing FK columns to bookings table.');
    } catch (err) {
        console.error('Error adding columns:', err);
    } finally {
        await pool.end();
    }
})();
