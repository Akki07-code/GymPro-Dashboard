-- =====================================================
-- GYMPRO DASHBOARD - COMPLETE DATABASE DEPLOYMENT
-- Ready for Production Deployment
-- =====================================================

-- =====================================================
-- 1. ENABLE REQUIRED EXTENSIONS
-- =====================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 2. CREATE CUSTOM ENUM TYPES
-- =====================================================

-- Create custom types (only if they don't exist)
DO $$ BEGIN
    CREATE TYPE membership_status AS ENUM ('active', 'expired', 'inactive');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_method AS ENUM ('cash', 'card', 'upi', 'bank_transfer');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE duration_unit AS ENUM ('days', 'months', 'years');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE gender_type AS ENUM ('male', 'female', 'other');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =====================================================
-- 3. CREATE MAIN TABLES
-- =====================================================

-- Create plans table
CREATE TABLE IF NOT EXISTS plans (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    gym_id TEXT NOT NULL DEFAULT 'common-gym-id',
    name TEXT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    duration INTEGER NOT NULL,
    duration_unit duration_unit NOT NULL,
    description TEXT,
    features TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create members table
CREATE TABLE IF NOT EXISTS members (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    gym_id TEXT NOT NULL DEFAULT 'common-gym-id',
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    date_of_birth DATE,
    gender gender_type,
    address TEXT,
    city TEXT,
    state TEXT,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    emergency_contact_relationship TEXT,
    membership_plan TEXT NOT NULL,
    start_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    status membership_status DEFAULT 'active',
    payment_method payment_method DEFAULT 'cash',
    notes TEXT,
    last_visit DATE,
    total_visits INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    gym_id TEXT NOT NULL DEFAULT 'common-gym-id',
    member_id UUID REFERENCES members(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    payment_date DATE NOT NULL,
    method payment_method NOT NULL,
    status payment_status DEFAULT 'pending',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create equipment table
CREATE TABLE IF NOT EXISTS equipment (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    gym_id TEXT NOT NULL DEFAULT 'common-gym-id',
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    brand TEXT,
    model TEXT,
    serial_number TEXT,
    purchase_date DATE,
    purchase_price DECIMAL(10,2),
    condition TEXT DEFAULT 'good',
    location TEXT,
    maintenance_notes TEXT,
    last_maintenance_date DATE,
    next_maintenance_date DATE,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create demo_visitors table (for lead tracking)
CREATE TABLE IF NOT EXISTS demo_visitors (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    gym_id TEXT NOT NULL DEFAULT 'common-gym-id',
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT,
    phone TEXT NOT NULL,
    visit_date DATE NOT NULL,
    source TEXT,
    interests TEXT[],
    notes TEXT,
    status TEXT DEFAULT 'new',
    follow_up_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 4. CREATE INDEXES FOR PERFORMANCE
-- =====================================================

-- Plans indexes
CREATE INDEX IF NOT EXISTS idx_plans_gym_id ON plans(gym_id);
CREATE INDEX IF NOT EXISTS idx_plans_name ON plans(name);

-- Members indexes
CREATE INDEX IF NOT EXISTS idx_members_gym_id ON members(gym_id);
CREATE INDEX IF NOT EXISTS idx_members_status ON members(status);
CREATE INDEX IF NOT EXISTS idx_members_expiry ON members(expiry_date);
CREATE INDEX IF NOT EXISTS idx_members_email ON members(email);
CREATE INDEX IF NOT EXISTS idx_members_phone ON members(phone);

-- Payments indexes
CREATE INDEX IF NOT EXISTS idx_payments_gym_id ON payments(gym_id);
CREATE INDEX IF NOT EXISTS idx_payments_member ON payments(member_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- Equipment indexes
CREATE INDEX IF NOT EXISTS idx_equipment_gym_id ON equipment(gym_id);
CREATE INDEX IF NOT EXISTS idx_equipment_category ON equipment(category);
CREATE INDEX IF NOT EXISTS idx_equipment_status ON equipment(status);

-- Demo visitors indexes
CREATE INDEX IF NOT EXISTS idx_demo_visitors_gym_id ON demo_visitors(gym_id);
CREATE INDEX IF NOT EXISTS idx_demo_visitors_visit_date ON demo_visitors(visit_date);

-- Create status index only if the column exists
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'demo_visitors' AND column_name = 'status') THEN
        CREATE INDEX IF NOT EXISTS idx_demo_visitors_status ON demo_visitors(status);
    END IF;
END $$;

-- =====================================================
-- 5. CREATE TRIGGERS FOR AUTO-UPDATED TIMESTAMPS
-- =====================================================

-- Function to update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for all tables with updated_at (only if they don't exist)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_plans_updated_at') THEN
        CREATE TRIGGER update_plans_updated_at BEFORE UPDATE ON plans FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_members_updated_at') THEN
        CREATE TRIGGER update_members_updated_at BEFORE UPDATE ON members FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_equipment_updated_at') THEN
        CREATE TRIGGER update_equipment_updated_at BEFORE UPDATE ON equipment FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_demo_visitors_updated_at') THEN
        CREATE TRIGGER update_demo_visitors_updated_at BEFORE UPDATE ON demo_visitors FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

-- =====================================================
-- 6. UPDATE EXISTING DATA TO COMMON GYM_ID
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

-- Update demo_visitors table
UPDATE demo_visitors SET gym_id = 'common-gym-id' WHERE gym_id IS NOT NULL;
UPDATE demo_visitors SET gym_id = 'common-gym-id' WHERE gym_id IS NULL;

-- Add status column to demo_visitors if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'demo_visitors' AND column_name = 'status') THEN
        ALTER TABLE demo_visitors ADD COLUMN status TEXT DEFAULT 'new';
    END IF;
END $$;

-- =====================================================
-- 7. INSERT SAMPLE DATA (OPTIONAL)
-- =====================================================

-- Insert sample plans
INSERT INTO plans (name, price, duration, duration_unit, description, features, gym_id) VALUES
('Demo Plan', 0, 7, 'days', 'A free trial plan to experience our gym facilities', ARRAY['Access to all gym equipment', 'Free fitness consultation', 'Locker room access', 'Free parking'], 'common-gym-id'),
('Monthly Plan', 1500, 1, 'months', 'Perfect for regular gym-goers who want flexibility', ARRAY['Unlimited gym access', 'Group fitness classes', 'Personal trainer consultation', 'Locker room access', 'Free parking', 'Towel service'], 'common-gym-id'),
('Quarterly Plan', 4000, 3, 'months', 'Great value for committed fitness enthusiasts', ARRAY['All Monthly plan features', 'Priority booking for classes', 'Free fitness assessment', 'Nutrition consultation', 'Guest passes (2 per month)'], 'common-gym-id'),
('Yearly Plan', 12000, 12, 'months', 'Best value for long-term fitness commitment', ARRAY['All Quarterly plan features', 'Free personal training sessions', 'Exclusive member events', 'Free fitness gear', 'Guest passes (5 per month)', 'Priority customer support'], 'common-gym-id')
ON CONFLICT DO NOTHING;

-- Insert sample members
INSERT INTO members (first_name, last_name, email, phone, membership_plan, start_date, expiry_date, status, gym_id) VALUES
('John', 'Doe', 'john.doe@email.com', '+91-9876543210', 'Monthly Plan', '2024-01-01', '2024-12-31', 'active', 'common-gym-id'),
('Jane', 'Smith', 'jane.smith@email.com', '+91-9876543211', 'Quarterly Plan', '2024-01-15', '2024-04-15', 'active', 'common-gym-id'),
('Mike', 'Johnson', 'mike.johnson@email.com', '+91-9876543212', 'Yearly Plan', '2024-01-01', '2024-12-31', 'active', 'common-gym-id'),
('Sarah', 'Williams', 'sarah.williams@email.com', '+91-9876543213', 'Monthly Plan', '2024-02-01', '2024-03-01', 'active', 'common-gym-id'),
('David', 'Brown', 'david.brown@email.com', '+91-9876543214', 'Quarterly Plan', '2024-01-01', '2024-04-01', 'active', 'common-gym-id')
ON CONFLICT DO NOTHING;

-- Insert sample equipment
INSERT INTO equipment (name, category, brand, model, condition, location, gym_id) VALUES
('Treadmill Pro', 'Cardio', 'Life Fitness', 'T5', 'good', 'Cardio Zone', 'common-gym-id'),
('Dumbbells Set', 'Strength', 'York', 'Premium', 'good', 'Weight Room', 'common-gym-id'),
('Bench Press', 'Strength', 'Hammer Strength', 'BP-100', 'excellent', 'Weight Room', 'common-gym-id'),
('Elliptical Trainer', 'Cardio', 'Precor', 'EFX 835', 'good', 'Cardio Zone', 'common-gym-id'),
('Yoga Mats', 'Accessories', 'Liforme', 'Standard', 'good', 'Yoga Studio', 'common-gym-id')
ON CONFLICT DO NOTHING;

-- Insert sample demo visitors
INSERT INTO demo_visitors (first_name, last_name, email, phone, visit_date, source, interests, gym_id) VALUES
('Alex', 'Chen', 'alex.chen@email.com', '+91-9876543220', '2024-01-15', 'Social Media', ARRAY['Weight Training', 'Cardio'], 'common-gym-id'),
('Maria', 'Garcia', 'maria.garcia@email.com', '+91-9876543221', '2024-01-16', 'Referral', ARRAY['Yoga', 'Pilates'], 'common-gym-id'),
('Tom', 'Wilson', 'tom.wilson@email.com', '+91-9876543222', '2024-01-17', 'Website', ARRAY['CrossFit', 'Strength Training'], 'common-gym-id')
ON CONFLICT DO NOTHING;

-- =====================================================
-- 8. VERIFICATION QUERIES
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

-- =====================================================
-- DEPLOYMENT INSTRUCTIONS
-- =====================================================

/*
🚀 DEPLOYMENT STEPS:

1. Open your Supabase Dashboard
2. Go to SQL Editor
3. Copy and paste this ENTIRE file
4. Click "Run" to execute all queries
5. Check the verification results at the bottom
6. Your GymPro Dashboard is now ready!

✅ WHAT THIS SCRIPT DOES:
- Creates all required database tables
- Sets up proper indexes for performance
- Configures auto-updating timestamps
- Updates all data to use 'common-gym-id'
- Inserts sample data for testing
- Verifies everything is working correctly

✅ AFTER DEPLOYMENT:
- All users will see the same data
- Demo plans will be available
- Sample members and equipment included
- Ready for immediate use with your webapp

🎉 SUCCESS INDICATORS:
- All verification queries should show data
- All tables should have records with 'common-gym-id'
- No errors in the execution log
*/ 