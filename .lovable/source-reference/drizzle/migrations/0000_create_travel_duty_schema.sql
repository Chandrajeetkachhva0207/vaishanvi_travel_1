create type public.app_role as enum ('admin', 'driver');
create type public.duty_status as enum ('draft', 'upcoming', 'ongoing', 'completed', 'cancelled');
create type public.duty_type as enum ('one_way', 'round_trip', 'local', 'outstation');

-- Roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own roles, admins read all" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- Customers
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_person text,
  contact_number text,
  email text,
  address text,
  passenger_name text,
  passenger_mobile text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.customers to authenticated;
grant all on public.customers to service_role;
alter table public.customers enable row level security;
create policy "Admins read customers" on public.customers for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add customers" on public.customers for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit customers" on public.customers for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete customers" on public.customers for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- Drivers
create table public.drivers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  full_name text not null,
  mobile text not null,
  email text,
  license_number text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.drivers to authenticated;
grant all on public.drivers to service_role;
alter table public.drivers enable row level security;
create policy "Admins read drivers, drivers read self" on public.drivers for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add drivers" on public.drivers for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit drivers" on public.drivers for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete drivers" on public.drivers for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.current_driver_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.drivers where user_id = auth.uid() and is_active limit 1
$$;
revoke execute on function public.current_driver_id() from public, anon;
grant execute on function public.current_driver_id() to authenticated, service_role;

-- Vehicles
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  model text not null,
  registration_number text not null unique,
  fuel_type text not null default 'Petrol',
  category text not null default 'Sedan',
  seating_capacity integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.vehicles to authenticated;
grant all on public.vehicles to service_role;
alter table public.vehicles enable row level security;
create policy "Signed-in users read vehicles" on public.vehicles for select to authenticated using (true);
create policy "Admins add vehicles" on public.vehicles for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit vehicles" on public.vehicles for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete vehicles" on public.vehicles for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- Duties
create sequence public.duty_code_seq;
create table public.duties (
  id uuid primary key default gen_random_uuid(),
  duty_code text not null unique default ('VT-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.duty_code_seq')::text, 4, '0')),
  customer_id uuid references public.customers(id) on delete set null,
  company_name text not null,
  passenger_name text not null,
  passenger_mobile text not null,
  reporting_time time not null,
  start_date date not null,
  end_date date not null,
  pickup_location text not null,
  destination text not null,
  duty_type public.duty_type not null default 'local',
  vehicle_id uuid references public.vehicles(id) on delete set null,
  driver_id uuid references public.drivers(id) on delete set null,
  special_instructions text,
  advance_amount numeric(12,2) check (advance_amount is null or advance_amount >= 0),
  status public.duty_status not null default 'upcoming',
  actual_start_at timestamptz,
  actual_end_at timestamptz,
  start_km numeric(10,1) check (start_km is null or start_km >= 0),
  end_km numeric(10,1) check (end_km is null or end_km >= 0),
  start_latitude double precision,
  start_longitude double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index duties_driver_id_idx on public.duties (driver_id, start_date);
create index duties_customer_id_idx on public.duties (customer_id);
create index duties_vehicle_id_idx on public.duties (vehicle_id);
create index duties_status_idx on public.duties (status, start_date);
grant select, insert, update, delete on public.duties to authenticated;
grant all on public.duties to service_role;
alter table public.duties enable row level security;
create policy "Admins read all duties, drivers read their assigned duties" on public.duties for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')) or (driver_id = (select public.current_driver_id()) and status <> 'draft'));
create policy "Admins add duties" on public.duties for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit duties" on public.duties for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete duties" on public.duties for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;
create trigger duties_touch before update on public.duties for each row execute function public.touch_updated_at();

-- Duty slips
create sequence public.duty_slip_seq;
create table public.duty_slips (
  id uuid primary key default gen_random_uuid(),
  duty_id uuid not null unique references public.duties(id) on delete cascade,
  slip_number text not null unique default ('VS-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.duty_slip_seq')::text, 4, '0')),
  generated_at timestamptz not null default now(),
  generated_by uuid
);
grant select on public.duty_slips to authenticated;
grant all on public.duty_slips to service_role;
alter table public.duty_slips enable row level security;
create policy "Admins and assigned drivers read slips" on public.duty_slips for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')) or duty_id in (select id from public.duties where driver_id = (select public.current_driver_id())));

-- Fuel transactions
create table public.fuel_transactions (
  id uuid primary key default gen_random_uuid(),
  duty_id uuid not null references public.duties(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  litres numeric(8,2) not null check (litres > 0),
  amount numeric(12,2) not null check (amount > 0),
  fueled_at timestamptz not null default now(),
  station_name text,
  receipt_path text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index fuel_transactions_duty_id_idx on public.fuel_transactions (duty_id, fueled_at);
create index fuel_transactions_vehicle_id_idx on public.fuel_transactions (vehicle_id);
grant select, insert, update, delete on public.fuel_transactions to authenticated;
grant all on public.fuel_transactions to service_role;
alter table public.fuel_transactions enable row level security;
create policy "Admins and assigned drivers read fuel" on public.fuel_transactions for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')) or duty_id in (select id from public.duties where driver_id = (select public.current_driver_id())));
create policy "Admins and assigned drivers add fuel" on public.fuel_transactions for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')) or (
    duty_id in (select id from public.duties where driver_id = (select public.current_driver_id()) and status in ('ongoing', 'completed'))
    and duty_id not in (select duty_id from public.duty_slips)));
