-- =====================================================
-- COMPLETE DATABASE CLEANUP - EXACTLY 4 PLANS + 5 EQUIPMENT
-- =====================================================

-- Clean up all tables
DELETE FROM payments;
DELETE FROM members;
DELETE FROM demo_visitors;
DELETE FROM equipment;
DELETE FROM plans;

-- Insert exactly 4 demo plans
INSERT INTO plans (name, price, duration, duration_unit, description, features, gym_id) VALUES
('Demo Plan', 0, 7, 'days', 'A free trial plan to experience our gym facilities', ARRAY['Access to all gym equipment', 'Free fitness consultation', 'Locker room access', 'Free parking'], 'common-gym-id'),
('Monthly Plan', 1500, 1, 'months', 'Perfect for regular gym-goers who want flexibility', ARRAY['Unlimited gym access', 'Group fitness classes', 'Personal trainer consultation', 'Locker room access', 'Free parking', 'Towel service'], 'common-gym-id'),
('Quarterly Plan', 4000, 3, 'months', 'Great value for committed fitness enthusiasts', ARRAY['All Monthly plan features', 'Priority booking for classes', 'Free fitness assessment', 'Nutrition consultation', 'Guest passes (2 per month)'], 'common-gym-id'),
('Yearly Plan', 12000, 12, 'months', 'Best value for long-term fitness commitment', ARRAY['All Quarterly plan features', 'Free personal training sessions', 'Exclusive member events', 'Free fitness gear', 'Guest passes (5 per month)', 'Priority customer support'], 'common-gym-id');

-- Insert exactly 5 sample equipment
INSERT INTO equipment (name, category, brand, model, condition, location, gym_id) VALUES
('Treadmill Pro', 'Cardio', 'Life Fitness', 'T5', 'good', 'Cardio Zone', 'common-gym-id'),
('Dumbbells Set', 'Strength', 'York', 'Premium', 'good', 'Weight Room', 'common-gym-id'),
('Bench Press', 'Strength', 'Hammer Strength', 'BP-100', 'excellent', 'Weight Room', 'common-gym-id'),
('Elliptical Trainer', 'Cardio', 'Precor', 'EFX 835', 'good', 'Cardio Zone', 'common-gym-id'),
('Yoga Mats', 'Accessories', 'Liforme', 'Standard', 'good', 'Yoga Studio', 'common-gym-id');

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Check total records in each table
SELECT 'plans' as table_name, COUNT(*) as total_records FROM plans
UNION ALL
SELECT 'members' as table_name, COUNT(*) as total_records FROM members
UNION ALL
SELECT 'payments' as table_name, COUNT(*) as total_records FROM payments
UNION ALL
SELECT 'equipment' as table_name, COUNT(*) as total_records FROM equipment
UNION ALL
SELECT 'demo_visitors' as table_name, COUNT(*) as total_records FROM demo_visitors;

-- Verify all data uses common gym_id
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
FROM equipment
UNION ALL
SELECT 
    'demo_visitors' as table_name,
    COUNT(*) as total_records,
    COUNT(CASE WHEN gym_id = 'common-gym-id' THEN 1 END) as common_gym_records
FROM demo_visitors; 