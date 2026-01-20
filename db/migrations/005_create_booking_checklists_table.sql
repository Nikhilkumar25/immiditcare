-- Migration: 005_create_booking_checklists_table.sql
-- Description: Create table for tracking nurse checklists and procedure steps
-- Date: 2026-01-18

CREATE TABLE IF NOT EXISTS booking_checklists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  checklist_type TEXT NOT NULL CHECK (checklist_type IN ('must_carry', 'procedure_step')),
  item_name TEXT NOT NULL,
  item_description TEXT,
  sequence_order INTEGER DEFAULT 0,
  is_required BOOLEAN DEFAULT true,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  completed_by UUID REFERENCES profiles(id),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add indexes
CREATE INDEX idx_booking_checklists_booking_id ON booking_checklists(booking_id);
CREATE INDEX idx_booking_checklists_type ON booking_checklists(checklist_type);
CREATE INDEX idx_booking_checklists_completed ON booking_checklists(is_completed);

-- Add comments
COMMENT ON TABLE booking_checklists IS 'Tracks must-carry items and procedure step completion for each booking';
COMMENT ON COLUMN booking_checklists.checklist_type IS 'Type of checklist item: must_carry (items to bring) or procedure_step (service steps)';
COMMENT ON COLUMN booking_checklists.sequence_order IS 'Order in which items should be completed';
COMMENT ON COLUMN booking_checklists.is_required IS 'Whether this item is mandatory for service completion';

-- Enable RLS
ALTER TABLE booking_checklists ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Nurses can view checklists for their bookings"
  ON booking_checklists FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM bookings b
      JOIN nurses n ON b.nurse_id = n.id
      WHERE b.id = booking_checklists.booking_id
      AND n.profile_id = auth.uid()
    )
  );

CREATE POLICY "Nurses can update checklists for their bookings"
  ON booking_checklists FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM bookings b
      JOIN nurses n ON b.nurse_id = n.id
      WHERE b.id = booking_checklists.booking_id
      AND n.profile_id = auth.uid()
    )
  );

CREATE POLICY "Customers can view checklists for their bookings"
  ON booking_checklists FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.id = booking_checklists.booking_id
      AND b.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all checklists"
  ON booking_checklists FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'admin'
    )
  );
