-- F7 obras y asignación de movimientos. Aplicar solo tras autorización explícita.
-- Catálogo de obras con escritura solo por funciones. Salidas, préstamos y sus
-- correcciones pueden asociarse opcionalmente a una obra activa. Una obra cerrada
-- no admite movimientos nuevos; el historial existente conserva su obra.
begin;

create table if not exists public.obras (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  status text not null default 'activa' check (status in ('activa','cerrada')),
  created_at timestamptz not null default now(),
  created_by uuid
);
create unique index if not exists obras_name_unique on public.obras (lower(trim(name)));

alter table public.obras enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'obras' and policyname = 'apic_f7_read') then
    create policy apic_f7_read on public.obras as permissive for select to authenticated
      using (exists (select 1 from public.apic_members where user_id = (select auth.uid()) and is_active = true));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'obras' and policyname = 'apic_f7_no_direct_write') then
    create policy apic_f7_no_direct_write on public.obras as restrictive for insert to authenticated with check (false);
    create policy apic_f7_no_direct_update on public.obras as restrictive for update to authenticated using (false);
    create policy apic_f7_no_direct_delete on public.obras as restrictive for delete to authenticated using (false);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'obras' and policyname = 'apic_password_gate') then
    create policy apic_password_gate on public.obras as restrictive for all to authenticated
      using (public.apic_password_change_complete()) with check (public.apic_password_change_complete());
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgrelid = 'public.obras'::regclass and tgname = 'apic_reject_temporary_insert') then
    create trigger apic_reject_temporary_insert before insert on public.obras
      for each row execute function public.apic_reject_temporary_insert();
  end if;
end $$;

revoke all on public.obras from anon;
grant select on public.obras to authenticated;

alter table public.stock_movements add column if not exists obra_id uuid references public.obras(id);
alter table public.loans add column if not exists obra_id uuid references public.obras(id);

