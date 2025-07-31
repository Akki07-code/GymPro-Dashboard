-- =====================================================
-- FIX MEMBER_ID CONSTRAINT ISSUE
-- This script fixes the "null value in column member_id" error
-- =====================================================

-- Check if member_id column exists and make it nullable
DO $$ 
BEGIN
    -- Check if member_id column exists
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'members' 
        AND column_name = 'member_id'
    ) THEN
        -- Make member_id nullable
        ALTER TABLE members ALTER COLUMN member_id DROP NOT NULL;
        RAISE NOTICE 'Made member_id column nullable';
    ELSE
        -- Add member_id column as nullable
        ALTER TABLE members ADD COLUMN member_id TEXT;
        RAISE NOTICE 'Added member_id column as nullable';
    END IF;
END $$;

-- Alternative: If you want to remove the member_id column entirely
-- (uncomment the lines below if you want to remove it)
/*
DO $$ 
BEGIN
    -- Check if member_id column exists and remove it
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'members' 
        AND column_name = 'member_id'
    ) THEN
        ALTER TABLE members DROP COLUMN member_id;
        RAISE NOTICE 'Removed member_id column';
    END IF;
END $$;
*/

-- Verify the fix
SELECT 
    column_name, 
    is_nullable, 
    data_type 
FROM information_schema.columns 
WHERE table_name = 'members' 
AND column_name = 'member_id'; 