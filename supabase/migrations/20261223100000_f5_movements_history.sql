-- F5 movimientos e historial. Aplicar solo tras autorización explícita.
-- Los movimientos se registran únicamente mediante funciones transaccionales:
-- entradas y salidas, transferencias que conservan el total y correcciones
-- compensatorias. Las inserciones directas desde el cliente quedan cerradas.
begin;

alter table public.stock_movements
  add column if not exists kind text not null default 'entrada',
  add column if not exists reason text,
  add column if not exists note text,
  add column if not exists transfer_id uuid,
  add column if not exists reverses_id uuid references public.stock_movements(id);

alter table public.stock_movements drop constraint if exists stock_movements_kind_check;
alter table public.stock_movements add constraint stock_movements_kind_check
  check (kind in ('entrada','salida','transferencia','compensacion'));

alter table public.stock_movements drop constraint if exists stock_movements_shape_check;
alter table public.stock_movements add constraint stock_movements_shape_check check (
  (kind = 'entrada' and quantity > 0 and transfer_id is null and reverses_id is null)
  or (kind = 'salida' and quantity < 0 and length(trim(coalesce(reason, ''))) > 0 and transfer_id is null and reverses_id is null)
  or (kind = 'transferencia' and quantity <> 0 and transfer_id is not null and reverses_id is null)
  or (kind = 'compensacion' and quantity <> 0 and reverses_id is not null and transfer_id is null)
);

create unique index if not exists stock_movements_one_reversal
  on public.stock_movements(reverses_id) where reverses_id is not null;
create index if not exists stock_movements_transfer_id
  on public.stock_movements(transfer_id) where transfer_id is not null;

-- Cierra la inserción directa: solo las funciones SECURITY DEFINER escriben movimientos.
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'stock_movements' and policyname = 'apic_f5_no_direct_insert') then
    create policy apic_f5_no_direct_insert on public.stock_movements
      as restrictive for insert to authenticated with check (false);
  end if;
end $$;

create or replace function public.register_stock_movement(
  p_product uuid, p_location uuid, p_kind text, p_quantity numeric, p_reason text, p_note text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null or not exists(select 1 from public.apic_members where user_id = auth.uid() and is_active) then raise exception 'not authorized'; end if;
  if p_kind not in ('entrada','salida') then raise exception 'invalid movement kind'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity <> round(p_quantity, 3) then raise exception 'invalid quantity'; end if;
  if p_kind = 'salida' and length(trim(coalesce(p_reason, ''))) = 0 then raise exception 'reason required'; end if;
  if not exists(select 1 from public.products where id = p_product and archived_at is null) then raise exception 'invalid product'; end if;
  if not exists(select 1 from public.locations where id = p_location) then raise exception 'invalid location'; end if;
  insert into public.stock_movements(product_id, location_id, quantity, kind, reason, note, created_by)
  values (p_product, p_location, case when p_kind = 'salida' then -p_quantity else p_quantity end, p_kind,
    nullif(trim(coalesce(p_reason, '')), ''), nullif(trim(coalesce(p_note, '')), ''), auth.uid())
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.transfer_stock(
  p_product uuid, p_from uuid, p_to uuid, p_quantity numeric, p_note text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_transfer uuid := gen_random_uuid(); v_key uuid;
begin
  if auth.uid() is null or not exists(select 1 from public.apic_members where user_id = auth.uid() and is_active) then raise exception 'not authorized'; end if;
  if p_from = p_to then raise exception 'same location'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity <> round(p_quantity, 3) then raise exception 'invalid quantity'; end if;
  if not exists(select 1 from public.products where id = p_product and archived_at is null) then raise exception 'invalid product'; end if;
  if not exists(select 1 from public.locations where id = p_from) or not exists(select 1 from public.locations where id = p_to) then raise exception 'invalid location'; end if;
  -- Candados en orden fijo para evitar interbloqueos entre transferencias opuestas.
  for v_key in select k from unnest(array[p_from, p_to]) as k order by k::text loop
    perform pg_advisory_xact_lock(hashtextextended(p_product::text || ':' || v_key::text, 0));
  end loop;
  insert into public.stock_movements(product_id, location_id, quantity, kind, note, created_by, transfer_id)
  values (p_product, p_from, -p_quantity, 'transferencia', nullif(trim(coalesce(p_note, '')), ''), auth.uid(), v_transfer);
  insert into public.stock_movements(product_id, location_id, quantity, kind, note, created_by, transfer_id)
  values (p_product, p_to, p_quantity, 'transferencia', nullif(trim(coalesce(p_note, '')), ''), auth.uid(), v_transfer);
  return v_transfer;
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
  insert into public.stock_movements(product_id, location_id, quantity, kind, note, created_by, reverses_id)
  values (v_orig.product_id, v_orig.location_id, -v_orig.quantity, 'compensacion', trim(p_note), auth.uid(), p_movement)
  returning id into v_id;
  return v_id;
end $$;

revoke all on function public.register_stock_movement(uuid, uuid, text, numeric, text, text) from public, anon;
revoke all on function public.transfer_stock(uuid, uuid, uuid, numeric, text) from public, anon;
revoke all on function public.reverse_stock_movement(uuid, text) from public, anon;
grant execute on function public.register_stock_movement(uuid, uuid, text, numeric, text, text) to authenticated;
grant execute on function public.transfer_stock(uuid, uuid, uuid, numeric, text) to authenticated;
grant execute on function public.reverse_stock_movement(uuid, text) to authenticated;

commit;
