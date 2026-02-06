
const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

(async () => {
    try {
        console.log('Adding missing columns to services table...');
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS icon TEXT DEFAULT 'activity';");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS prescription_required BOOLEAN DEFAULT false;");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS required_materials TEXT[] DEFAULT ARRAY[]::TEXT[];");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS mandatory_vitals TEXT[] DEFAULT ARRAY[]::TEXT[];");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS mandatory_activities TEXT[] DEFAULT ARRAY[]::TEXT[];");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS mandatory_consumables TEXT[] DEFAULT ARRAY[]::TEXT[];");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS must_carry_checklist JSONB DEFAULT '[]'::jsonb;");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS procedure_steps JSONB DEFAULT '[]'::jsonb;");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS optional_addons JSONB DEFAULT '[]'::jsonb;");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS doctor_recommended_addons JSONB DEFAULT '[]'::jsonb;");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS requires_doctor BOOLEAN DEFAULT false;");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS immediate_care_eligible BOOLEAN DEFAULT false;");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS immediate_care_price_multiplier NUMERIC DEFAULT 1.5;");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS popular BOOLEAN DEFAULT false;");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS add_ons JSONB DEFAULT '[]'::jsonb;");
        await pool.query("ALTER TABLE services ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();");
        console.log('Successfully added all missing columns.');

    } catch (err) {
        console.error('Error adding column:', err);
    } finally {
        await pool.end();
    }
})();
