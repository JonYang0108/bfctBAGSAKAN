DO $$
DECLARE
    admin_id UUID := 'e25ad5a6-fe49-4d9f-b757-7fb32a8096a7';  -- Replace with your UUID
BEGIN
    INSERT INTO public.profiles (user_id, full_name, email, account_status)
    VALUES (admin_id, 'System Administrator', 'admin@stallhub.com', 'active')
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (admin_id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
END $$;