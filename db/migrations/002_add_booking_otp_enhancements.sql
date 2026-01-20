-- Migration: 002_add_booking_otp_enhancements.sql
-- Description: Add separate arrival and closing OTPs to bookings table
-- Date: 2026-01-18

-- Add new OTP columns to bookings table
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS arrival_otp TEXT,
ADD COLUMN IF NOT EXISTS closing_otp TEXT,
ADD COLUMN IF NOT EXISTS arrival_otp_verified_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS closing_otp_verified_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS approved_addons JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS addon_total_price NUMERIC DEFAULT 0;

-- Add comments
COMMENT ON COLUMN bookings.arrival_otp IS 'OTP for nurse arrival verification';
COMMENT ON COLUMN bookings.closing_otp IS 'OTP for service completion verification';
COMMENT ON COLUMN bookings.arrival_otp_verified_at IS 'Timestamp when arrival OTP was verified';
COMMENT ON COLUMN bookings.closing_otp_verified_at IS 'Timestamp when closing OTP was verified';
COMMENT ON COLUMN bookings.approved_addons IS 'Customer-approved add-ons during service. Format: [{"addon_id": "uuid", "name": "...", "price": 100, "approved_at": "timestamp"}]';
COMMENT ON COLUMN bookings.addon_total_price IS 'Total price of all approved add-ons';

-- Create index for OTP lookups
CREATE INDEX IF NOT EXISTS idx_bookings_arrival_otp ON bookings(arrival_otp) WHERE arrival_otp IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bookings_closing_otp ON bookings(closing_otp) WHERE closing_otp IS NOT NULL;
