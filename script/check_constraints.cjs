
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

(async () => {
    try {
        console.log('Fetching constraints for bookings table...');
        const res = await pool.query(`
            SELECT conname, pg_get_constraintdef(oid)
            FROM pg_constraint
            WHERE conrelid = 'bookings'::regclass
            AND conname = 'bookings_status_check';
        `);

        if (res.rows.length > 0) {
            console.log('Constraint definition:', res.rows[0].pg_get_constraintdef);
        } else {
            console.log('Constraint bookings_status_check not found.');
            // Try to list all constraints
            const all = await pool.query(`
                SELECT conname, pg_get_constraintdef(oid)
                FROM pg_constraint
                WHERE conrelid = 'bookings'::regclass;
            `);
            console.log('All constraints on bookings:', all.rows);
        }

    } catch (err) {
        console.error('Error fetching constraints:', err);
    } finally {
        await pool.end();
    }
})();
