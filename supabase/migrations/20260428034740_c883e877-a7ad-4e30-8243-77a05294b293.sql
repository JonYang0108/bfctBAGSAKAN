-- Add receipt_url to payments
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS receipt_url text;

-- create_notification RPC
CREATE OR REPLACE FUNCTION public.create_notification(
  _user_id uuid,
  _title text,
  _message text,
  _type text DEFAULT 'system'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _id uuid;
BEGIN
  IF auth.uid() <> _user_id
     AND NOT public.has_role(auth.uid(), 'admin')
     AND NOT public.has_role(auth.uid(), 'staff') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (_user_id, _title, _message, _type)
  RETURNING id INTO _id;

  RETURN _id;
END;
$$;

-- has_permission RPC (simple role-based mapping)
CREATE OR REPLACE FUNCTION public.has_permission(
  _user_id uuid,
  _resource text,
  _action text
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Admins can do anything
  IF public.has_role(_user_id, 'admin') THEN
    RETURN true;
  END IF;

  -- Staff: read-most, update some
  IF public.has_role(_user_id, 'staff') THEN
    IF _action IN ('read', 'select', 'view') THEN
      RETURN true;
    END IF;
    IF _resource IN ('stalls', 'payments') AND _action IN ('update') THEN
      RETURN true;
    END IF;
    RETURN false;
  END IF;

  -- Vendor: manage own records only (check happens in RLS); default deny here
  RETURN false;
END;
$$;