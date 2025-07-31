-- =====================================================
-- UPDATE INDEXES FOR MULTI-TENANT PERFORMANCE
-- This script adds proper indexes for gym_id filtering
-- =====================================================

-- Add indexes for better performance with gym_id filtering
DO $$ 
BEGIN
    -- Plans table indexes
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_plans_gym_id') THEN
        CREATE INDEX idx_plans_gym_id ON plans(gym_id);
        RAISE NOTICE 'Created index idx_plans_gym_id';
    END IF;
    
    -- Members table indexes
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_members_gym_id') THEN
        CREATE INDEX idx_members_gym_id ON members(gym_id);
        RAISE NOTICE 'Created index idx_members_gym_id';
    END IF;
    
    -- Payments table indexes
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_payments_gym_id') THEN
        CREATE INDEX idx_payments_gym_id ON payments(gym_id);
        RAISE NOTICE 'Created index idx_payments_gym_id';
    END IF;
    
    -- Equipment table indexes
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_equipment_gym_id') THEN
        CREATE INDEX idx_equipment_gym_id ON equipment(gym_id);
        RAISE NOTICE 'Created index idx_equipment_gym_id';
    END IF;
    
    -- Demo visitors table indexes
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_demo_visitors_gym_id') THEN
        CREATE INDEX idx_demo_visitors_gym_id ON demo_visitors(gym_id);
        RAISE NOTICE 'Created index idx_demo_visitors_gym_id';
    END IF;
END $$;

-- Verify indexes
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename IN ('plans', 'members', 'payments', 'equipment', 'demo_visitors')
AND indexname LIKE '%gym_id%'
ORDER BY tablename, indexname; 