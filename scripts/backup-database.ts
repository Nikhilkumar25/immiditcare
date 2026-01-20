import pg from 'pg';
import fs from 'fs';
import path from 'path';

const { Client } = pg;

async function backupDatabase() {
    const client = new Client({
        connectionString: process.env.DATABASE_URL,
    });

    try {
        await client.connect();
        console.log('Connected to database...');

        const tables = [
            'profiles',
            'serviceable_areas',
            'services',
            'addresses',
            'nurses',
            'bookings',
            'booking_activities',
            'booking_consumables',
            'nurse_assignments',
            'vital_records',
            'care_notes',
            'patient_feedback',
            'availability'
        ];

        let backup = `-- Database Backup Generated: ${new Date().toISOString()}\n\n`;

        for (const table of tables) {
            console.log(`Backing up table: ${table}...`);

            // Get table schema
            const schemaQuery = `
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = $1
        ORDER BY ordinal_position;
      `;
            const schemaResult = await client.query(schemaQuery, [table]);

            backup += `\n-- Table: ${table}\n`;
            backup += `-- Columns: ${schemaResult.rows.map(r => `${r.column_name} (${r.data_type})`).join(', ')}\n\n`;

            // Get row count
            const countResult = await client.query(`SELECT COUNT(*) FROM ${table}`);
            const rowCount = parseInt(countResult.rows[0].count);

            backup += `-- Row count: ${rowCount}\n`;

            if (rowCount > 0) {
                // Get data
                const dataResult = await client.query(`SELECT * FROM ${table}`);
                backup += `-- Sample data (first 5 rows):\n`;
                backup += JSON.stringify(dataResult.rows.slice(0, 5), null, 2);
                backup += '\n\n';
            }
        }

        // Write to file
        const backupPath = path.join(process.cwd(), 'database-backup.txt');
        fs.writeFileSync(backupPath, backup);
        console.log(`\nBackup completed successfully!`);
        console.log(`Backup saved to: ${backupPath}`);

    } catch (error) {
        console.error('Backup failed:', error);
        process.exit(1);
    } finally {
        await client.end();
    }
}

backupDatabase();
