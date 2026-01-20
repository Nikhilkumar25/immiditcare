-- Migration: 007_create_booking_communications_table.sql
-- Description: Create table for tracking all communications during bookings
-- Date: 2026-01-18

CREATE TABLE IF NOT EXISTS booking_communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id),
  sender_role TEXT NOT NULL CHECK (sender_role IN ('customer', 'nurse', 'doctor', 'admin')),
  message_type TEXT NOT NULL CHECK (message_type IN ('text', 'voice_call', 'video_call', 'system')),
  content TEXT,
  call_duration_seconds INTEGER,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add indexes
CREATE INDEX idx_booking_communications_booking_id ON booking_communications(booking_id);
CREATE INDEX idx_booking_communications_sender_id ON booking_communications(sender_id);
CREATE INDEX idx_booking_communications_type ON booking_communications(message_type);
CREATE INDEX idx_booking_communications_created_at ON booking_communications(created_at DESC);

-- Add comments
COMMENT ON TABLE booking_communications IS 'All communications (text, calls) during a booking for audit and history';
COMMENT ON COLUMN booking_communications.sender_role IS 'Role of the sender: customer, nurse, doctor, or admin';
COMMENT ON COLUMN booking_communications.message_type IS 'Type of communication: text, voice_call, video_call, or system';
COMMENT ON COLUMN booking_communications.call_duration_seconds IS 'Duration of call in seconds (for voice/video calls)';
COMMENT ON COLUMN booking_communications.metadata IS 'Additional metadata like call quality, attachments, etc.';

-- Enable RLS
ALTER TABLE booking_communications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view communications for their bookings"
  ON booking_communications FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.id = booking_communications.booking_id
      AND (
        b.user_id = auth.uid() OR
        EXISTS (SELECT 1 FROM nurses n WHERE b.nurse_id = n.id AND n.profile_id = auth.uid()) OR
        EXISTS (SELECT 1 FROM consultations c JOIN doctors d ON c.doctor_id = d.id WHERE c.booking_id = b.id AND d.profile_id = auth.uid())
      )
    )
  );

CREATE POLICY "Users can create communications for their bookings"
  ON booking_communications FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.id = booking_communications.booking_id
      AND (
        b.user_id = auth.uid() OR
        EXISTS (SELECT 1 FROM nurses n WHERE b.nurse_id = n.id AND n.profile_id = auth.uid()) OR
        EXISTS (SELECT 1 FROM consultations c JOIN doctors d ON c.doctor_id = d.id WHERE c.booking_id = b.id AND d.profile_id = auth.uid())
      )
    )
    AND sender_id = auth.uid()
  );

CREATE POLICY "Admins can manage all communications"
  ON booking_communications FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role = 'admin'
    )
  );
