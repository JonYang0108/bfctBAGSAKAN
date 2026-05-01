-- Fix Announcements RLS Policies for INSERT Operations

-- Drop existing broken policy
DROP POLICY IF EXISTS "Admins can manage announcements" ON public.announcements;

-- SELECT: All authenticated users can view announcements (for dashboards and landing page)
CREATE POLICY "Anyone can view announcements" ON public.announcements
FOR SELECT USING (auth.role() = 'authenticated');

-- INSERT: Admins can create announcements
CREATE POLICY "Admins can insert announcements" ON public.announcements
FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- UPDATE: Admins can update announcements
CREATE POLICY "Admins can update announcements" ON public.announcements
FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- DELETE: Admins can delete announcements
CREATE POLICY "Admins can delete announcements" ON public.announcements
FOR DELETE USING (public.has_role(auth.uid(), 'admin'));
