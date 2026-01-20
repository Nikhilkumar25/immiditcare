# Database Migrations - IMMIDIT Platform

This directory contains all database migration scripts for the IMMIDIT healthcare platform.

## Overview

These migrations transform the existing HomeCare-Nurse database schema to support the full IMMIDIT platform features including:

- Enhanced service configuration (must-carry checklists, procedure steps, add-ons)
- Dual OTP system (arrival + closing)
- Immediate care zone configuration
- Booking checklists and progress tracking
- Doctor task assignment
- Communication tracking
- Service add-ons management

## Migration Files

### Existing Table Enhancements

1. **001_add_service_enhancements.sql**
   - Adds 7 columns to `services` table
   - Enables must-carry checklists, procedure steps, and add-ons configuration
   - Adds immediate care eligibility and pricing

2. **002_add_booking_otp_enhancements.sql**
   - Adds separate arrival and closing OTP columns to `bookings`
   - Adds add-on tracking (approved_addons, addon_total_price)
   - Creates indexes for OTP lookups

3. **003_add_consumable_enhancements.sql**
   - Adds brand and type columns to `consumables`
   - Creates indexes for filtering

4. **004_add_immediate_care_zone_config.sql**
   - Adds response time and radius configuration to `serviceable_areas`
   - Adds check constraints for valid values

### New Tables

5. **005_create_booking_checklists_table.sql**
   - Creates `booking_checklists` table
   - Tracks must-carry items and procedure step completion
   - Includes RLS policies for nurses, customers, and admins

6. **006_create_doctor_tasks_table.sql**
   - Creates `doctor_tasks` table
   - Enables doctors to assign tasks to nurses during service
   - Includes priority and status tracking

7. **007_create_booking_communications_table.sql**
   - Creates `booking_communications` table
   - Tracks all text messages and calls during bookings
   - Audit trail for communications

8. **008_create_service_addons_table.sql**
   - Creates `service_addons` table
   - Manages optional and doctor-recommended add-ons
   - Linked to services with pricing

9. **009_create_doctors_table.sql**
   - Creates `doctors` table
   - Manages doctor profiles, qualifications, and availability
   - Enables remote consultations and nurse supervision

10. **010_create_consumables_tables.sql**
    - Creates `consumables` (base definitions) and `consumable_tracking` (QR-based items) tables
    - Enables precise inventory tracking and usage logging during services

11. **011_create_provider_assignments.sql**
    - Creates `provider_service_areas` and `provider_services` tables
    - Maps nurses and doctors to specific geofenced areas and authorized services

## Running Migrations

### Option 1: Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Create a new query
4. Copy and paste the contents of each migration file **in order** (001 through 011)
5. Run each migration one at a time
6. Verify success before proceeding to the next

### Option 2: Using psql (Command Line)

```bash
# Navigate to migrations directory
cd db/migrations

# Run all migrations
psql "$DATABASE_URL" -f 000_run_all_migrations.sql

# Or run individually
psql "$DATABASE_URL" -f 001_add_service_enhancements.sql
psql "$DATABASE_URL" -f 002_add_booking_otp_enhancements.sql
# ... and so on
```

### Option 3: Programmatic (Node.js)

```javascript
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function runMigrations() {
  const migrations = [
    '001_add_service_enhancements.sql',
    '002_add_booking_otp_enhancements.sql',
    '003_add_consumable_enhancements.sql',
    '004_add_immediate_care_zone_config.sql',
    '005_create_booking_checklists_table.sql',
    '006_create_doctor_tasks_table.sql',
    '007_create_booking_communications_table.sql',
    '008_create_service_addons_table.sql',
    '009_create_doctors_table.sql',
    '010_create_consumables_tables.sql',
    '011_create_provider_assignments.sql',
  ];

  for (const migration of migrations) {
    console.log(`Running ${migration}...`);
    const sql = fs.readFileSync(path.join(__dirname, migration), 'utf8');
    const { error } = await supabase.rpc('exec_sql', { sql });
    if (error) {
      console.error(`Error in ${migration}:`, error);
      break;
    }
    console.log(`✓ ${migration} completed`);
  }
}

runMigrations();
```

## Verification

After running migrations, verify the changes:

```sql
-- Check new columns in services table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'services' 
AND column_name IN ('must_carry_checklist', 'procedure_steps', 'optional_addons');

-- Check new columns in bookings table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'bookings' 
AND column_name IN ('arrival_otp', 'closing_otp', 'approved_addons');

-- Check new tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('booking_checklists', 'doctor_tasks', 'booking_communications', 'service_addons', 'doctors', 'consumables', 'consumable_tracking', 'provider_service_areas', 'provider_services');

-- Verify RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('booking_checklists', 'doctor_tasks', 'booking_communications', 'service_addons', 'doctors', 'consumables', 'consumable_tracking', 'provider_service_areas', 'provider_services');
```

## Rollback

If you need to rollback these migrations:

```sql
-- Drop new tables
DROP TABLE IF EXISTS provider_services CASCADE;
DROP TABLE IF EXISTS provider_service_areas CASCADE;
DROP TABLE IF EXISTS consumable_tracking CASCADE;
DROP TABLE IF EXISTS consumables CASCADE;
DROP TABLE IF EXISTS doctors CASCADE;
DROP TABLE IF EXISTS service_addons CASCADE;
DROP TABLE IF EXISTS booking_communications CASCADE;
DROP TABLE IF EXISTS doctor_tasks CASCADE;
DROP TABLE IF EXISTS booking_checklists CASCADE;

-- Remove columns from existing tables
ALTER TABLE serviceable_areas 
  DROP COLUMN IF EXISTS immediate_care_response_time_minutes,
  DROP COLUMN IF EXISTS immediate_care_radius_meters;

ALTER TABLE consumables 
  DROP COLUMN IF EXISTS brand,
  DROP COLUMN IF EXISTS type;

ALTER TABLE bookings 
  DROP COLUMN IF EXISTS arrival_otp,
  DROP COLUMN IF EXISTS closing_otp,
  DROP COLUMN IF EXISTS arrival_otp_verified_at,
  DROP COLUMN IF EXISTS closing_otp_verified_at,
  DROP COLUMN IF EXISTS approved_addons,
  DROP COLUMN IF EXISTS addon_total_price;

ALTER TABLE services 
  DROP COLUMN IF EXISTS must_carry_checklist,
  DROP COLUMN IF EXISTS procedure_steps,
  DROP COLUMN IF EXISTS optional_addons,
  DROP COLUMN IF EXISTS doctor_recommended_addons,
  DROP COLUMN IF EXISTS requires_doctor,
  DROP COLUMN IF EXISTS immediate_care_eligible,
  DROP COLUMN IF EXISTS immediate_care_price_multiplier;
```

## Notes

- All migrations are **idempotent** - they can be run multiple times safely using `IF NOT EXISTS` and `IF NOT EXISTS` clauses
- All new tables have **Row Level Security (RLS)** enabled with appropriate policies
- Indexes are created for frequently queried columns
- Comments are added to tables and columns for documentation
- Check constraints ensure data integrity

## Support

If you encounter any issues during migration:

1. Check the Supabase logs for detailed error messages
2. Verify your database user has sufficient permissions
3. Ensure no active connections are blocking schema changes
4. Review the migration file for any syntax errors

## Next Steps

After successful migration:

1. Update TypeScript types to reflect new schema
2. Create API endpoints for new tables
3. Implement frontend components
4. Test all new features thoroughly
