-- 1. Add status column to announcements
ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

-- 2. Create vendor_requests table
CREATE TABLE IF NOT EXISTS public.vendor_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  business_name text,
  status text NOT NULL DEFAULT 'pending',
  decline_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.vendor_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage vendor_requests"
  ON public.vendor_requests FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view own vendor_requests"
  ON public.vendor_requests FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own vendor_requests"
  ON public.vendor_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own vendor_requests"
  ON public.vendor_requests FOR UPDATE
  USING (auth.uid() = user_id);

CREATE TRIGGER trg_vendor_requests_updated_at
  BEFORE UPDATE ON public.vendor_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Add status/approved_by to payments if not already
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS approved_by uuid,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz;

-- 3. approve_vendor_request RPC
CREATE OR REPLACE FUNCTION public.approve_vendor_request(_request_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  UPDATE public.vendor_requests
  SET status = 'approved', updated_at = now()
  WHERE id = _request_id
  RETURNING user_id INTO _user_id;

  IF _user_id IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.profiles
  SET account_status = 'approved', updated_at = now()
  WHERE user_id = _user_id;

  RETURN true;
END;
$$;

-- 4. decline_vendor_request RPC
CREATE OR REPLACE FUNCTION public.decline_vendor_request(_request_id uuid, _decline_reason text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  UPDATE public.vendor_requests
  SET status = 'declined', decline_reason = _decline_reason, updated_at = now()
  WHERE id = _request_id
  RETURNING user_id INTO _user_id;

  IF _user_id IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.profiles
  SET account_status = 'declined', decline_reason = _decline_reason, updated_at = now()
  WHERE user_id = _user_id;

  RETURN true;
END;
$$;

-- 5. approve_payment RPC
CREATE OR REPLACE FUNCTION public.approve_payment(_payment_id uuid, _approved_by uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  UPDATE public.payments
  SET status = 'approved', approved_by = _approved_by, approved_at = now()
  WHERE id = _payment_id;

  RETURN FOUND;
END;
$$;

-- 6. upload_valid_id RPC
CREATE OR REPLACE FUNCTION public.upload_valid_id(
  _user_id uuid,
  _file_url text,
  _file_name text,
  _storage_path text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _id uuid;
BEGIN
  IF auth.uid() <> _user_id AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  INSERT INTO public.user_valid_ids (user_id, file_url, file_name, storage_path, file_type)
  VALUES (_user_id, _file_url, _file_name, _storage_path, 'image')
  RETURNING id INTO _id;

  RETURN _id;
END;
$$;