-- =====================================================
-- SUPABASE DATABASE UPDATE QUERIES
-- For GymPro Dashboard - Common Database Approach
-- =====================================================

-- =====================================================
-- 1. UPDATE EXISTING PLANS FOR COMMON DATABASE
-- =====================================================

-- Update all existing plans to use common gym_id
UPDATE plans 
SET gym_id = 'common-gym-id' 
WHERE gym_id IS NOT NULL;

-- If you want to update plans that have NULL gym_id as well
UPDATE plans 
SET gym_id = 'common-gym-id' 
WHERE gym_id IS NULL;

-- =====================================================
-- 2. UPDATE EXISTING MEMBERS FOR COMMON DATABASE
-- =====================================================

-- Update all existing members to use common gym_id
UPDATE members 
SET gym_id = 'common-gym-id' 
WHERE gym_id IS NOT NULL;

-- Update members with NULL gym_id
UPDATE members 
SET gym_id = 'common-gym-id' 
WHERE gym_id IS NULL;

-- =====================================================
-- 3. UPDATE EXISTING PAYMENTS FOR COMMON DATABASE
-- =====================================================

-- Update all existing payments to use common gym_id
UPDATE payments 
SET gym_id = 'common-gym-id' 
WHERE gym_id IS NOT NULL;

-- Update payments with NULL gym_id
UPDATE payments 
SET gym_id = 'common-gym-id' 
WHERE gym_id IS NULL;

-- =====================================================
-- 4. UPDATE EXISTING EQUIPMENT FOR COMMON DATABASE
-- =====================================================

-- Update all existing equipment to use common gym_id
UPDATE equipment 
SET gym_id = 'common-gym-id' 
WHERE gym_id IS NOT NULL;

-- Update equipment with NULL gym_id
UPDATE equipment 
SET gym_id = 'common-gym-id' 
WHERE gym_id IS NULL;

-- =====================================================
-- 5. VERIFICATION QUERIES
-- =====================================================

-- Check how many records exist in each table
SELECT 'plans' as table_name, COUNT(*) as total_records FROM plans
UNION ALL
SELECT 'members' as table_name, COUNT(*) as total_records FROM members
UNION ALL
SELECT 'payments' as table_name, COUNT(*) as total_records FROM payments
UNION ALL
SELECT 'equipment' as table_name, COUNT(*) as total_records FROM equipment;

-- Check gym_id distribution in each table
SELECT 'plans' as table_name, gym_id, COUNT(*) as count FROM plans GROUP BY gym_id
UNION ALL
SELECT 'members' as table_name, gym_id, COUNT(*) as count FROM members GROUP BY gym_id
UNION ALL
SELECT 'payments' as table_name, gym_id, COUNT(*) as count FROM payments GROUP BY gym_id
UNION ALL
SELECT 'equipment' as table_name, gym_id, COUNT(*) as count FROM equipment GROUP BY gym_id;

-- =====================================================
-- 6. OPTIONAL: CREATE USER PROFILES TABLE (FOR FUTURE USE)
-- =====================================================

-- Create user_profiles table for role management (optional)
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    role TEXT CHECK (role IN ('owner', 'staff', 'viewer')) DEFAULT 'viewer',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);

-- =====================================================
-- 7. OPTIONAL: RESET ALL DATA (START FRESH)
-- =====================================================

-- WARNING: This will delete ALL data! Use only if you want to start completely fresh.
-- Uncomment these lines if you want to delete all data:

-- DELETE FROM payments;
-- DELETE FROM members;
-- DELETE FROM equipment;
-- DELETE FROM plans;

-- =====================================================
-- 8. SAMPLE DATA INSERTION (OPTIONAL)
-- =====================================================

-- Insert sample plans if you want to start with some data
INSERT INTO plans (name, price, duration, duration_unit, description, features, gym_id) VALUES
('Basic Monthly', 999, 1, 'months', 'Basic monthly membership with access to gym facilities', ARRAY['Gym access', 'Basic equipment', 'Locker room'], 'common-gym-id'),
('Premium Monthly', 1499, 1, 'months', 'Premium monthly membership with additional benefits', ARRAY['Gym access', 'All equipment', 'Locker room', 'Personal trainer consultation', 'Group classes'], 'common-gym-id'),
('Quarterly Plan', 3999, 3, 'months', 'Quarterly membership with discounted rate', ARRAY['Gym access', 'All equipment', 'Locker room', 'Group classes', 'Fitness assessment'], 'common-gym-id'),
('Annual Plan', 12999, 12, 'months', 'Annual membership with maximum savings', ARRAY['Gym access', 'All equipment', 'Locker room', 'Group classes', 'Personal trainer sessions', 'Nutrition consultation', 'Fitness assessment'], 'common-gym-id')
ON CONFLICT DO NOTHING;

-- =====================================================
-- 9. FINAL VERIFICATION
-- =====================================================

-- Verify all data is using common gym_id
SELECT 
    'plans' as table_name,
    COUNT(*) as total_records,
    COUNT(CASE WHEN gym_id = 'common-gym-id' THEN 1 END) as common_gym_records
FROM plans
UNION ALL
SELECT 
    'members' as table_name,
    COUNT(*) as total_records,
    COUNT(CASE WHEN gym_id = 'common-gym-id' THEN 1 END) as common_gym_records
FROM members
UNION ALL
SELECT 
    'payments' as table_name,
    COUNT(*) as total_records,
    COUNT(CASE WHEN gym_id = 'common-gym-id' THEN 1 END) as common_gym_records
FROM payments
UNION ALL
SELECT 
    'equipment' as table_name,
    COUNT(*) as total_records,
    COUNT(CASE WHEN gym_id = 'common-gym-id' THEN 1 END) as common_gym_records
FROM equipment;

-- =====================================================
-- EXECUTION INSTRUCTIONS
-- =====================================================

/*
1. Open your Supabase Dashboard
2. Go to SQL Editor
3. Copy and paste the queries above
4. Run them in this order:
   - First run sections 1-4 (UPDATE queries)
   - Then run section 5 (VERIFICATION queries)
   - Optionally run section 6 (CREATE user_profiles table)
   - Optionally run section 7 (DELETE all data - WARNING!)
   - Optionally run section 8 (INSERT sample data)
   - Finally run section 9 (FINAL VERIFICATION)

5. Check the results to ensure all data is updated correctly
6. Your application should now work with the common database approach
*/ 