-- Run this in Supabase SQL Editor to create the admin_create_serviceable_area function

CREATE OR REPLACE FUNCTION admin_create_serviceable_area(
  p_name TEXT,
  p_polygon JSONB,
  p_city TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  city TEXT,
  active BOOLEAN,
  created_at TIMESTAMPTZ
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  INSERT INTO serviceable_areas (name, city, geometry, polygon, active, created_by)
  VALUES (
    p_name,
    p_city,
    ST_SetSRID(ST_GeomFromGeoJSON(p_polygon::TEXT), 4326),
    p_polygon,
    true,
    auth.uid()
  )
  RETURNING 
    serviceable_areas.id,
    serviceable_areas.name,
    serviceable_areas.city,
    serviceable_areas.active,
    serviceable_areas.created_at;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION admin_create_serviceable_area TO authenticated;
