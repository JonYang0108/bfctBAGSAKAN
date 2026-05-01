-- Fix Announcement Status Values and Constraints
-- Run this in your Supabase SQL Editor

-- 1. First, create the sync function if it doesn't exist
CREATE OR REPLACE FUNCTION public.sync_announcement_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Sync status from type if status is empty
  IF NEW.status IS NULL OR NEW.status = '' THEN
    NEW.status := CASE
      WHEN NEW.type = 'urgent' THEN 'urgent'
      WHEN NEW.type = 'warning' THEN 'warning'
      ELSE 'normal'
    END;
  END IF;

  -- Sync type from status if type is empty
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

-- 2. Drop and recreate the CHECK constraint to ensure it's correct
ALTER TABLE public.announcements DROP CONSTRAINT IF EXISTS announcements_status_check;

ALTER TABLE public.announcements
ADD CONSTRAINT announcements_status_check 
CHECK (status IN ('normal', 'warning', 'urgent'));

-- 3. Reset the default to 'normal'
ALTER TABLE public.announcements 
ALTER COLUMN status SET DEFAULT 'normal';

-- 4. Update any unexpected status values to 'normal'
UPDATE public.announcements
SET status = 'normal'
WHERE status NOT IN ('normal', 'warning', 'urgent') OR status IS NULL;

-- 5. Drop and recreate the sync trigger
DROP TRIGGER IF EXISTS sync_announcement_fields ON public.announcements;

CREATE TRIGGER sync_announcement_fields
  BEFORE INSERT OR UPDATE ON public.announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_announcement_fields();

-- 6. Verify the sync_trigger is properly set up
SELECT tgname, proname, prosrc 
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE tgname = 'sync_announcement_fields';

-- 7. Verify the current data
SELECT id, title, status, type, created_at 
FROM public.announcements 
ORDER BY created_at DESC 
LIMIT 10;
