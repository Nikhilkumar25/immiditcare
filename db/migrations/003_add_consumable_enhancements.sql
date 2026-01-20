-- Migration: 003_add_consumable_enhancements.sql
-- Description: Add brand and type columns to consumables table
-- Date: 2026-01-18

-- Add new columns to consumables table
ALTER TABLE consumables
ADD COLUMN IF NOT EXISTS brand TEXT,
ADD COLUMN IF NOT EXISTS type TEXT;

-- Add comments
COMMENT ON COLUMN consumables.brand IS 'Brand name of the consumable (e.g., BD, Cipla)';
COMMENT ON COLUMN consumables.type IS 'Type/category of consumable (e.g., disposable, reusable, medication)';

-- Create index for filtering
CREATE INDEX IF NOT EXISTS idx_consumables_brand ON consumables(brand);
CREATE INDEX IF NOT EXISTS idx_consumables_type ON consumables(type);
