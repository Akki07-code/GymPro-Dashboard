# Logo Upload Setup Guide

## Prerequisites

Before using the logo upload feature, you need to set up Supabase Storage.

## Step 1: Create Storage Bucket

Run this SQL script in your Supabase SQL Editor:

```sql
-- Create storage bucket for gym logos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'gym-logos',
  'gym-logos',
  true,
  2097152, -- 2MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
) ON CONFLICT (id) DO NOTHING;
```

## Step 2: Set Up RLS Policies

Run these policies in your Supabase SQL Editor:

```sql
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
```

## Step 3: Verify Setup

Run this query to verify the storage bucket was created:

```sql
SELECT 
  'Storage bucket created successfully' as status,
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets 
WHERE id = 'gym-logos';
```

## Step 4: Test Logo Upload

1. Go to `/settings/profile` in your application
2. Click "Edit Profile"
3. Upload an image file (JPG, PNG, GIF, or WebP)
4. Fill in other profile details
5. Click "Save Changes"

## Troubleshooting

### Common Issues:

1. **"Storage bucket not found" error**
   - Make sure you ran the storage bucket creation script
   - Check that the bucket name is exactly `gym-logos`

2. **"Permission denied" error**
   - Make sure you ran the RLS policies
   - Check that you're authenticated

3. **"File too large" error**
   - Ensure file is under 2MB
   - Check file type is supported

4. **"Upload failed" error**
   - Check browser console for detailed error
   - Verify Supabase environment variables are set correctly

### Debug Steps:

1. Open browser developer tools (F12)
2. Go to Console tab
3. Try uploading a logo
4. Check for any error messages
5. Look for network requests to Supabase

### Environment Variables:

Make sure these are set in your `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## File Structure

Logos will be stored in this structure:
```
gym-logos/
├── user-id-1/
│   └── logo.jpg
├── user-id-2/
│   └── logo.png
└── ...
```

Each user gets their own folder based on their user ID. 