create or replace function public.create_obra(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null or not exists(select 1 from public.apic_members where user_id = auth.uid() and is_active) then raise exception 'not authorized'; end if;
  if length(trim(coalesce(p_name, ''))) = 0 then raise exception 'obra name required'; end if;
  if exists(select 1 from public.obras where lower(trim(name)) = lower(trim(p_name))) then raise exception 'obra already exists'; end if;
  insert into public.obras(name, created_by) values (trim(p_name), auth.uid()) returning id into v_id;
  return v_id;
end $$;

create or replace function public.set_obra_status(p_obra uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists(select 1 from public.apic_members where user_id = auth.uid() and is_active) then raise exception 'not authorized'; end if;
  if p_status not in ('activa','cerrada') then raise exception 'invalid obra status'; end if;
  if not exists(select 1 from public.obras where id = p_obra) then raise exception 'obra not found'; end if;
  update public.obras set status = p_status where id = p_obra;
end $$;

-- Las funciones F5 y F6 cambian de firma para aceptar p_obra; se reemplazan.
drop function if exists public.register_stock_movement(uuid, uuid, text, numeric, text, text);
create or replace function public.register_stock_movement(
  p_product uuid, p_location uuid, p_kind text, p_quantity numeric, p_reason text, p_note text, p_obra uuid default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null or not exists(select 1 from public.apic_members where user_id = auth.uid() and is_active) then raise exception 'not authorized'; end if;
  if p_kind not in ('entrada','salida') then raise exception 'invalid movement kind'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity <> round(p_quantity, 3) then raise exception 'invalid quantity'; end if;
  if p_kind = 'salida' and length(trim(coalesce(p_reason, ''))) = 0 then raise exception 'reason required'; end if;
  if not exists(select 1 from public.products where id = p_product and archived_at is null) then raise exception 'invalid product'; end if;
  if not exists(select 1 from public.locations where id = p_location) then raise exception 'invalid location'; end if;
  if p_obra is not null and not exists(select 1 from public.obras where id = p_obra and status = 'activa') then raise exception 'invalid obra'; end if;
  insert into public.stock_movements(product_id, location_id, quantity, kind, reason, note, created_by, obra_id)
  values (p_product, p_location, case when p_kind = 'salida' then -p_quantity else p_quantity end, p_kind,
    nullif(trim(coalesce(p_reason, '')), ''), nullif(trim(coalesce(p_note, '')), ''), auth.uid(), p_obra)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.reverse_stock_movement(p_movement uuid, p_note text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_orig public.stock_movements%rowtype; v_id uuid;
begin
  if auth.uid() is null or not exists(select 1 from public.apic_members where user_id = auth.uid() and is_active) then raise exception 'not authorized'; end if;
  if length(trim(coalesce(p_note, ''))) = 0 then raise exception 'note required'; end if;
  select * into v_orig from public.stock_movements where id = p_movement;
  if not found then raise exception 'movement not found'; end if;
  if v_orig.kind = 'compensacion' then raise exception 'cannot reverse a correction'; end if;
  if v_orig.kind = 'transferencia' then raise exception 'transfer legs cannot be reversed individually'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_orig.product_id::text || ':' || v_orig.location_id::text, 0));
  if exists(select 1 from public.stock_movements where reverses_id = p_movement) then raise exception 'already reversed'; end if;
  insert into public.stock_movements(product_id, location_id, quantity, kind, note, created_by, reverses_id, obra_id)
  values (v_orig.product_id, v_orig.location_id, -v_orig.quantity, 'compensacion', trim(p_note), auth.uid(), p_movement, v_orig.obra_id)
  returning id into v_id;
  return v_id;
end $$;

drop function if exists public.create_loan(uuid, uuid, text, text, numeric, date, text);
create or replace function public.create_loan(
  p_product uuid, p_location uuid, p_responsible text, p_destination text, p_quantity numeric, p_expected_return_on date, p_note text, p_obra uuid default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; total numeric; loaned numeric;
begin
  if auth.uid() is null or not exists(select 1 from public.apic_members where user_id = auth.uid() and is_active) then raise exception 'not authorized'; end if;
  if length(trim(coalesce(p_responsible, ''))) = 0 then raise exception 'responsible required'; end if;
  if length(trim(coalesce(p_destination, ''))) = 0 then raise exception 'destination required'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity <> round(p_quantity, 3) then raise exception 'invalid quantity'; end if;
  if not exists(select 1 from public.products where id = p_product and archived_at is null) then raise exception 'invalid product'; end if;
  if not exists(select 1 from public.locations where id = p_location) then raise exception 'invalid location'; end if;
  if p_obra is not null and not exists(select 1 from public.obras where id = p_obra and status = 'activa') then raise exception 'invalid obra'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_product::text || ':' || p_location::text, 0));
  select coalesce(sum(quantity), 0) into total from public.stock_movements where product_id = p_product and location_id = p_location;
  select coalesce((select sum(quantity) from public.loans where product_id = p_product and location_id = p_location), 0)
    - coalesce((select sum(lr.quantity) from public.loan_returns lr join public.loans l on l.id = lr.loan_id where l.product_id = p_product and l.location_id = p_location), 0)
    into loaned;
  if total - loaned < p_quantity then raise exception 'Insufficient available stock'; end if;
  insert into public.loans(product_id, location_id, responsible, destination, quantity, expected_return_on, note, created_by, obra_id)
  values (p_product, p_location, trim(p_responsible), trim(p_destination), p_quantity, p_expected_return_on, nullif(trim(coalesce(p_note, '')), ''), auth.uid(), p_obra)
  returning id into v_id;
  return v_id;
end $$;

revoke all on function public.create_obra(text) from public, anon;
revoke all on function public.set_obra_status(uuid, text) from public, anon;
revoke all on function public.register_stock_movement(uuid, uuid, text, numeric, text, text, uuid) from public, anon;
revoke all on function public.reverse_stock_movement(uuid, text) from public, anon;
revoke all on function public.create_loan(uuid, uuid, text, text, numeric, date, text, uuid) from public, anon;
grant execute on function public.create_obra(text) to authenticated;
grant execute on function public.set_obra_status(uuid, text) to authenticated;
grant execute on function public.register_stock_movement(uuid, uuid, text, numeric, text, text, uuid) to authenticated;
grant execute on function public.reverse_stock_movement(uuid, text) to authenticated;
grant execute on function public.create_loan(uuid, uuid, text, text, numeric, date, text, uuid) to authenticated;

commit;
