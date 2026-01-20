-- Migration: 000_run_all_migrations.sql
-- Description: Master migration script to run all IMMIDIT platform migrations
-- Date: 2026-01-18
-- Usage: Run this file in Supabase SQL Editor or via psql

-- This script runs all migrations in order
-- Each migration is idempotent (can be run multiple times safely)

\echo 'Starting IMMIDIT Platform Migrations...'
\echo ''

-- Migration 1: Service Enhancements
\echo 'Running Migration 001: Service Enhancements...'
\i 001_add_service_enhancements.sql
\echo 'Migration 001 completed.'
\echo ''

-- Migration 2: Booking OTP Enhancements
\echo 'Running Migration 002: Booking OTP Enhancements...'
\i 002_add_booking_otp_enhancements.sql
\echo 'Migration 002 completed.'
\echo ''

-- Migration 3: Consumable Enhancements
\echo 'Running Migration 003: Consumable Enhancements...'
\i 003_add_consumable_enhancements.sql
\echo 'Migration 003 completed.'
\echo ''

-- Migration 4: Immediate Care Zone Config
\echo 'Running Migration 004: Immediate Care Zone Config...'
\i 004_add_immediate_care_zone_config.sql
\echo 'Migration 004 completed.'
\echo ''

-- Migration 5: Booking Checklists Table
\echo 'Running Migration 005: Booking Checklists Table...'
\i 005_create_booking_checklists_table.sql
\echo 'Migration 005 completed.'
\echo ''

-- Migration 6: Doctor Tasks Table
\echo 'Running Migration 006: Doctor Tasks Table...'
\i 006_create_doctor_tasks_table.sql
\echo 'Migration 006 completed.'
\echo ''

-- Migration 7: Booking Communications Table
\echo 'Running Migration 007: Booking Communications Table...'
\i 007_create_booking_communications_table.sql
\echo 'Migration 007 completed.'
\echo ''

-- Migration 8: Service Addons Table
\echo 'Running Migration 008: Service Addons Table...'
\i 008_create_service_addons_table.sql
\echo 'Migration 008 completed.'
\echo ''

-- Migration 9: Doctors Table
\echo 'Running Migration 009: Doctors Table...'
\i 009_create_doctors_table.sql
\echo 'Migration 009 completed.'
\echo ''
 
-- Migration 10: Consumables Tables
\echo 'Running Migration 010: Consumables Tables...'
\i 010_create_consumables_tables.sql
\echo 'Migration 010 completed.'
\echo ''
 
-- Migration 11: Provider Assignments
\echo 'Running Migration 011: Provider Assignments...'
\i 011_create_provider_assignments.sql
\echo 'Migration 011 completed.'
\echo ''
 
\echo 'All migrations completed successfully!'
\echo ''
\echo 'Summary:'
\echo '- 4 tables enhanced: services, bookings, consumables, serviceable_areas'
\echo '- 10 new tables created: booking_checklists, doctor_tasks, booking_communications, service_addons, doctors, consumables, consumable_tracking, provider_service_areas, provider_services'
\echo '- All RLS policies configured'
\echo '- All indexes created'
