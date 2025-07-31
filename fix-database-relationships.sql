-- =====================================================
-- FIX DATABASE RELATIONSHIPS
-- This script adds proper foreign key relationships
-- =====================================================

-- Add foreign key constraint for members.membership_plan -> plans.id
DO $$ 
BEGIN
    -- Check if the foreign key constraint already exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'members_membership_plan_fkey'
        AND table_name = 'members'
    ) THEN
        -- Add foreign key constraint
        ALTER TABLE members 
        ADD CONSTRAINT members_membership_plan_fkey 
        FOREIGN KEY (membership_plan) REFERENCES plans(id) ON DELETE SET NULL;
        
        RAISE NOTICE 'Added foreign key constraint members_membership_plan_fkey';
    ELSE
        RAISE NOTICE 'Foreign key constraint members_membership_plan_fkey already exists';
    END IF;
END $$;

-- Add foreign key constraint for payments.member_id -> members.id
DO $$ 
BEGIN
    -- Check if the foreign key constraint already exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'payments_member_id_fkey'
        AND table_name = 'payments'
    ) THEN
        -- Add foreign key constraint
        ALTER TABLE payments 
        ADD CONSTRAINT payments_member_id_fkey 
        FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE;
        
        RAISE NOTICE 'Added foreign key constraint payments_member_id_fkey';
    ELSE
        RAISE NOTICE 'Foreign key constraint payments_member_id_fkey already exists';
    END IF;
END $$;

-- Verify the relationships
SELECT 
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name IN ('members', 'payments')
ORDER BY tc.table_name, kcu.column_name; 