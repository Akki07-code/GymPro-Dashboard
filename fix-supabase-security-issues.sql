-- Fix Supabase Security Issues
-- =====================================================
-- This script addresses the security warnings shown in Supabase dashboard

-- 1. FIX FUNCTION SEARCH_PATH ISSUES
-- =====================================================

-- Drop and recreate the update_updated_at_column function with proper security
DROP FUNCTION IF EXISTS update_updated_at_column();

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- 2. CREATE SECURE MEMBER ID GENERATION FUNCTION
-- =====================================================

-- Drop if exists and recreate with proper security
DROP FUNCTION IF EXISTS generate_member_id();

CREATE OR REPLACE FUNCTION generate_member_id()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_member_id TEXT;
    counter INTEGER := 0;
    max_attempts INTEGER := 10;
BEGIN
    LOOP
        -- Generate a 6-digit member ID
        new_member_id := LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
        
        -- Check if it already exists
        IF NOT EXISTS (SELECT 1 FROM members WHERE member_id = new_member_id) THEN
            RETURN new_member_id;
        END IF;
        
        counter := counter + 1;
        IF counter >= max_attempts THEN
            RAISE EXCEPTION 'Unable to generate unique member ID after % attempts', max_attempts;
        END IF;
    END LOOP;
END;
$$;

-- 3. ENABLE ADDITIONAL MFA OPTIONS
-- =====================================================

-- Note: MFA configuration is typically done through Supabase Dashboard
-- Go to Authentication > Settings > Multi-factor Authentication
-- Enable the following options:
-- 1. TOTP (Time-based One-Time Password)
-- 2. SMS (if you have SMS provider configured)
-- 3. Email (if you have email provider configured)

-- 4. ADDITIONAL SECURITY IMPROVEMENTS
-- =====================================================

-- Create a secure function for generating payment IDs
CREATE OR REPLACE FUNCTION generate_payment_id()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_payment_id TEXT;
    counter INTEGER := 0;
    max_attempts INTEGER := 10;
BEGIN
    LOOP
        -- Generate a payment ID with timestamp prefix
        new_payment_id := 'PAY' || TO_CHAR(NOW(), 'YYYYMMDD') || LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0');
        
        -- Check if it already exists
        IF NOT EXISTS (SELECT 1 FROM payments WHERE payment_id = new_payment_id) THEN
            RETURN new_payment_id;
        END IF;
        
        counter := counter + 1;
        IF counter >= max_attempts THEN
            RAISE EXCEPTION 'Unable to generate unique payment ID after % attempts', max_attempts;
        END IF;
    END LOOP;
END;
$$;

-- 5. VERIFICATION QUERIES
-- =====================================================

-- Check function security settings
SELECT 
    proname as function_name,
    prosecdef as security_definer,
    proconfig as search_path
FROM pg_proc 
WHERE proname IN ('update_updated_at_column', 'generate_member_id', 'generate_payment_id');

-- Check if functions are properly created
SELECT 
    routine_name,
    routine_type,
    security_type
FROM information_schema.routines 
WHERE routine_name IN ('update_updated_at_column', 'generate_member_id', 'generate_payment_id')
AND routine_schema = 'public'; 