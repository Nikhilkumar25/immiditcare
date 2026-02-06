import pg from 'pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    console.error('Missing DATABASE_URL environment variable');
    process.exit(1);
}

const client = new pg.Client({
    connectionString,
    ssl: {
        rejectUnauthorized: false
    }
});

async function cancelStale() {
    try {
        await client.connect();

        const staleId = 'd3c5aed1-5487-45b0-8a92-6318588bbdde';
        console.log(`Cancelling stale booking ${staleId}...`);

        await client.query(`
      UPDATE bookings 
      SET status = 'cancelled', 
          rejection_reason = 'Duplicate/Stale booking cancelled by system' 
      WHERE id = $1
    `, [staleId]);

        console.log('Done.');

        await client.end();
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

cancelStale();
