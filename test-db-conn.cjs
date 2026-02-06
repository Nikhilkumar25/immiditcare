
const { Pool } = require('pg');

console.log('Testing connection to:', process.env.DATABASE_URL.replace(/:[^:@]+@/, ':***@'));

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

(async () => {
    const start = Date.now();
    try {
        console.log('Attempting to connect...');
        const client = await pool.connect();
        console.log('Connected successfully in', Date.now() - start, 'ms');
        const res = await client.query('SELECT current_user, current_database(), version()');
        console.log('Query result:', res.rows[0]);
        client.release();
    } catch (err) {
        console.error('Connection failed after', Date.now() - start, 'ms');
        console.error('Error Code:', err.code);
        console.error('Error Message:', err.message);
        console.error('Stack:', err.stack);
    } finally {
        await pool.end();
    }
})();
