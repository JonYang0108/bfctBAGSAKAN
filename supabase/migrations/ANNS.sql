-- Fix Announcements status values

-- First, add the status column if it doesn't exist
ALTER TABLE public.announcements
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'normal';

-- Update any existing 'active' status to 'normal' for consistency
UPDATE public.announcements
SET status = 'normal'
WHERE status = 'active' OR status IS NULL;

-- Ensure the status column accepts 'normal', 'warning', 'urgent'
ALTER TABLE public.announcements
ALTER COLUMN status TYPE text,
ALTER COLUMN status SET DEFAULT 'normal';

-- Add CHECK constraint if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'announcements_status_check'
  ) THEN
    ALTER TABLE public.announcements
    ADD CONSTRAINT announcements_status_check 
    CHECK (status IN ('normal', 'warning', 'urgent'));
  END IF;
END
$$;
