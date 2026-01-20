-- Migration: 006_create_doctor_tasks_table.sql
-- Description: Create table for doctor task assignments to nurses
-- Date: 2026-01-18

CREATE TABLE IF NOT EXISTS doctor_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES doctors(id),
  nurse_id UUID NOT NULL REFERENCES nurses(id),
  task_description TEXT NOT NULL,
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('urgent', 'normal', 'low')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add indexes
CREATE INDEX idx_doctor_tasks_booking_id ON doctor_tasks(booking_id);
CREATE INDEX idx_doctor_tasks_doctor_id ON doctor_tasks(doctor_id);
CREATE INDEX idx_doctor_tasks_nurse_id ON doctor_tasks(nurse_id);
CREATE INDEX idx_doctor_tasks_status ON doctor_tasks(status);
CREATE INDEX idx_doctor_tasks_priority ON doctor_tasks(priority);

-- Add comments
COMMENT ON TABLE doctor_tasks IS 'Tasks assigned by doctors to nurses during service execution';
COMMENT ON COLUMN doctor_tasks.priority IS 'Task priority: urgent, normal, or low';
COMMENT ON COLUMN doctor_tasks.status IS 'Task status: pending, in_progress, completed, or cancelled';

-- Enable RLS
ALTER TABLE doctor_tasks ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Doctors can manage their own tasks"
  ON doctor_tasks FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM doctors d
      WHERE d.id = doctor_tasks.doctor_id
      AND d.profile_id = auth.uid()
    )
  );

CREATE POLICY "Nurses can view and update tasks assigned to them"
  ON doctor_tasks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM nurses n
      WHERE n.id = doctor_tasks.nurse_id
      AND n.profile_id = auth.uid()
    )
  );

CREATE POLICY "Nurses can update task status"
  ON doctor_tasks FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM nurses n
      WHERE n.id = doctor_tasks.nurse_id
      AND n.profile_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM nurses n
      WHERE n.id = doctor_tasks.nurse_id
      AND n.profile_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all tasks"
  ON doctor_tasks FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'admin'
    )
  );
