import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function migrateAddressFields() {
  console.log('Adding new columns to addresses table...');
  
  const { error } = await supabase.rpc('exec_sql', {
    sql: `
      ALTER TABLE addresses 
      ADD COLUMN IF NOT EXISTS house_number TEXT,
      ADD COLUMN IF NOT EXISTS floor_number TEXT,
      ADD COLUMN IF NOT EXISTS landmark TEXT;
    `
  });

  if (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }

  console.log('✓ Migration completed successfully');
  process.exit(0);
}

migrateAddressFields();
