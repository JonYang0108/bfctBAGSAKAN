-- Fix permission table connection to user_roles
-- Add foreign key constraint to connect permissions.role to user_roles.role

-- First, add a foreign key constraint on permissions.role referencing user_roles.role
ALTER TABLE public.permissions
ADD CONSTRAINT permissions_role_fkey 
FOREIGN KEY (role) 
REFERENCES public.user_roles(role) ON DELETE CASCADE ON UPDATE CASCADE;

-- Add index for better query performance on role column in permissions table
CREATE INDEX IF NOT EXISTS idx_permissions_role ON public.permissions(role);
