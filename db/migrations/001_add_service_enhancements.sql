-- Migration: 001_add_service_enhancements.sql
-- Description: Add new columns to services table for IMMIDIT platform features
-- Date: 2026-01-18

-- Add new columns to services table
ALTER TABLE services
ADD COLUMN IF NOT EXISTS must_carry_checklist JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS procedure_steps JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS optional_addons JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS doctor_recommended_addons JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS requires_doctor BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS immediate_care_eligible BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS immediate_care_price_multiplier NUMERIC DEFAULT 1.5;

-- Add comments for documentation
COMMENT ON COLUMN services.must_carry_checklist IS 'Array of items nurse must carry for this service. Format: [{"item": "Syringe", "quantity": 2, "required": true}]';
COMMENT ON COLUMN services.procedure_steps IS 'Step-by-step procedure guide. Format: [{"step": 1, "title": "Check vitals", "description": "...", "required": true}]';
COMMENT ON COLUMN services.optional_addons IS 'Customer-selectable add-ons. Format: [{"name": "Extra dressing", "price": 100, "description": "..."}]';
COMMENT ON COLUMN services.doctor_recommended_addons IS 'Doctor-recommended add-ons. Format: [{"name": "IV Therapy", "price": 500, "description": "..."}]';
COMMENT ON COLUMN services.requires_doctor IS 'Whether this service requires doctor consultation';
COMMENT ON COLUMN services.immediate_care_eligible IS 'Whether this service can be booked for immediate care';
COMMENT ON COLUMN services.immediate_care_price_multiplier IS 'Price multiplier for immediate care bookings (e.g., 1.5 = 50% increase)';
