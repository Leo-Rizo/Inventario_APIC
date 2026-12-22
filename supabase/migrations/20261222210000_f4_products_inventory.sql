-- F4 extension of the existing APIC schema. Apply only after remote inspection.
begin;
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0)
);
create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0),
  symbol text not null check (length(trim(symbol)) > 0)
);
alter table public.products
  add column if not exists apic_code text,
  add column if not exists category_id uuid references public.categories(id),
  add column if not exists unit_id uuid references public.units(id),
  add column if not exists control_type text,
  add column if not exists minimum_stock numeric(16,3),
  add column if not exists archived_at timestamptz,
  add column if not exists description text;
alter table public.products add constraint products_control_type_check check (control_type in ('consumible','retornable','mixto')) not valid;
alter table public.products add constraint products_minimum_stock_check check (minimum_stock is null or minimum_stock >= 0) not valid;
create sequence if not exists public.apic_product_code_seq;
create unique index if not exists products_apic_code_unique on public.products(apic_code);
create or replace function public.assign_apic_product_code() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.apic_code is null then
    new.apic_code := 'APIC-' || lpad(nextval('public.apic_product_code_seq')::text, 6, '0');
  end if;
  return new;
end $$;
drop trigger if exists assign_apic_product_code on public.products;
create trigger assign_apic_product_code before insert on public.products for each row execute function public.assign_apic_product_code();
update public.products set apic_code = 'APIC-' || lpad(nextval('public.apic_product_code_seq')::text, 6, '0') where apic_code is null;
-- Recreate the derived view in the same transaction to widen integer stock to decimals.
drop view public.inventory_balances;
alter table public.stock_movements alter column quantity type numeric(16,3);
create view public.inventory_balances with (security_invoker = true) as
select p.id as product_id, p.name as product_name, l.id as location_id,
  l.name as location_name, coalesce(sum(m.quantity),0::numeric) as quantity
from public.products p cross join public.locations l
left join public.stock_movements m on m.product_id=p.id and m.location_id=l.id
group by p.id,p.name,l.id,l.name;
grant select on public.inventory_balances to authenticated;
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  storage_path text not null unique,
  is_cover boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id)
);
create unique index if not exists product_images_one_cover on public.product_images(product_id) where is_cover;
create index if not exists product_images_product_id on public.product_images(product_id);

alter table public.categories enable row level security;
alter table public.units enable row level security;
alter table public.product_images enable row level security;
grant select, insert on public.categories, public.units to authenticated;
grant select, insert, update, delete on public.product_images to authenticated;
grant update on public.products to authenticated;
create policy categories_member_select on public.categories for select to authenticated using (exists(select 1 from public.apic_members where user_id=auth.uid() and is_active));
create policy categories_member_insert on public.categories for insert to authenticated with check (exists(select 1 from public.apic_members where user_id=auth.uid() and is_active));
create policy units_member_select on public.units for select to authenticated using (exists(select 1 from public.apic_members where user_id=auth.uid() and is_active));
create policy units_member_insert on public.units for insert to authenticated with check (exists(select 1 from public.apic_members where user_id=auth.uid() and is_active));
create policy product_images_member_select on public.product_images for select to authenticated using (exists(select 1 from public.apic_members where user_id=auth.uid() and is_active));
create policy product_images_member_insert on public.product_images for insert to authenticated with check (created_by=auth.uid() and exists(select 1 from public.apic_members where user_id=auth.uid() and is_active));
create policy product_images_member_update on public.product_images for update to authenticated using (exists(select 1 from public.apic_members where user_id=auth.uid() and is_active)) with check (exists(select 1 from public.apic_members where user_id=auth.uid() and is_active));
create policy product_images_member_delete on public.product_images for delete to authenticated using (exists(select 1 from public.apic_members where user_id=auth.uid() and is_active));
create policy product_photos_delete on storage.objects for delete to authenticated using (bucket_id='product-images' and exists(select 1 from public.apic_members where user_id=auth.uid() and is_active));
insert into public.categories(name) values ('Herramientas'),('Materiales'),('Equipo') on conflict(name) do nothing;
insert into public.units(name,symbol) values ('Pieza','pz'),('Kilogramo','kg'),('Metro','m') on conflict(name) do nothing;

create or replace function public.create_product_with_stock(
  p_name text, p_description text, p_category_id uuid, p_unit_id uuid,
  p_control_type text, p_minimum_stock numeric, p_initial jsonb
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_product uuid; v_item jsonb; v_location uuid; v_quantity numeric;
begin
  if auth.uid() is null or not exists(select 1 from public.apic_members where user_id=auth.uid() and is_active) then raise exception 'not authorized'; end if;
  if length(trim(coalesce(p_name,'')))=0 or p_control_type not in ('consumible','retornable','mixto') or (p_minimum_stock is not null and p_minimum_stock<0) then raise exception 'invalid product'; end if;
  if p_category_id is not null and not exists(select 1 from public.categories where id=p_category_id) then raise exception 'invalid category'; end if;
  if p_unit_id is not null and not exists(select 1 from public.units where id=p_unit_id) then raise exception 'invalid unit'; end if;
  insert into public.products(name,description,category_id,unit_id,control_type,minimum_stock,created_by)
  values(trim(p_name),nullif(trim(coalesce(p_description,'')),''),p_category_id,p_unit_id,p_control_type,p_minimum_stock,auth.uid()) returning id into v_product;
  for v_item in select value from jsonb_array_elements(coalesce(p_initial,'[]'::jsonb)) loop
    v_location := (v_item->>'location_id')::uuid;
    v_quantity := (v_item->>'quantity')::numeric;
    if v_quantity < 0 or v_quantity <> round(v_quantity,3) or not exists(select 1 from public.locations where id=v_location) then raise exception 'invalid initial stock'; end if;
    if v_quantity > 0 then insert into public.stock_movements(product_id,location_id,quantity,created_by) values(v_product,v_location,v_quantity,auth.uid()); end if;
  end loop;
  return v_product;
end $$;
revoke all on function public.create_product_with_stock(text,text,uuid,uuid,text,numeric,jsonb) from public;
grant execute on function public.create_product_with_stock(text,text,uuid,uuid,text,numeric,jsonb) to authenticated;

create or replace function public.prevent_stock_movement_change() returns trigger language plpgsql as $$ begin raise exception 'stock movements are immutable'; end $$;
drop trigger if exists prevent_stock_movement_change on public.stock_movements;
create trigger prevent_stock_movement_change before update or delete on public.stock_movements for each row execute function public.prevent_stock_movement_change();
create or replace function public.prevent_product_identity_change() returns trigger language plpgsql as $$
begin
  if new.id is distinct from old.id or new.apic_code is distinct from old.apic_code or new.created_by is distinct from old.created_by or new.created_at is distinct from old.created_at then
    raise exception 'product identity and audit fields are immutable';
  end if;
  return new;
end $$;
drop trigger if exists prevent_product_identity_change on public.products;
create trigger prevent_product_identity_change before update on public.products for each row execute function public.prevent_product_identity_change();
create or replace function public.prevent_photo_identity_change() returns trigger language plpgsql as $$
begin
  if new.id is distinct from old.id or new.product_id is distinct from old.product_id or new.storage_path is distinct from old.storage_path or new.created_by is distinct from old.created_by or new.created_at is distinct from old.created_at then
    raise exception 'photo identity and audit fields are immutable';
  end if;
  return new;
end $$;
drop trigger if exists prevent_photo_identity_change on public.product_images;
create trigger prevent_photo_identity_change before update on public.product_images for each row execute function public.prevent_photo_identity_change();
commit;
