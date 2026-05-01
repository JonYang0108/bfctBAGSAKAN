-- Fix Announcements type column constraint to allow urgent and warning values
-- This fixes the save failure when selecting "Warning" or "Urgent" status

-- 1. Drop the existing CHECK constraint on type column (if it exists with old values)
ALTER TABLE public.announcements DROP CONSTRAINT IF EXISTS announcements_type_check;

-- 2. Add a new CHECK constraint that allows the correct type values
-- Note: The type column should accept both legacy values (info, important, new) 
-- and new status-mapped values (urgent, warning)
ALTER TABLE public.announcements
ADD CONSTRAINT announcements_type_check 
CHECK (type IN ('info', 'important', 'new', 'urgent', 'warning'));

-- 3. Also ensure the status column has proper CHECK constraint
ALTER TABLE public.announcements DROP CONSTRAINT IF EXISTS announcements_status_check;

ALTER TABLE public.announcements
ADD CONSTRAINT announcements_status_check 
CHECK (status IN ('normal', 'warning', 'urgent'));

-- 4. Update any existing null status values to 'normal'
UPDATE public.announcements
SET status = 'normal'
WHERE status IS NULL OR status = '';

-- 5. Set default for status column if needed
ALTER TABLE public.announcements 
ALTER COLUMN status SET DEFAULT 'normal';

-- 6. Verify the constraints are properly set
SELECT 
    conname, 
    pg_get_constraintdef(oid) as constraint_def
FROM pg_constraint
WHERE conrelid = 'announcements'::regclass
AND contype = 'c';

-- 7. Verify current data
SELECT id, title, status, type, created_at 
FROM public.announcements 
ORDER BY created_at DESC 
LIMIT 10;
