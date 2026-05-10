-- Supabase SQL migration: 0001_init.sql
-- Baseline schema for the BFCTaxel app.
-- Includes core tables, constraints, indexes.

-- Extensions
create extension if not exists "pgcrypto";

-- Optional: enum-like constraints are enforced via CHECK constraints.

-- Profiles (vendor/customer metadata)
create table if not exists public.profiles (
  id uuid primary key,
  user_id uuid unique not null,
  email text unique not null,
  full_name text not null,
  phone text,
  business_name text,
  address text,
  avatar_url text,
  birthdate text,
  account_status text not null,
  decline_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_account_status_check
  check (account_status in ('active','approved','occupied','available','maintenance','declined'));

-- User roles for authorization/role checks
create table if not exists public.user_roles (
  id uuid primary key,
  user_id uuid not null,
  role text not null,
  created_at timestamptz not null default now(),
  unique (user_id, role),
  foreign key (user_id) references public.profiles(user_id) on delete cascade
);


alter table public.user_roles
  add constraint user_roles_role_check
  check (role in ('admin','vendor','staff'));

-- Upload metadata for valid IDs (base64/inline uploads in current backend)
create table if not exists public.user_valid_ids (
  id uuid primary key,
  user_id uuid not null,
  file_name text not null,
  file_type text not null,
  file_url text,
  storage_path text,
  created_at timestamptz not null default now()
);

create index if not exists user_valid_ids_user_id_idx on public.user_valid_ids (user_id);

-- Vendor requests
create table if not exists public.vendor_requests (
  id uuid primary key,
  user_id uuid not null,

  email text,
  full_name text,
  business_name text,
  phone text,
  address text,
  status text not null,
  decline_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.vendor_requests
  add constraint vendor_requests_status_check
  check (status in ('pending','approved','declined'));

create index if not exists vendor_requests_user_id_idx on public.vendor_requests (user_id);
create index if not exists vendor_requests_status_idx on public.vendor_requests (status);

-- FK: vendor_requests.user_id -> profiles.user_id
alter table public.vendor_requests
  add constraint vendor_requests_user_id_fkey
  foreign key (user_id) references public.profiles(user_id) on delete cascade;


-- Announcements
create table if not exists public.announcements (
  id uuid primary key,
  title text not null,
  content text not null,
  type text not null default 'system',
  created_at timestamptz not null default now()
);

-- Notifications
create table if not exists public.notifications (
  id uuid primary key,
  user_id uuid not null,
  title text not null,
  message text not null,
  type text not null default 'system',
  is_read boolean not null default false,
  related_entity_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_id_created_at_idx on public.notifications (user_id, created_at desc);

-- FK: notifications.user_id -> profiles.user_id
alter table public.notifications
  add constraint notifications_user_id_fkey
  foreign key (user_id) references public.profiles(user_id) on delete cascade;


-- Stalls owned/managed by vendors
create table if not exists public.stalls (
  id uuid primary key,
  stall_number text not null,
  vendor_id uuid not null,
  location text,
  size text,
  monthly_rent numeric,
  notes text,
  status text not null default 'available',
  created_at timestamptz not null default now(),
  unique (stall_number),
  foreign key (vendor_id) references public.profiles(user_id) on delete cascade
);

alter table public.stalls
  add constraint stalls_status_check
  check (status in ('occupied','available','maintenance'));

create index if not exists stalls_vendor_id_idx on public.stalls (vendor_id);

-- Payments
create table if not exists public.payments (
  id uuid primary key,
  vendor_id uuid not null,
  stall_id uuid not null,

  amount numeric not null,
  payment_method text,
  payment_date timestamptz,
  period_month integer not null,
  period_year integer not null,
  status text not null default 'pending',
  receipt_number text,
  receipt_url text,
  approved_by uuid,
  approved_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  foreign key (stall_id) references public.stalls(id) on delete cascade
);

alter table public.payments
  add constraint payments_status_check
  check (status in ('pending','approved','declined'));

create index if not exists payments_vendor_id_payment_date_idx on public.payments (vendor_id, payment_date desc);
create index if not exists payments_stall_id_idx on public.payments (stall_id);
create index if not exists payments_period_idx on public.payments (period_year, period_month);

-- FK: payments.vendor_id -> profiles.user_id
alter table public.payments
  add constraint payments_vendor_id_fkey
  foreign key (vendor_id) references public.profiles(user_id) on delete cascade;

-- RLS (optional). Keep disabled by default for backend service-role usage.

-- If your project enables RLS, you must add policies.

-- Updated_at trigger (profiles)
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- done

