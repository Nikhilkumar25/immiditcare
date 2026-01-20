-- Migration: Create doctors table (Fixed)
-- Description: Creates the doctors table for managing doctor profiles and consultations
-- Run this if you got an error about the 'available' column

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admins have full access to doctors" ON doctors;
DROP POLICY IF EXISTS "Doctors can view their own profile" ON doctors;
DROP POLICY IF EXISTS "Doctors can update their own profile" ON doctors;
DROP POLICY IF EXISTS "Nurses can view available doctors" ON doctors;
DROP POLICY IF EXISTS "Customers can view available doctors" ON doctors;

-- Drop table if it exists (to start fresh)
DROP TABLE IF EXISTS doctors CASCADE;

-- Create doctors table
CREATE TABLE doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  specialization TEXT[] NOT NULL DEFAULT '{}',
  qualification TEXT,
  registration_number TEXT,
  experience_years INTEGER,
  city TEXT,
  state TEXT,
  pincode TEXT,
  consultation_fee INTEGER NOT NULL DEFAULT 500,
  available BOOLEAN NOT NULL DEFAULT true,
  rating TEXT NOT NULL DEFAULT '4.5',
  total_consultations INTEGER NOT NULL DEFAULT 0,
  bio TEXT,
  photo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create indexes for better query performance
CREATE INDEX idx_doctors_profile_id ON doctors(profile_id);
CREATE INDEX idx_doctors_available ON doctors(available);
CREATE INDEX idx_doctors_specialization ON doctors USING GIN(specialization);
CREATE INDEX idx_doctors_city ON doctors(city);

-- Enable Row Level Security
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Admins can do everything
CREATE POLICY "Admins have full access to doctors"
  ON doctors
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Doctors can view and update their own profile
CREATE POLICY "Doctors can view their own profile"
  ON doctors
  FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "Doctors can update their own profile"
  ON doctors
  FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

-- Nurses can view available doctors (for consultation requests)
CREATE POLICY "Nurses can view available doctors"
  ON doctors
  FOR SELECT
  TO authenticated
  USING (
    doctors.available = true
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'nurse'
    )
  );

-- Customers can view available doctors
CREATE POLICY "Customers can view available doctors"
  ON doctors
  FOR SELECT
  TO authenticated
  USING (
    doctors.available = true
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'user'
    )
  );

-- Add comments for documentation
COMMENT ON TABLE doctors IS 'Doctor profiles for remote consultations and supervision';
COMMENT ON COLUMN doctors.specialization IS 'Array of medical specializations';
COMMENT ON COLUMN doctors.registration_number IS 'Medical council registration number';
COMMENT ON COLUMN doctors.consultation_fee IS 'Fee in INR for consultation';
COMMENT ON COLUMN doctors.available IS 'Whether doctor is currently available for consultations';
