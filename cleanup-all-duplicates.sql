-- =====================================================
-- CLEANUP ALL DUPLICATE PLANS FOR ALL GYMS
-- This script removes duplicate plans for all gym IDs
-- =====================================================

-- First, let's see the current state - all gyms and their plan counts
SELECT 
    gym_id,
    COUNT(*) as total_plans,
    COUNT(DISTINCT name) as unique_plans,
    STRING_AGG(name, ', ') as all_plan_names
FROM plans 
GROUP BY gym_id
ORDER BY gym_id;

-- Show which gyms have duplicates
SELECT 
    gym_id,
    name,
    COUNT(*) as duplicate_count
FROM plans 
GROUP BY gym_id, name 
HAVING COUNT(*) > 1
ORDER BY gym_id, name;

-- Remove ALL duplicates across ALL gyms, keeping only the first occurrence
DELETE FROM plans 
WHERE id IN (
    SELECT id FROM (
        SELECT id,
               ROW_NUMBER() OVER (PARTITION BY gym_id, name ORDER BY created_at) as rn
        FROM plans
    ) t 
    WHERE t.rn > 1
);

-- Verify cleanup - should show no duplicates
SELECT 
    gym_id,
    name,
    COUNT(*) as count
FROM plans 
GROUP BY gym_id, name 
HAVING COUNT(*) > 1
ORDER BY gym_id, name;

-- Show final state after cleanup
SELECT 
    gym_id,
    COUNT(*) as final_plan_count,
    STRING_AGG(name, ', ') as final_plan_names
FROM plans 
GROUP BY gym_id
ORDER BY gym_id;

-- Summary
SELECT 
    'CLEANUP COMPLETE' as status,
    COUNT(DISTINCT gym_id) as total_gyms,
    COUNT(*) as total_plans,
    COUNT(DISTINCT name) as unique_plan_types
FROM plans; 