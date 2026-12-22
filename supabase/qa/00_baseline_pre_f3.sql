-- Esquema base reconstruido para el proyecto de prueba APIC Inventory QA.
-- Refleja el esquema previo a las migraciones F3 (ver docs/REMOTE_SCHEMA.md y las políticas base
-- observadas en producción en solo lectura). Solo para pruebas; no contiene datos.
create table if not exists public.apic_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null
);
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id)
);
create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  location_id uuid not null references public.locations(id),
  quantity integer not null,
  created_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id)
);
create or replace view public.inventory_balances as
select p.id as product_id, l.id as location_id, coalesce(sum(m.quantity), 0)::bigint as quantity
from public.products p cross join public.locations l
left join public.stock_movements m on m.product_id = p.id and m.location_id = l.id
group by p.id, l.id;
alter table public.apic_members enable row level security;
alter table public.locations enable row level security;
alter table public.products enable row level security;
alter table public.stock_movements enable row level security;
create policy member_self on public.apic_members for select to authenticated
  using (user_id = (select auth.uid()));
create policy location_read on public.locations for select to authenticated
  using (exists (select 1 from public.apic_members where user_id = (select auth.uid())));
create policy product_read on public.products for select to authenticated
  using (exists (select 1 from public.apic_members where user_id = (select auth.uid())));
create policy product_insert on public.products for insert to authenticated
  with check (created_by = (select auth.uid()) and exists (select 1 from public.apic_members where user_id = (select auth.uid())));
create policy product_update on public.products for update to authenticated
  using (exists (select 1 from public.apic_members where user_id = (select auth.uid())))
  with check (exists (select 1 from public.apic_members where user_id = (select auth.uid())));
create policy movement_read on public.stock_movements for select to authenticated
  using (exists (select 1 from public.apic_members where user_id = (select auth.uid())));
create policy movement_insert on public.stock_movements for insert to authenticated
  with check (created_by = (select auth.uid()) and exists (select 1 from public.apic_members where user_id = (select auth.uid())));
