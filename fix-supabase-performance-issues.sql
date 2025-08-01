-- Fix Supabase Performance Issues
-- =====================================================
-- This script addresses the performance warnings shown in Supabase dashboard

-- 1. OPTIMIZE EXISTING INDEXES
-- =====================================================

-- Drop and recreate indexes with better performance
DROP INDEX IF EXISTS idx_plans_gym_id;
CREATE INDEX CONCURRENTLY idx_plans_gym_id ON plans(gym_id) WHERE gym_id IS NOT NULL;

DROP INDEX IF EXISTS idx_members_gym_id;
CREATE INDEX CONCURRENTLY idx_members_gym_id ON members(gym_id) WHERE gym_id IS NOT NULL;

DROP INDEX IF EXISTS idx_payments_gym_id;
CREATE INDEX CONCURRENTLY idx_payments_gym_id ON payments(gym_id) WHERE gym_id IS NOT NULL;

DROP INDEX IF EXISTS idx_equipment_gym_id;
CREATE INDEX CONCURRENTLY idx_equipment_gym_id ON equipment(gym_id) WHERE gym_id IS NOT NULL;

-- 2. ADD COMPOSITE INDEXES FOR COMMON QUERIES
-- =====================================================

-- Composite index for members with status and expiry date
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_members_gym_status_expiry 
ON members(gym_id, status, expiry_date) 
WHERE gym_id IS NOT NULL;

-- Composite index for payments with date and status
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_gym_date_status 
ON payments(gym_id, payment_date, status) 
WHERE gym_id IS NOT NULL;

-- Composite index for plans with name and price
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_plans_gym_name_price 
ON plans(gym_id, name, price) 
WHERE gym_id IS NOT NULL;

-- 3. ADD PARTIAL INDEXES FOR ACTIVE RECORDS
-- =====================================================

-- Index for active members only
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_members_active 
ON members(gym_id, expiry_date) 
WHERE status = 'active' AND gym_id IS NOT NULL;

-- Index for completed payments only
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_payments_completed 
ON payments(gym_id, payment_date) 
WHERE status = 'completed' AND gym_id IS NOT NULL;

-- 4. OPTIMIZE TABLE STATISTICS
-- =====================================================

-- Update table statistics for better query planning
ANALYZE plans;
ANALYZE members;
ANALYZE payments;
ANALYZE equipment;
ANALYZE demo_visitors;

-- 5. ADD MATERIALIZED VIEWS FOR COMMON REPORTS
-- =====================================================

-- Materialized view for member statistics
CREATE MATERIALIZED VIEW IF NOT EXISTS member_stats AS
SELECT 
    gym_id,
    COUNT(*) as total_members,
    COUNT(*) FILTER (WHERE status = 'active') as active_members,
    COUNT(*) FILTER (WHERE status = 'expired') as expired_members,
    COUNT(*) FILTER (WHERE status = 'inactive') as inactive_members,
    COUNT(*) FILTER (WHERE expiry_date <= CURRENT_DATE + INTERVAL '30 days') as expiring_soon
FROM members 
WHERE gym_id IS NOT NULL
GROUP BY gym_id;

-- Materialized view for payment statistics
CREATE MATERIALIZED VIEW IF NOT EXISTS payment_stats AS
SELECT 
    gym_id,
    COUNT(*) as total_payments,
    COUNT(*) FILTER (WHERE status = 'completed') as completed_payments,
    SUM(amount) FILTER (WHERE status = 'completed') as total_revenue,
    AVG(amount) FILTER (WHERE status = 'completed') as avg_payment_amount
FROM payments 
WHERE gym_id IS NOT NULL
GROUP BY gym_id;

-- 6. CREATE INDEXES FOR MATERIALIZED VIEWS
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_member_stats_gym_id ON member_stats(gym_id);
CREATE INDEX IF NOT EXISTS idx_payment_stats_gym_id ON payment_stats(gym_id);

-- 7. REFRESH MATERIALIZED VIEWS
-- =====================================================

REFRESH MATERIALIZED VIEW member_stats;
REFRESH MATERIALIZED VIEW payment_stats;

-- 8. ADD FUNCTION TO REFRESH STATS
-- =====================================================

CREATE OR REPLACE FUNCTION refresh_stats()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY member_stats;
    REFRESH MATERIALIZED VIEW CONCURRENTLY payment_stats;
END;
$$;

-- 9. CREATE SCHEDULED REFRESH (requires pg_cron extension)
-- =====================================================

-- Note: To enable automatic refresh, you need to:
-- 1. Enable pg_cron extension in Supabase
-- 2. Run: SELECT cron.schedule('refresh-stats', '0 */6 * * *', 'SELECT refresh_stats();');

-- 10. VERIFICATION QUERIES
-- =====================================================

-- Check index usage
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes 
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;

-- Check table statistics
SELECT 
    schemaname,
    tablename,
    n_tup_ins,
    n_tup_upd,
    n_tup_del,
    n_live_tup,
    n_dead_tup
FROM pg_stat_user_tables 
WHERE schemaname = 'public'
ORDER BY n_live_tup DESC;

-- Check materialized view sizes
SELECT 
    schemaname,
    matviewname,
    matviewowner,
    definition
FROM pg_matviews 
WHERE schemaname = 'public'; 