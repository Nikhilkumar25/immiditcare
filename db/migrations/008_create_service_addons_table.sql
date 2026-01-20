-- Migration: 008_create_service_addons_table.sql
-- Description: Create table for managing service add-ons
-- Date: 2026-01-18

CREATE TABLE IF NOT EXISTS service_addons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL CHECK (price >= 0),
  addon_type TEXT NOT NULL CHECK (addon_type IN ('optional', 'doctor_recommended')),
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  icon_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add indexes
CREATE INDEX idx_service_addons_service_id ON service_addons(service_id);
CREATE INDEX idx_service_addons_type ON service_addons(addon_type);
CREATE INDEX idx_service_addons_active ON service_addons(is_active);

-- Add comments
COMMENT ON TABLE service_addons IS 'Add-ons available for services (optional or doctor-recommended)';
COMMENT ON COLUMN service_addons.addon_type IS 'Type of add-on: optional (customer selectable) or doctor_recommended (suggested by doctor)';
COMMENT ON COLUMN service_addons.display_order IS 'Order in which add-ons should be displayed';
COMMENT ON COLUMN service_addons.price IS 'Price of the add-on in smallest currency unit (paise for INR)';

-- Enable RLS
ALTER TABLE service_addons ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Everyone can view active add-ons"
  ON service_addons FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can manage all add-ons"
  ON service_addons FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'admin'
    )
  );
