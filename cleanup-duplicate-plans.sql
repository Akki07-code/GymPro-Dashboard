-- =====================================================
-- CLEANUP DUPLICATE PLANS
-- This script removes duplicate plans for each gym
-- =====================================================

-- First, let's see what duplicates exist
SELECT 
    gym_id,
    name,
    COUNT(*) as count
FROM plans 
GROUP BY gym_id, name 
HAVING COUNT(*) > 1
ORDER BY gym_id, name;

-- Remove duplicates, keeping only the first occurrence
DELETE FROM plans 
WHERE id IN (
    SELECT id FROM (
        SELECT id,
               ROW_NUMBER() OVER (PARTITION BY gym_id, name ORDER BY created_at) as rn
        FROM plans
    ) t 
    WHERE t.rn > 1
);

-- Verify cleanup
SELECT 
    gym_id,
    name,
    COUNT(*) as count
FROM plans 
GROUP BY gym_id, name 
HAVING COUNT(*) > 1
ORDER BY gym_id, name;

-- Show final plan count per gym
SELECT 
    gym_id,
    COUNT(*) as plan_count,
    STRING_AGG(name, ', ') as plan_names
FROM plans 
GROUP BY gym_id
ORDER BY gym_id; 