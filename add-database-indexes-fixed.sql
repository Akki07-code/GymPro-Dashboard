-- =====================================================
-- ADD CRITICAL DATABASE INDEXES FOR SCALABILITY (FIXED)
-- This script adds performance indexes for better query performance
-- =====================================================

-- Members table indexes
DO $$ 
BEGIN
    -- Index for gym_id + created_at (most common query pattern)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_members_gym_id_created_at') THEN
        CREATE INDEX idx_members_gym_id_created_at ON members(gym_id, created_at DESC);
        RAISE NOTICE 'Created index idx_members_gym_id_created_at';
    END IF;
    
    -- Index for gym_id + expiry_date (for expired/expiring queries)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_members_gym_id_expiry_date') THEN
        CREATE INDEX idx_members_gym_id_expiry_date ON members(gym_id, expiry_date);
        RAISE NOTICE 'Created index idx_members_gym_id_expiry_date';
    END IF;
    
    -- Index for gym_id + status (for active/inactive filtering)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_members_gym_id_status') THEN
        CREATE INDEX idx_members_gym_id_status ON members(gym_id, status);
        RAISE NOTICE 'Created index idx_members_gym_id_status';
    END IF;
    
    -- Index for gym_id + membership_plan (for plan-based queries)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_members_gym_id_membership_plan') THEN
        CREATE INDEX idx_members_gym_id_membership_plan ON members(gym_id, membership_plan);
        RAISE NOTICE 'Created index idx_members_gym_id_membership_plan';
    END IF;
END $$;

-- Payments table indexes
DO $$ 
BEGIN
    -- Index for gym_id + payment_date (for payment history)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_payments_gym_id_payment_date') THEN
        CREATE INDEX idx_payments_gym_id_payment_date ON payments(gym_id, payment_date DESC);
        RAISE NOTICE 'Created index idx_payments_gym_id_payment_date';
    END IF;
    
    -- Index for gym_id + status (for payment status filtering)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_payments_gym_id_status') THEN
        CREATE INDEX idx_payments_gym_id_status ON payments(gym_id, status);
        RAISE NOTICE 'Created index idx_payments_gym_id_status';
    END IF;
    
    -- Index for gym_id + member_id (for member payment history)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_payments_gym_id_member_id') THEN
        CREATE INDEX idx_payments_gym_id_member_id ON payments(gym_id, member_id);
        RAISE NOTICE 'Created index idx_payments_gym_id_member_id';
    END IF;
END $$;

-- Plans table indexes
DO $$ 
BEGIN
    -- Index for gym_id + name (for plan lookup)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_plans_gym_id_name') THEN
        CREATE INDEX idx_plans_gym_id_name ON plans(gym_id, name);
        RAISE NOTICE 'Created index idx_plans_gym_id_name';
    END IF;
    
    -- Index for gym_id + created_at (for plan ordering)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_plans_gym_id_created_at') THEN
        CREATE INDEX idx_plans_gym_id_created_at ON plans(gym_id, created_at DESC);
        RAISE NOTICE 'Created index idx_plans_gym_id_created_at';
    END IF;
END $$;

-- Equipment table indexes
DO $$ 
BEGIN
    -- Index for gym_id + category (for equipment filtering)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_equipment_gym_id_category') THEN
        CREATE INDEX idx_equipment_gym_id_category ON equipment(gym_id, category);
        RAISE NOTICE 'Created index idx_equipment_gym_id_category';
    END IF;
    
    -- Index for gym_id + status (for equipment status filtering)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_equipment_gym_id_status') THEN
        CREATE INDEX idx_equipment_gym_id_status ON equipment(gym_id, status);
        RAISE NOTICE 'Created index idx_equipment_gym_id_status';
    END IF;
    
    -- Index for gym_id + created_at (for equipment ordering)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_equipment_gym_id_created_at') THEN
        CREATE INDEX idx_equipment_gym_id_created_at ON equipment(gym_id, created_at DESC);
        RAISE NOTICE 'Created index idx_equipment_gym_id_created_at';
    END IF;
END $$;

-- Demo visitors table indexes
DO $$ 
BEGIN
    -- Index for gym_id + created_at (for visitor tracking)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_demo_visitors_gym_id_created_at') THEN
        CREATE INDEX idx_demo_visitors_gym_id_created_at ON demo_visitors(gym_id, created_at DESC);
        RAISE NOTICE 'Created index idx_demo_visitors_gym_id_created_at';
    END IF;
    
    -- Index for gym_id + status (for visitor status filtering)
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_demo_visitors_gym_id_status') THEN
        CREATE INDEX idx_demo_visitors_gym_id_status ON demo_visitors(gym_id, status);
        RAISE NOTICE 'Created index idx_demo_visitors_gym_id_status';
    END IF;
END $$;

-- Verify all indexes were created
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename IN ('members', 'payments', 'plans', 'equipment', 'demo_visitors')
AND indexname LIKE 'idx_%'
ORDER BY tablename, indexname;

-- Show index usage statistics (will be populated over time)
-- Note: This query will show data after indexes are used
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan as index_scans,
    idx_tup_read as tuples_read,
    idx_tup_fetch as tuples_fetched
FROM pg_stat_user_indexes 
WHERE tablename IN ('members', 'payments', 'plans', 'equipment', 'demo_visitors')
ORDER BY idx_scan DESC; 