create policy "Admins edit fuel" on public.fuel_transactions for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete fuel" on public.fuel_transactions for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- Parking, toll, and other expenses
create table public.duty_expenses (
  id uuid primary key default gen_random_uuid(),
  duty_id uuid not null references public.duties(id) on delete cascade,
  parking_amount numeric(12,2) not null default 0 check (parking_amount >= 0),
  toll_amount numeric(12,2) not null default 0 check (toll_amount >= 0),
  other_amount numeric(12,2) not null default 0 check (other_amount >= 0),
  description text,
  receipt_path text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  check (parking_amount + toll_amount + other_amount > 0)
);
create index duty_expenses_duty_id_idx on public.duty_expenses (duty_id, created_at);
grant select, insert, update, delete on public.duty_expenses to authenticated;
grant all on public.duty_expenses to service_role;
alter table public.duty_expenses enable row level security;
create policy "Admins and assigned drivers read expenses" on public.duty_expenses for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')) or duty_id in (select id from public.duties where driver_id = (select public.current_driver_id())));
create policy "Admins and assigned drivers add expenses" on public.duty_expenses for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')) or (
    duty_id in (select id from public.duties where driver_id = (select public.current_driver_id()) and status in ('ongoing', 'completed'))
    and duty_id not in (select duty_id from public.duty_slips)));
create policy "Admins edit expenses" on public.duty_expenses for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete expenses" on public.duty_expenses for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- Customer signatures
create table public.customer_signatures (
  id uuid primary key default gen_random_uuid(),
  duty_id uuid not null unique references public.duties(id) on delete cascade,
  image_path text not null,
  signer_name text,
  signed_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
grant select, insert, update, delete on public.customer_signatures to authenticated;
grant all on public.customer_signatures to service_role;
alter table public.customer_signatures enable row level security;
create policy "Admins and assigned drivers read signatures" on public.customer_signatures for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')) or duty_id in (select id from public.duties where driver_id = (select public.current_driver_id())));
create policy "Admins and assigned drivers add signatures" on public.customer_signatures for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')) or (
    duty_id in (select id from public.duties where driver_id = (select public.current_driver_id()) and status = 'completed')
    and duty_id not in (select duty_id from public.duty_slips)));
create policy "Admins and assigned drivers replace signatures before slip" on public.customer_signatures for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')) or (
    duty_id in (select id from public.duties where driver_id = (select public.current_driver_id()) and status = 'completed')
    and duty_id not in (select duty_id from public.duty_slips)))
  with check ((select public.has_role((select auth.uid()), 'admin')) or (
    duty_id in (select id from public.duties where driver_id = (select public.current_driver_id()) and status = 'completed')
    and duty_id not in (select duty_id from public.duty_slips)));
create policy "Admins delete signatures" on public.customer_signatures for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- Duty workflow actions
create or replace function public.start_duty(_duty_id uuid, _start_km numeric, _latitude double precision default null, _longitude double precision default null)
returns public.duties language plpgsql security definer set search_path = public as $$
declare d public.duties;
begin
  select * into d from public.duties where id = _duty_id for update;
  if not found then raise exception 'Duty not found'; end if;
  if not (public.has_role(auth.uid(), 'admin') or d.driver_id = public.current_driver_id()) then
    raise exception 'This duty is not assigned to you';
  end if;
  if d.status = 'ongoing' or d.status = 'completed' then raise exception 'This duty has already been started'; end if;
  if d.status <> 'upcoming' then raise exception 'Only upcoming duties can be started'; end if;
  if _start_km is null or _start_km < 0 then raise exception 'Enter a valid starting KM reading'; end if;
  update public.duties set status = 'ongoing', actual_start_at = now(), start_km = _start_km,
    start_latitude = _latitude, start_longitude = _longitude
  where id = _duty_id returning * into d;
  return d;
end; $$;

create or replace function public.stop_duty(_duty_id uuid, _end_km numeric)
returns public.duties language plpgsql security definer set search_path = public as $$
declare d public.duties;
begin
  select * into d from public.duties where id = _duty_id for update;
  if not found then raise exception 'Duty not found'; end if;
  if not (public.has_role(auth.uid(), 'admin') or d.driver_id = public.current_driver_id()) then
    raise exception 'This duty is not assigned to you';
  end if;
  if d.status <> 'ongoing' then raise exception 'Only an ongoing duty can be stopped'; end if;
  if _end_km is null or _end_km < coalesce(d.start_km, 0) then raise exception 'Ending KM must be at least the starting KM'; end if;
  update public.duties set status = 'completed', actual_end_at = now(), end_km = _end_km
  where id = _duty_id returning * into d;
  return d;
end; $$;

create or replace function public.generate_duty_slip(_duty_id uuid)
returns public.duty_slips language plpgsql security definer set search_path = public as $$
declare d public.duties; s public.duty_slips;
begin
  select * into d from public.duties where id = _duty_id;
  if not found then raise exception 'Duty not found'; end if;
  if not (public.has_role(auth.uid(), 'admin') or d.driver_id = public.current_driver_id()) then
    raise exception 'This duty is not assigned to you';
  end if;
  if d.status <> 'completed' then raise exception 'The duty must be completed first'; end if;
  if not exists (select 1 from public.customer_signatures where duty_id = _duty_id) then
    raise exception 'Customer signature is required before generating the slip';
  end if;
  select * into s from public.duty_slips where duty_id = _duty_id;
  if found then return s; end if;
  insert into public.duty_slips (duty_id, generated_by) values (_duty_id, auth.uid()) returning * into s;
  return s;
end; $$;

revoke execute on function public.start_duty(uuid, numeric, double precision, double precision) from public, anon;
revoke execute on function public.stop_duty(uuid, numeric) from public, anon;
revoke execute on function public.generate_duty_slip(uuid) from public, anon;
grant execute on function public.start_duty(uuid, numeric, double precision, double precision) to authenticated;
grant execute on function public.stop_duty(uuid, numeric) to authenticated;
grant execute on function public.generate_duty_slip(uuid) to authenticated;