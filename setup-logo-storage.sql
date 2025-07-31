-- =====================================================
-- SETUP LOGO STORAGE FOR GYM PROFILES
-- This script creates the storage bucket for gym logos
-- =====================================================

-- Create storage bucket for gym logos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'gym-logos',
  'gym-logos',
  true,
  2097152, -- 2MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- Create RLS policies for the gym-logos bucket
-- Allow authenticated users to upload their own logos
CREATE POLICY "Users can upload their own gym logos" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'gym-logos' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow public read access to gym logos
CREATE POLICY "Public read access to gym logos" ON storage.objects
FOR SELECT USING (bucket_id = 'gym-logos');

-- Allow users to update their own logos
CREATE POLICY "Users can update their own gym logos" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'gym-logos' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own logos
CREATE POLICY "Users can delete their own gym logos" ON storage.objects
FOR DELETE USING (
  bucket_id = 'gym-logos' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Verify the setup
SELECT 
  'Storage bucket created successfully' as status,
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets 
WHERE id = 'gym-logos'; 