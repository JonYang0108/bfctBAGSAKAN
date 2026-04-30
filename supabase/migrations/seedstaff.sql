-- ===========================================
-- SEED STAFF ACCOUNTS
-- ===========================================
-- Run this AFTER creating staff users in Supabase Dashboard
-- Replace the UUIDs below with actual user IDs

DO $$
DECLARE
    staff1_id UUID := '1ffdb5f3-e531-4c2f-a2b9-d08646299b21';
    staff2_id UUID := '201968d3-544c-4bd3-93e6-183da6e2deee';
    staff3_id UUID := 'c9076e13-0d81-4327-9af3-f3676031a380';
BEGIN

    -- Staff 1 Profile & Role
    INSERT INTO public.profiles (user_id, full_name, email, account_status)
    VALUES (staff1_id, 'Staff Member 1', '1staff@stallhub.com', 'active')
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (staff1_id, 'staff')
    ON CONFLICT (user_id, role) DO NOTHING;

    -- Staff 2 Profile & Role
    INSERT INTO public.profiles (user_id, full_name, email, account_status)
    VALUES (staff2_id, 'Staff Member 2', '2staff@stallhub.com', 'active')
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (staff2_id, 'staff')
    ON CONFLICT (user_id, role) DO NOTHING;

    -- Staff 3 Profile & Role
    INSERT INTO public.profiles (user_id, full_name, email, account_status)
    VALUES (staff3_id, 'Staff Member 3', '3staff@stallhub.com', 'active')
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (staff3_id, 'staff')
    ON CONFLICT (user_id, role) DO NOTHING;

    RAISE NOTICE 'Staff accounts seeded successfully!';
END $$;