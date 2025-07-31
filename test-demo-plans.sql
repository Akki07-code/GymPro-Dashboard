-- =====================================================
-- TEST DEMO PLANS CREATION
-- This script tests creating demo plans manually
-- =====================================================

-- First, let's check the current plans table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'plans' 
ORDER BY ordinal_position;

-- Check if duration_unit enum exists and what values it accepts
SELECT 
    t.typname as enum_name,
    e.enumlabel as enum_value
FROM pg_type t 
JOIN pg_enum e ON t.oid = e.enumtypid  
WHERE t.typname = 'duration_unit'
ORDER BY e.enumsortorder;

-- Try to insert a single demo plan manually
INSERT INTO plans (
    gym_id,
    name,
    description,
    price,
    duration,
    duration_unit,
    features
) VALUES (
    'test-gym-id',
    'Test Demo Plan',
    'A test plan to verify insertion works',
    0,
    7,
    'days',
    ARRAY['Access to all gym equipment', 'Free fitness consultation']
) RETURNING *;

-- Check if the insert worked
SELECT * FROM plans WHERE gym_id = 'test-gym-id';

-- Clean up test data
DELETE FROM plans WHERE gym_id = 'test-gym-id'; 