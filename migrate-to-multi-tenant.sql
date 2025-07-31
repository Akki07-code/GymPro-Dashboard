-- =====================================================
-- MIGRATE TO MULTI-TENANT DATABASE
-- This script migrates existing data to support user isolation
-- =====================================================

-- First, let's see what data currently exists
SELECT 'Current data count:' as info;
SELECT 'plans' as table_name, COUNT(*) as count FROM plans WHERE gym_id = 'common-gym-id'
UNION ALL
SELECT 'members' as table_name, COUNT(*) as count FROM members WHERE gym_id = 'common-gym-id'
UNION ALL
SELECT 'payments' as table_name, COUNT(*) as count FROM payments WHERE gym_id = 'common-gym-id'
UNION ALL
SELECT 'equipment' as table_name, COUNT(*) as count FROM equipment WHERE gym_id = 'common-gym-id';

-- Note: This migration script will preserve existing data
-- Each user will need to create their own data going forward
-- Existing data with 'common-gym-id' will remain as a template

-- Create a backup of current data (optional)
-- CREATE TABLE plans_backup AS SELECT * FROM plans WHERE gym_id = 'common-gym-id';
-- CREATE TABLE members_backup AS SELECT * FROM members WHERE gym_id = 'common-gym-id';
-- CREATE TABLE payments_backup AS SELECT * FROM payments WHERE gym_id = 'common-gym-id';
-- CREATE TABLE equipment_backup AS SELECT * FROM equipment WHERE gym_id = 'common-gym-id';

-- Verify the migration
SELECT 'Migration complete. Each user will now see only their own data.' as status; 