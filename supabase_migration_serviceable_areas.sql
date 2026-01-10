-- Serviceable Areas Migration
-- Run this SQL in your Supabase SQL Editor to add PostGIS support and create the serviceable_areas table

-- Enable PostGIS extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create serviceable_areas table with PostGIS geometry
CREATE TABLE IF NOT EXISTS serviceable_areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  geometry GEOMETRY(Polygon, 4326) NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create spatial index on geometry column for fast point-in-polygon queries
CREATE INDEX IF NOT EXISTS serviceable_areas_geometry_idx 
ON serviceable_areas USING GIST (geometry);

-- Create index on active status for faster filtering
CREATE INDEX IF NOT EXISTS serviceable_areas_active_idx 
ON serviceable_areas (active);

-- Add columns to addresses table
ALTER TABLE addresses 
ADD COLUMN IF NOT EXISTS is_serviceable BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS serviceable_area_id UUID REFERENCES serviceable_areas(id) ON DELETE SET NULL;

-- Create index on addresses lat/lng for faster lookups
CREATE INDEX IF NOT EXISTS addresses_lat_lng_idx 
ON addresses (lat, lng);

-- Helper function to check if a point is serviceable
CREATE OR REPLACE FUNCTION check_point_serviceability(
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION
)
RETURNS TABLE (
  area_id UUID,
  area_name TEXT,
  is_serviceable BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sa.id,
    sa.name,
    true AS is_serviceable
  FROM serviceable_areas sa
  WHERE 
    sa.active = true 
    AND ST_Contains(
      sa.geometry, 
      ST_SetSRID(ST_Point(p_lng, p_lat), 4326)
    )
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Function to update address serviceability after saving
CREATE OR REPLACE FUNCTION update_address_serviceability()
RETURNS TRIGGER AS $$
DECLARE
  v_area_id UUID;
  v_is_serviceable BOOLEAN;
BEGIN
  -- Check if coordinates exist
  IF NEW.lat IS NOT NULL AND NEW.lng IS NOT NULL THEN
    -- Find serviceable area
    SELECT area_id, is_serviceable
    INTO v_area_id, v_is_serviceable
    FROM check_point_serviceability(
      NEW.lat::DOUBLE PRECISION,
      NEW.lng::DOUBLE PRECISION
    );
    
    -- Update the record
    NEW.is_serviceable := COALESCE(v_is_serviceable, false);
    NEW.serviceable_area_id := v_area_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-check serviceability on address insert/update
DROP TRIGGER IF EXISTS trigger_update_address_serviceability ON addresses;
CREATE TRIGGER trigger_update_address_serviceability
  BEFORE INSERT OR UPDATE OF lat, lng
  ON addresses
  FOR EACH ROW
  EXECUTE FUNCTION update_address_serviceability();

-- Function to get GeoJSON for a serviceable area
CREATE OR REPLACE FUNCTION get_area_geojson(area_id UUID)
RETURNS JSON AS $$
  SELECT ST_AsGeoJSON(geometry)::JSON
  FROM serviceable_areas
  WHERE id = area_id;
$$ LANGUAGE SQL;

-- Function to create a serviceable area with GeoJSON
CREATE OR REPLACE FUNCTION create_serviceable_area(
  p_name TEXT,
  p_geometry TEXT,
  p_active BOOLEAN DEFAULT true,
  p_created_by UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  active BOOLEAN,
  geometry JSON,
  version INTEGER,
  created_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO serviceable_areas (name, geometry, active, created_by)
  VALUES (
    p_name,
    ST_SetSRID(ST_GeomFromGeoJSON(p_geometry), 4326),
    p_active,
    p_created_by
  )
  RETURNING serviceable_areas.id INTO v_id;
  
  RETURN QUERY
  SELECT 
    sa.id,
    sa.name,
    sa.active,
    ST_AsGeoJSON(sa.geometry)::JSON AS geometry,
    sa.version,
    sa.created_by,
    sa.created_at,
    sa.updated_at
  FROM serviceable_areas sa
  WHERE sa.id = v_id;
END;
$$ LANGUAGE plpgsql;

-- Function to update serviceable area geometry
CREATE OR REPLACE FUNCTION update_serviceable_area_geometry(
  p_area_id UUID,
  p_geometry TEXT,
  p_name TEXT DEFAULT NULL,
  p_active BOOLEAN DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  active BOOLEAN,
  geometry JSON,
  version INTEGER,
  created_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) AS $$
BEGIN
  UPDATE serviceable_areas
  SET 
    geometry = ST_SetSRID(ST_GeomFromGeoJSON(p_geometry), 4326),
    name = COALESCE(p_name, serviceable_areas.name),
    active = COALESCE(p_active, serviceable_areas.active),
    version = version + 1,
    updated_at = NOW()
  WHERE serviceable_areas.id = p_area_id;
  
  RETURN QUERY
  SELECT 
    sa.id,
    sa.name,
    sa.active,
    ST_AsGeoJSON(sa.geometry)::JSON AS geometry,
    sa.version,
    sa.created_by,
    sa.created_at,
    sa.updated_at
  FROM serviceable_areas sa
  WHERE sa.id = p_area_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE serviceable_areas IS 'Polygonal areas where nursing services are available';
COMMENT ON COLUMN serviceable_areas.geometry IS 'PostGIS Polygon with SRID 4326 (WGS 84)';
COMMENT ON FUNCTION check_point_serviceability IS 'Check if a lat/lng point falls within any active serviceable area';
COMMENT ON FUNCTION create_serviceable_area IS 'Create a new serviceable area from GeoJSON polygon';
COMMENT ON FUNCTION update_serviceable_area_geometry IS 'Update serviceable area geometry and increment version';
