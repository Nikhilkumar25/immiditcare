
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

(async () => {
    try {
        console.log('Adding last_location_update column to nurses table...');
        await pool.query("ALTER TABLE nurses ADD COLUMN IF NOT EXISTS last_location_update TIMESTAMP;");
        console.log('Successfully added last_location_update column.');
    } catch (err) {
        console.error('Error adding column:', err);
    } finally {
        await pool.end();
    }
})();
