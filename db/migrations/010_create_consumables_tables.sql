-- Migration: Create consumables and consumable_tracking tables
-- Description: Creates tables for managing medical consumables and QR-based inventory tracking

-- Drop existing tables if they exist (to start fresh)
DROP TABLE IF EXISTS consumable_tracking CASCADE;
DROP TABLE IF EXISTS consumables CASCADE;

-- Create consumables table (base consumable definitions)
CREATE TABLE consumables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  base_price INTEGER NOT NULL DEFAULT 0,
  brand TEXT,
  type TEXT,
  description TEXT,
  unit TEXT DEFAULT 'piece',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create consumable_tracking table (individual items with QR codes)
CREATE TABLE consumable_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consumable_id UUID NOT NULL REFERENCES consumables(id) ON DELETE CASCADE,
  serial_number TEXT NOT NULL UNIQUE,
  batch_number TEXT NOT NULL,
  expiry_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'used', 'expired', 'damaged')),
  used_at TIMESTAMP WITH TIME ZONE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  used_by_nurse_id UUID REFERENCES nurses(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create indexes for consumables
CREATE INDEX idx_consumables_sku ON consumables(sku);
CREATE INDEX idx_consumables_category ON consumables(category);
CREATE INDEX idx_consumables_brand ON consumables(brand);
CREATE INDEX idx_consumables_type ON consumables(type);

-- Create indexes for consumable_tracking
CREATE INDEX idx_consumable_tracking_consumable_id ON consumable_tracking(consumable_id);
CREATE INDEX idx_consumable_tracking_serial_number ON consumable_tracking(serial_number);
CREATE INDEX idx_consumable_tracking_batch_number ON consumable_tracking(batch_number);
CREATE INDEX idx_consumable_tracking_status ON consumable_tracking(status);
CREATE INDEX idx_consumable_tracking_expiry_date ON consumable_tracking(expiry_date);
CREATE INDEX idx_consumable_tracking_booking_id ON consumable_tracking(booking_id);

-- Enable Row Level Security
ALTER TABLE consumables ENABLE ROW LEVEL SECURITY;
ALTER TABLE consumable_tracking ENABLE ROW LEVEL SECURITY;

-- RLS Policies for consumables

-- Admins have full access
CREATE POLICY "Admins have full access to consumables"
  ON consumables
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Nurses can view consumables
CREATE POLICY "Nurses can view consumables"
  ON consumables
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'nurse'
    )
  );

-- RLS Policies for consumable_tracking

-- Admins have full access
CREATE POLICY "Admins have full access to consumable tracking"
  ON consumable_tracking
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Nurses can view and update tracking (for scanning QR codes)
CREATE POLICY "Nurses can view consumable tracking"
  ON consumable_tracking
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'nurse'
    )
  );

CREATE POLICY "Nurses can update consumable tracking"
  ON consumable_tracking
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'nurse'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'nurse'
    )
  );

-- Add comments for documentation
COMMENT ON TABLE consumables IS 'Base consumable definitions (e.g., Surgical Gloves, Syringes)';
COMMENT ON TABLE consumable_tracking IS 'Individual consumable items tracked via QR codes';

COMMENT ON COLUMN consumables.sku IS 'Stock Keeping Unit - unique identifier';
COMMENT ON COLUMN consumables.category IS 'Category of consumable (e.g., Medical Supplies, Medications)';
COMMENT ON COLUMN consumables.brand IS 'Brand name of the consumable';
COMMENT ON COLUMN consumables.type IS 'Type/classification (e.g., disposable, reusable)';

COMMENT ON COLUMN consumable_tracking.serial_number IS 'Unique serial number encoded in QR code';
COMMENT ON COLUMN consumable_tracking.batch_number IS 'Manufacturing batch number';
COMMENT ON COLUMN consumable_tracking.status IS 'Current status: available, used, expired, or damaged';
COMMENT ON COLUMN consumable_tracking.expiry_date IS 'Expiration date of the item';
