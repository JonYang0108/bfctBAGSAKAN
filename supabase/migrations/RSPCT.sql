-- Row-Level Security Policies for Core Tables

-- Profiles policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Staff can view all profiles" ON public.profiles;
CREATE POLICY "Staff can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'staff'));

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
CREATE POLICY "Admins can update any profile" ON public.profiles FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- User roles policies
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Permissions policies
DROP POLICY IF EXISTS "Authenticated users can read permissions" ON public.permissions;
CREATE POLICY "Authenticated users can read permissions" ON public.permissions FOR SELECT TO authenticated USING (true);

-- Stalls policies
DROP POLICY IF EXISTS "Anyone can view stalls" ON public.stalls;
CREATE POLICY "Anyone can view stalls" ON public.stalls FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage stalls" ON public.stalls;
CREATE POLICY "Admins can manage stalls" ON public.stalls FOR ALL USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Staff can update stalls" ON public.stalls;
CREATE POLICY "Staff can update stalls" ON public.stalls FOR UPDATE USING (public.has_role(auth.uid(), 'staff'));

-- Payments policies
DROP POLICY IF EXISTS "Vendors can view own payments" ON public.payments;
CREATE POLICY "Vendors can view own payments" ON public.payments FOR SELECT USING (auth.uid() = vendor_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

DROP POLICY IF EXISTS "Vendors can insert payments" ON public.payments;
CREATE POLICY "Vendors can insert payments" ON public.payments FOR INSERT WITH CHECK (auth.uid() = vendor_id);

DROP POLICY IF EXISTS "Vendors can update own payments" ON public.payments;
CREATE POLICY "Vendors can update own payments" ON public.payments FOR UPDATE USING (auth.uid() = vendor_id);

DROP POLICY IF EXISTS "Admins can manage all payments" ON public.payments;
CREATE POLICY "Admins can manage all payments" ON public.payments FOR ALL USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Staff can update payments" ON public.payments;
CREATE POLICY "Staff can update payments" ON public.payments FOR UPDATE USING (public.has_role(auth.uid(), 'staff'));

-- Announcements policies
DROP POLICY IF EXISTS "Anyone can view announcements" ON public.announcements;
CREATE POLICY "Anyone can view announcements" ON public.announcements FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage announcements" ON public.announcements;
CREATE POLICY "Admins can manage announcements" ON public.announcements FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Notifications policies
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can manage all notifications" ON public.notifications;
CREATE POLICY "Admins can manage all notifications" ON public.notifications FOR ALL USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Authenticated users can insert own notifications" ON public.notifications;
CREATE POLICY "Authenticated users can insert own notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- User valid IDs policies
DROP POLICY IF EXISTS "Users can insert own IDs" ON public.user_valid_ids;
CREATE POLICY "Users can insert own IDs" ON public.user_valid_ids FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own IDs" ON public.user_valid_ids;
CREATE POLICY "Users can view own IDs" ON public.user_valid_ids FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own IDs" ON public.user_valid_ids;
CREATE POLICY "Users can delete own IDs" ON public.user_valid_ids FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all IDs" ON public.user_valid_ids;
CREATE POLICY "Admins can view all IDs" ON public.user_valid_ids FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can manage all IDs" ON public.user_valid_ids;
CREATE POLICY "Admins can manage all IDs" ON public.user_valid_ids FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Vendor requests policies
DROP POLICY IF EXISTS "Admins can view all vendor requests" ON public.vendor_requests;
CREATE POLICY "Admins can view all vendor requests" ON public.vendor_requests FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update vendor requests" ON public.vendor_requests;
CREATE POLICY "Admins can update vendor requests" ON public.vendor_requests FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Users can view own request" ON public.vendor_requests;
CREATE POLICY "Users can view own request" ON public.vendor_requests FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own request" ON public.vendor_requests;
CREATE POLICY "Users can insert own request" ON public.vendor_requests FOR INSERT WITH CHECK (auth.uid() = user_id);