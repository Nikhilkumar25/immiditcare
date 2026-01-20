-- Migration: 004_add_immediate_care_zone_config.sql
-- Description: Add immediate care configuration to serviceable_areas table
-- Date: 2026-01-18

-- Add new columns to serviceable_areas table
ALTER TABLE serviceable_areas
ADD COLUMN IF NOT EXISTS immediate_care_response_time_minutes INTEGER DEFAULT 20,
ADD COLUMN IF NOT EXISTS immediate_care_radius_meters INTEGER DEFAULT 5000;

-- Add comments
COMMENT ON COLUMN serviceable_areas.immediate_care_response_time_minutes IS 'Target response time for immediate care requests in this area (minutes)';
COMMENT ON COLUMN serviceable_areas.immediate_care_radius_meters IS 'Maximum service radius for immediate care in this area (meters)';

-- Add check constraints
ALTER TABLE serviceable_areas
ADD CONSTRAINT check_immediate_care_response_time 
  CHECK (immediate_care_response_time_minutes > 0 AND immediate_care_response_time_minutes <= 60);

ALTER TABLE serviceable_areas
ADD CONSTRAINT check_immediate_care_radius 
  CHECK (immediate_care_radius_meters > 0 AND immediate_care_radius_meters <= 50000);
