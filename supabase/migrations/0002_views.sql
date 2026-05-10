-- Supabase SQL migration: 0002_views.sql
-- Views to support cross-table fetching and enrichment.

-- Payments joined with vendor profile (for admin payment history)
create or replace view public.payments_enriched as
select
  p.*, 
  pr.full_name as vendor_full_name,
  pr.email as vendor_email,
  pr.business_name as vendor_business_name
from public.payments p
join public.profiles pr
  on pr.user_id = p.vendor_id;

-- Payments joined with stall + vendor (common dashboard needs)
create or replace view public.payments_with_stall_and_vendor as
select
  p.*, 
  v.full_name as vendor_full_name,
  v.business_name as vendor_business_name,
  s.stall_number,
  s.location as stall_location,
  s.size as stall_size
from public.payments p
join public.profiles v
  on v.user_id = p.vendor_id
join public.stalls s
  on s.id = p.stall_id;

-- Vendor list (role-based) using user_roles + profiles
create or replace view public.vendors as
select
  r.user_id,
  r.role,
  pr.*
from public.user_roles r
join public.profiles pr
  on pr.user_id = r.user_id
where r.role = 'vendor';

-- Notifications joined with recipient profile
create or replace view public.notifications_enriched as
select
  n.*, 
  p.full_name,
  p.business_name
from public.notifications n
left join public.profiles p
  on p.user_id = n.user_id;

-- Vendor requests joined with profile (if it exists)
create or replace view public.vendor_requests_enriched as
select
  vr.*, 
  p.full_name as applicant_full_name,
  p.email as applicant_email,
  p.business_name as applicant_business_name
from public.vendor_requests vr
left join public.profiles p
  on p.user_id = vr.user_id;

