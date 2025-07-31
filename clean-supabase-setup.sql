-- =====================================================
-- CLEAN SUPABASE SETUP FOR GYMPRO DASHBOARD
-- Common Database Approach - Only Essential Queries
-- =====================================================

-- =====================================================
-- 1. UPDATE ALL EXISTING DATA TO USE COMMON GYM_ID
-- =====================================================

-- Update plans table
UPDATE plans SET gym_id = 'common-gym-id' WHERE gym_id IS NOT NULL;
UPDATE plans SET gym_id = 'common-gym-id' WHERE gym_id IS NULL;

-- Update members table
UPDATE members SET gym_id = 'common-gym-id' WHERE gym_id IS NOT NULL;
UPDATE members SET gym_id = 'common-gym-id' WHERE gym_id IS NULL;

-- Update payments table
UPDATE payments SET gym_id = 'common-gym-id' WHERE gym_id IS NOT NULL;
UPDATE payments SET gym_id = 'common-gym-id' WHERE gym_id IS NULL;

-- Update equipment table
UPDATE equipment SET gym_id = 'common-gym-id' WHERE gym_id IS NOT NULL;
UPDATE equipment SET gym_id = 'common-gym-id' WHERE gym_id IS NULL;

-- =====================================================
-- 2. VERIFY THE UPDATES WORKED
-- =====================================================

-- Check if all data is now using common gym_id
SELECT 'plans' as table_name, COUNT(*) as total_records FROM plans WHERE gym_id = 'common-gym-id'
UNION ALL
SELECT 'members' as table_name, COUNT(*) as total_records FROM members WHERE gym_id = 'common-gym-id'
UNION ALL
SELECT 'payments' as table_name, COUNT(*) as total_records FROM payments WHERE gym_id = 'common-gym-id'
UNION ALL
SELECT 'equipment' as table_name, COUNT(*) as total_records FROM equipment WHERE gym_id = 'common-gym-id';

-- =====================================================
-- 3. OPTIONAL: ADD SAMPLE PLANS (RUN IF YOU WANT SAMPLE DATA)
-- =====================================================

-- Uncomment the lines below if you want to add sample plans
/*
INSERT INTO plans (name, price, duration, duration_unit, description, features, gym_id) VALUES
('Basic Monthly', 999, 1, 'months', 'Basic monthly membership with access to gym facilities', ARRAY['Gym access', 'Basic equipment', 'Locker room'], 'common-gym-id'),
('Premium Monthly', 1499, 1, 'months', 'Premium monthly membership with additional benefits', ARRAY['Gym access', 'All equipment', 'Locker room', 'Personal trainer consultation', 'Group classes'], 'common-gym-id'),
('Quarterly Plan', 3999, 3, 'months', 'Quarterly membership with discounted rate', ARRAY['Gym access', 'All equipment', 'Locker room', 'Group classes', 'Fitness assessment'], 'common-gym-id'),
('Annual Plan', 12999, 12, 'months', 'Annual membership with maximum savings', ARRAY['Gym access', 'All equipment', 'Locker room', 'Group classes', 'Personal trainer sessions', 'Nutrition consultation', 'Fitness assessment'], 'common-gym-id')
ON CONFLICT DO NOTHING;
*/

-- =====================================================
-- INSTRUCTIONS:
-- =====================================================
/*
1. Open your Supabase Dashboard
2. Go to SQL Editor
3. Copy and paste this entire file
4. Click "Run" to execute all queries
5. Check the verification results
6. Your application is now ready to use!

After running these queries:
- All existing data will use 'common-gym-id'
- All users will see the same data
- Only gym owners can add/edit/delete data
- Staff and viewers can only view data
*/ 