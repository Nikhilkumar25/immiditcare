-- Run this in Supabase SQL Editor to set up storage for nurse documents
-- NOTE: Using public bucket for MVP simplicity - documents are still protected by obscure paths
-- For production, consider private bucket with signed URLs

-- Create the storage bucket for nurse documents (public for MVP)
INSERT INTO storage.buckets (id, name, public)
VALUES ('nurse-documents', 'nurse-documents', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Allow authenticated users to upload to their own folder
-- Files must be uploaded to a path starting with their user ID
CREATE POLICY "Users can upload their own documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'nurse-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow users to read their own documents
CREATE POLICY "Users can read their own documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'nurse-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow admins to read all nurse documents (for review)
CREATE POLICY "Admins can read all nurse documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'nurse-documents'
  AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Allow admins to delete nurse documents
CREATE POLICY "Admins can delete nurse documents"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'nurse-documents'
  AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Allow public read access (bucket is public for MVP simplicity)
-- Files are still protected by obscure paths (userId/timestamp_random.webp)
CREATE POLICY "Public read access for nurse documents"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'nurse-documents');
