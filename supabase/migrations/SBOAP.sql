-- Storage Buckets and Object Access Policies

INSERT INTO storage.buckets (id, name, public) VALUES ('valid-ids', 'valid-ids', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('receipts', 'receipts', false) ON CONFLICT (id) DO NOTHING;

-- Storage policies for valid-ids
DROP POLICY IF EXISTS "Users can upload own IDs" ON storage.objects;
CREATE POLICY "Users can upload own IDs" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'valid-ids' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can view own IDs" ON storage.objects;
CREATE POLICY "Users can view own IDs" ON storage.objects FOR SELECT USING (bucket_id = 'valid-ids' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can delete own IDs" ON storage.objects;
CREATE POLICY "Users can delete own IDs" ON storage.objects FOR DELETE USING (bucket_id = 'valid-ids' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Admins can view all IDs" ON storage.objects;
CREATE POLICY "Admins can view all IDs" ON storage.objects FOR SELECT USING (bucket_id = 'valid-ids' AND public.has_role(auth.uid(), 'admin'));

-- Storage policies for receipts
DROP POLICY IF EXISTS "Vendors can upload receipts" ON storage.objects;
CREATE POLICY "Vendors can upload receipts" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Vendors can view own receipts" ON storage.objects;
CREATE POLICY "Vendors can view own receipts" ON storage.objects FOR SELECT USING (bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Vendors can update own receipts" ON storage.objects;
CREATE POLICY "Vendors can update own receipts" ON storage.objects FOR UPDATE USING (bucket_id = 'receipts' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Admins can view all receipts" ON storage.objects;
CREATE POLICY "Admins can view all receipts" ON storage.objects FOR SELECT USING (bucket_id = 'receipts' AND public.has_role(auth.uid(), 'admin'));