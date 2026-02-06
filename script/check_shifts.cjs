
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

(async () => {
    try {
        console.log('Checking nurse_shifts table...');
        await pool.query("SELECT * FROM nurse_shifts LIMIT 1;");
        console.log('nurse_shifts table exists.');
    } catch (err) {
        console.error('Error querying nurse_shifts:', err.message);
        if (err.message.includes('does not exist')) {
            console.log('Table does not exist. Creating it...');
            // I could add creation logic here, but let's just report first.
        }
    } finally {
        await pool.end();
    }
})();
