-- Migration: Create provider assignment tables
-- Description: Maps nurses and doctors to serviceable areas and specific services

-- Drop tables if they exist
DROP TABLE IF EXISTS provider_service_areas CASCADE;
DROP TABLE IF EXISTS provider_services CASCADE;

-- Create provider_service_areas table
-- Links a provider (nurse/doctor) to a serviceable area polygon
CREATE TABLE provider_service_areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL, -- references nurses.id or doctors.id
  provider_type TEXT NOT NULL CHECK (provider_type IN ('nurse', 'doctor')),
  area_id UUID NOT NULL REFERENCES serviceable_areas(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  -- Ensure unique pairing
  UNIQUE(provider_id, provider_type, area_id)
);

-- Create provider_services table
-- Explicitly authorizes a provider to perform a specific service
CREATE TABLE provider_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL, -- references nurses.id or doctors.id
  provider_type TEXT NOT NULL CHECK (provider_type IN ('nurse', 'doctor')),
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  -- Ensure unique pairing
  UNIQUE(provider_id, provider_type, service_id)
);

-- Create indexes
CREATE INDEX idx_provider_areas_provider ON provider_service_areas(provider_id, provider_type);
CREATE INDEX idx_provider_areas_area ON provider_service_areas(area_id);

CREATE INDEX idx_provider_services_provider ON provider_services(provider_id, provider_type);
CREATE INDEX idx_provider_services_service ON provider_services(service_id);

-- Enable RLS
ALTER TABLE provider_service_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE provider_services ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Admins full access
CREATE POLICY "Admins full access provider_service_areas" ON provider_service_areas
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

CREATE POLICY "Admins full access provider_services" ON provider_services
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'));

-- Providers can view their own assignments
CREATE POLICY "Providers view own areas" ON provider_service_areas
  FOR SELECT TO authenticated
  USING (
    -- If user is the provider (needs joining via nurse/doctor table back to profile)
    -- This is complex for a generic check, omitting strict "self" check optimization for now, 
    -- primarily relying on Admin checks. But for functional correctness:
    EXISTS (
        SELECT 1 FROM nurses WHERE nurses.id = provider_service_areas.provider_id AND nurses.profile_id = auth.uid() AND provider_service_areas.provider_type = 'nurse'
    ) OR 
    EXISTS (
        SELECT 1 FROM doctors WHERE doctors.id = provider_service_areas.provider_id AND doctors.profile_id = auth.uid() AND provider_service_areas.provider_type = 'doctor'
    )
  );

CREATE POLICY "Providers view own services" ON provider_services
  FOR SELECT TO authenticated
  USING (
    EXISTS (
        SELECT 1 FROM nurses WHERE nurses.id = provider_services.provider_id AND nurses.profile_id = auth.uid() AND provider_services.provider_type = 'nurse'
    ) OR 
    EXISTS (
        SELECT 1 FROM doctors WHERE doctors.id = provider_services.provider_id AND doctors.profile_id = auth.uid() AND provider_services.provider_type = 'doctor'
    )
  );

COMMENT ON TABLE provider_service_areas IS 'Mapping of providers to geographic areas they serve';
COMMENT ON TABLE provider_services IS 'Mapping of providers to specific services they are authorized to perform';
