-- Vendor approval, announcement sync, and notification helper functions

CREATE OR REPLACE FUNCTION public.sync_announcement_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status IS NULL OR NEW.status = '' THEN
    NEW.status := CASE
      WHEN NEW.type = 'urgent' THEN 'urgent'
      WHEN NEW.type = 'warning' THEN 'warning'
      ELSE 'normal'
    END;
  END IF;

  IF NEW.type IS NULL OR NEW.type = '' THEN
    NEW.type := CASE
      WHEN NEW.status = 'urgent' THEN 'urgent'
      WHEN NEW.status = 'warning' THEN 'warning'
      ELSE 'info'
    END;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_announcement_fields ON public.announcements;
CREATE TRIGGER sync_announcement_fields
  BEFORE INSERT OR UPDATE ON public.announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_announcement_fields();

UPDATE public.announcements
SET status = CASE
  WHEN type = 'urgent' THEN 'urgent'
  WHEN type = 'warning' THEN 'warning'
  ELSE 'normal'
END
WHERE status IS NULL OR status NOT IN ('normal', 'warning', 'urgent');

INSERT INTO public.vendor_requests (
  user_id,
  full_name,
  email,
  phone,
  business_name,
  address,
  status,
  decline_reason,
  created_at,
  updated_at
)
SELECT
  profiles.user_id,
  profiles.full_name,
  profiles.email,
  COALESCE(NULLIF(profiles.contact_number, ''), profiles.phone),
  profiles.business_name,
  profiles.address,
  CASE
    WHEN profiles.account_status IN ('active', 'approved') THEN 'approved'
    WHEN profiles.account_status = 'declined' THEN 'declined'
    ELSE 'pending'
  END,
  profiles.decline_reason,
  profiles.created_at,
  profiles.updated_at
FROM public.profiles
ON CONFLICT (user_id) DO UPDATE
SET
  full_name = EXCLUDED.full_name,
  email = EXCLUDED.email,
  phone = EXCLUDED.phone,
  business_name = EXCLUDED.business_name,
  address = EXCLUDED.address,
  status = EXCLUDED.status,
  decline_reason = EXCLUDED.decline_reason,
  updated_at = EXCLUDED.updated_at;

CREATE INDEX IF NOT EXISTS idx_vendor_requests_status ON public.vendor_requests(status);
CREATE INDEX IF NOT EXISTS idx_vendor_requests_created_at ON public.vendor_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_status_created_at ON public.announcements(status, created_at DESC);

DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_stalls_updated_at ON public.stalls;
CREATE TRIGGER update_stalls_updated_at
  BEFORE UPDATE ON public.stalls
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_announcements_updated_at ON public.announcements;
CREATE TRIGGER update_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_payments_updated_at ON public.payments;
CREATE TRIGGER update_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_vendor_requests_updated_at ON public.vendor_requests;
CREATE TRIGGER update_vendor_requests_updated_at
  BEFORE UPDATE ON public.vendor_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.approve_vendor_request(_request_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  request_row public.vendor_requests%ROWTYPE;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can approve vendor requests';
  END IF;

  SELECT *
  INTO request_row
  FROM public.vendor_requests
  WHERE id = _request_id
    AND status = 'pending';

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  UPDATE public.vendor_requests
  SET
    status = 'approved',
    decline_reason = NULL,
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    updated_at = now()
  WHERE id = _request_id;

  INSERT INTO public.profiles (
    user_id,
    full_name,
    email,
    phone,
    business_name,
    address,
    account_status,
    decline_reason
  )
  VALUES (
    request_row.user_id,
    request_row.full_name,
    request_row.email,
    request_row.phone,
    request_row.business_name,
    request_row.address,
    'active',
    NULL
  )
  ON CONFLICT (user_id) DO UPDATE
  SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone = EXCLUDED.phone,
    business_name = EXCLUDED.business_name,
    address = EXCLUDED.address,
    account_status = 'active',
    decline_reason = NULL,
    updated_at = now();

  INSERT INTO public.user_roles (user_id, role)
  VALUES (request_row.user_id, 'vendor')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    request_row.user_id,
    'Account Approved',
    'Your vendor account has been approved. You can now sign in to the platform.',
    'system'
  );

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.decline_vendor_request(
  _request_id UUID,
  _decline_reason TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  request_row public.vendor_requests%ROWTYPE;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can decline vendor requests';
  END IF;

  SELECT *
  INTO request_row
  FROM public.vendor_requests
  WHERE id = _request_id
    AND status = 'pending';

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  UPDATE public.vendor_requests
  SET
    status = 'declined',
    decline_reason = _decline_reason,
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    updated_at = now()
  WHERE id = _request_id;

  INSERT INTO public.profiles (
    user_id,
    full_name,
    email,
    phone,
    business_name,
    address,
    account_status,
    decline_reason
  )
  VALUES (
    request_row.user_id,
    request_row.full_name,
    request_row.email,
    request_row.phone,
    request_row.business_name,
    request_row.address,
    'declined',
    _decline_reason
  )
  ON CONFLICT (user_id) DO UPDATE
  SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone = EXCLUDED.phone,
    business_name = EXCLUDED.business_name,
    address = EXCLUDED.address,
    account_status = 'declined',
    decline_reason = _decline_reason,
    updated_at = now();

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    request_row.user_id,
    'Account Request Declined',
    'Your vendor account request was declined. Reason: ' || _decline_reason,
    'warning'
  );

  RETURN TRUE;
END;
$$;
