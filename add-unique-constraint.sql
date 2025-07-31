-- =====================================================
-- ADD UNIQUE CONSTRAINT TO PREVENT DUPLICATE PLANS
-- This script adds a unique constraint to prevent duplicate plans per gym
-- =====================================================

-- Add unique constraint to prevent duplicate plan names within the same gym
DO $$ 
BEGIN
    -- Check if the unique constraint already exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'plans_gym_id_name_unique'
    ) THEN
        -- Add unique constraint on gym_id and name combination
        ALTER TABLE plans 
        ADD CONSTRAINT plans_gym_id_name_unique 
        UNIQUE (gym_id, name);
        
        RAISE NOTICE 'Added unique constraint plans_gym_id_name_unique';
    ELSE
        RAISE NOTICE 'Unique constraint plans_gym_id_name_unique already exists';
    END IF;
END $$;

-- Verify the constraint was added
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conname = 'plans_gym_id_name_unique';

-- Test the constraint by trying to insert a duplicate (should fail)
-- This is just a test - it will fail as expected
/*
INSERT INTO plans (gym_id, name, price, duration, duration_unit, description, features)
VALUES ('test-gym-id', 'Test Plan', 100, 1, 'months', 'Test description', ARRAY['test feature'])
ON CONFLICT (gym_id, name) DO NOTHING;
*/ 