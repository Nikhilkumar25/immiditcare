-- Fix for serviceable_areas table
-- Run this in Supabase SQL Editor to enable saving polygons

-- First, add missing columns if they don't exist
DO $$ 
BEGIN
  -- Add version column if missing
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'serviceable_areas' AND column_name = 'version') THEN
    ALTER TABLE serviceable_areas ADD COLUMN version INTEGER DEFAULT 1;
  END IF;
  
  -- Add updated_at column if missing
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'serviceable_areas' AND column_name = 'updated_at') THEN
    ALTER TABLE serviceable_areas ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
  END IF;
  
  -- Add created_by column if missing
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'serviceable_areas' AND column_name = 'created_by') THEN
    ALTER TABLE serviceable_areas ADD COLUMN created_by UUID;
  END IF;
END $$;

-- Drop existing RPC functions if they exist (to recreate them properly)
DROP FUNCTION IF EXISTS create_serviceable_area(TEXT, TEXT, BOOLEAN, UUID);
DROP FUNCTION IF EXISTS update_serviceable_area_geometry(UUID, TEXT, TEXT, BOOLEAN);
DROP FUNCTION IF EXISTS get_area_geojson(UUID);
DROP FUNCTION IF EXISTS check_point_serviceability(DOUBLE PRECISION, DOUBLE PRECISION);

-- Simple function to create a serviceable area
CREATE OR REPLACE FUNCTION create_serviceable_area(
  p_name TEXT,
  p_geometry TEXT,
  p_active BOOLEAN DEFAULT TRUE,
  p_created_by UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  active BOOLEAN,
  created_at TIMESTAMPTZ,
  version INTEGER
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  INSERT INTO serviceable_areas (name, geometry, active, created_by, version)
  VALUES (
    p_name,
    ST_SetSRID(ST_GeomFromGeoJSON(p_geometry), 4326),
    p_active,
    p_created_by,
    1
  )
  RETURNING 
    serviceable_areas.id,
    serviceable_areas.name,
    serviceable_areas.active,
    serviceable_areas.created_at,
    serviceable_areas.version;
END;
$$;

-- Function to get geometry as GeoJSON
CREATE OR REPLACE FUNCTION get_area_geojson(area_id UUID)
RETURNS JSON
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT ST_AsGeoJSON(geometry)::JSON
  FROM serviceable_areas
  WHERE id = area_id;
$$;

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
  updated_at TIMESTAMPTZ,
  version INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  UPDATE serviceable_areas
  SET 
    geometry = ST_SetSRID(ST_GeomFromGeoJSON(p_geometry), 4326),
    name = COALESCE(p_name, serviceable_areas.name),
    active = COALESCE(p_active, serviceable_areas.active),
    updated_at = NOW(),
    version = COALESCE(serviceable_areas.version, 0) + 1
  WHERE serviceable_areas.id = p_area_id
  RETURNING 
    serviceable_areas.id,
    serviceable_areas.name,
    serviceable_areas.active,
    serviceable_areas.updated_at,
    serviceable_areas.version;
END;
$$;

-- Function to check if a point is within any active serviceable area
CREATE OR REPLACE FUNCTION check_point_serviceability(
  p_longitude DOUBLE PRECISION,
  p_latitude DOUBLE PRECISION
)
RETURNS TABLE (
  is_serviceable BOOLEAN,
  area_id UUID,
  area_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  found_area RECORD;
BEGIN
  SELECT sa.id, sa.name
  INTO found_area
  FROM serviceable_areas sa
  WHERE sa.active = true
    AND ST_Contains(sa.geometry, ST_SetSRID(ST_MakePoint(p_longitude, p_latitude), 4326))
  LIMIT 1;
  
  IF found_area IS NOT NULL THEN
    RETURN QUERY SELECT true, found_area.id, found_area.name;
  ELSE
    RETURN QUERY SELECT false, NULL::UUID, NULL::TEXT;
  END IF;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION create_serviceable_area TO authenticated;
GRANT EXECUTE ON FUNCTION get_area_geojson TO authenticated;
GRANT EXECUTE ON FUNCTION update_serviceable_area_geometry TO authenticated;
GRANT EXECUTE ON FUNCTION check_point_serviceability TO authenticated;
GRANT EXECUTE ON FUNCTION check_point_serviceability TO anon;
