-- Run this in Supabase SQL Editor to create the nurse-related tables

-- Add new columns to nurses table if they don't exist
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS govt_id_number TEXT;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS govt_id_url TEXT;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS certification_url TEXT;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS state TEXT;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS pincode TEXT;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS latitude TEXT;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS longitude TEXT;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE nurses ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES profiles(id) ON DELETE SET NULL;

-- Create nurse_assignments table
CREATE TABLE IF NOT EXISTS nurse_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  nurse_id UUID NOT NULL REFERENCES nurses(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending',
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  rejection_reason TEXT,
  checkin_at TIMESTAMPTZ,
  checkin_latitude TEXT,
  checkin_longitude TEXT,
  checkout_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- Create vital_records table
CREATE TABLE IF NOT EXISTS vital_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  nurse_id UUID NOT NULL REFERENCES nurses(id) ON DELETE CASCADE,
  blood_pressure_systolic INTEGER,
  blood_pressure_diastolic INTEGER,
  pulse INTEGER,
  temperature TEXT,
  oxygen_saturation INTEGER,
  respiration_rate INTEGER,
  weight TEXT,
  blood_glucose INTEGER,
  notes TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create care_notes table
CREATE TABLE IF NOT EXISTS care_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  nurse_id UUID NOT NULL REFERENCES nurses(id) ON DELETE CASCADE,
  note_text TEXT NOT NULL,
  attachments TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create patient_feedback table
CREATE TABLE IF NOT EXISTS patient_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  nurse_id UUID NOT NULL REFERENCES nurses(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on new tables
ALTER TABLE nurse_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE vital_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE care_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_feedback ENABLE ROW LEVEL SECURITY;

-- RLS policies for nurse_assignments
CREATE POLICY "Nurses can view their assignments" ON nurse_assignments
  FOR SELECT USING (
    nurse_id IN (SELECT id FROM nurses WHERE profile_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Nurses can update their assignments" ON nurse_assignments
  FOR UPDATE USING (
    nurse_id IN (SELECT id FROM nurses WHERE profile_id = auth.uid())
  );

-- RLS policies for vital_records
CREATE POLICY "Nurses can insert vitals" ON vital_records
  FOR INSERT WITH CHECK (
    nurse_id IN (SELECT id FROM nurses WHERE profile_id = auth.uid())
  );

CREATE POLICY "Nurses and patients can view vitals" ON vital_records
  FOR SELECT USING (
    nurse_id IN (SELECT id FROM nurses WHERE profile_id = auth.uid())
    OR booking_id IN (SELECT id FROM bookings WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- RLS policies for care_notes
CREATE POLICY "Nurses can insert notes" ON care_notes
  FOR INSERT WITH CHECK (
    nurse_id IN (SELECT id FROM nurses WHERE profile_id = auth.uid())
  );

CREATE POLICY "Nurses and patients can view notes" ON care_notes
  FOR SELECT USING (
    nurse_id IN (SELECT id FROM nurses WHERE profile_id = auth.uid())
    OR booking_id IN (SELECT id FROM bookings WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- RLS policies for patient_feedback
CREATE POLICY "Patients can insert feedback" ON patient_feedback
  FOR INSERT WITH CHECK (patient_id = auth.uid());

CREATE POLICY "Everyone can view feedback" ON patient_feedback
  FOR SELECT USING (
    patient_id = auth.uid()
    OR nurse_id IN (SELECT id FROM nurses WHERE profile_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_nurse_assignments_booking ON nurse_assignments(booking_id);
CREATE INDEX IF NOT EXISTS idx_nurse_assignments_nurse ON nurse_assignments(nurse_id);
CREATE INDEX IF NOT EXISTS idx_nurse_assignments_status ON nurse_assignments(status);
CREATE INDEX IF NOT EXISTS idx_vital_records_booking ON vital_records(booking_id);
CREATE INDEX IF NOT EXISTS idx_care_notes_booking ON care_notes(booking_id);
CREATE INDEX IF NOT EXISTS idx_patient_feedback_booking ON patient_feedback(booking_id);
CREATE INDEX IF NOT EXISTS idx_nurses_status ON nurses(status);
