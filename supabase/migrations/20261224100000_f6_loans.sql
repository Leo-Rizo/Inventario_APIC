-- F6 préstamos y devoluciones. Aplicar solo tras autorización explícita.
-- Un préstamo no cambia el total en stock_movements: reduce la disponibilidad.
-- Una devolución la restablece. Las filas de préstamos y devoluciones son
-- inmutables y solo se escriben mediante funciones transaccionales.
-- La validación de stock ahora exige total - préstamos pendientes >= 0, de modo
-- que una salida, transferencia o corrección no puede sacar existencias prestadas.
begin;

create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  location_id uuid not null references public.locations(id),
  responsible text not null check (length(trim(responsible)) > 0),
  destination text not null check (length(trim(destination)) > 0),
  quantity numeric(16,3) not null check (quantity > 0),
  loaned_on timestamptz not null default now(),
  expected_return_on date,
  note text,
  created_by uuid
);

create table if not exists public.loan_returns (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans(id),
  quantity numeric(16,3) not null check (quantity > 0),
  note text,
  returned_at timestamptz not null default now(),
  created_by uuid
);

create index if not exists loans_product_location on public.loans(product_id, location_id);
create index if not exists loan_returns_loan_id on public.loan_returns(loan_id);

create or replace function public.prevent_loan_change() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'loan records are immutable';
end $$;

drop trigger if exists prevent_loan_change on public.loans;
create trigger prevent_loan_change before update or delete on public.loans
  for each row execute function public.prevent_loan_change();
drop trigger if exists prevent_loan_return_change on public.loan_returns;
create trigger prevent_loan_return_change before update or delete on public.loan_returns
  for each row execute function public.prevent_loan_change();

alter table public.loans enable row level security;
alter table public.loan_returns enable row level security;

do $$
declare t text;
begin
  foreach t in array array['loans','loan_returns'] loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'apic_f6_read') then
      execute format('create policy apic_f6_read on public.%I as permissive for select to authenticated using (exists (select 1 from public.apic_members where user_id = (select auth.uid()) and is_active = true))', t);
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'apic_f6_no_direct_write') then
      execute format('create policy apic_f6_no_direct_write on public.%I as restrictive for insert to authenticated with check (false)', t);
      execute format('create policy apic_f6_no_direct_update on public.%I as restrictive for update to authenticated using (false)', t);
      execute format('create policy apic_f6_no_direct_delete on public.%I as restrictive for delete to authenticated using (false)', t);
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'apic_password_gate') then
      execute format('create policy apic_password_gate on public.%I as restrictive for all to authenticated using (public.apic_password_change_complete()) with check (public.apic_password_change_complete())', t);
    end if;
  end loop;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgrelid = 'public.loans'::regclass and tgname = 'apic_reject_temporary_insert') then
    create trigger apic_reject_temporary_insert before insert on public.loans
      for each row execute function public.apic_reject_temporary_insert();
  end if;
  if not exists (select 1 from pg_trigger where tgrelid = 'public.loan_returns'::regclass and tgname = 'apic_reject_temporary_insert') then
    create trigger apic_reject_temporary_insert before insert on public.loan_returns
      for each row execute function public.apic_reject_temporary_insert();
  end if;
end $$;

-- Saldo prestado pendiente por producto y ubicación.
create or replace view public.loan_balances with (security_invoker = true) as
select l.product_id, l.location_id,
  sum(l.quantity) - coalesce(sum(r.returned), 0) as loaned
from public.loans l
left join (select loan_id, sum(quantity) as returned from public.loan_returns group by loan_id) r on r.loan_id = l.id
group by l.product_id, l.location_id;
revoke all on public.loans, public.loan_returns from anon;
grant select on public.loans, public.loan_returns to authenticated;
grant select on public.loan_balances to authenticated;

-- Validación de stock: el total no puede quedar por debajo de lo prestado pendiente.
create or replace function public.check_stock_movement() returns trigger language plpgsql set search_path = '' as $$
declare total numeric; loaned numeric;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.product_id::text || ':' || new.location_id::text, 0));
  select coalesce(sum(quantity), 0) into total from public.stock_movements where product_id = new.product_id and location_id = new.location_id;
  select coalesce((select sum(quantity) from public.loans where product_id = new.product_id and location_id = new.location_id), 0)
    - coalesce((select sum(lr.quantity) from public.loan_returns lr join public.loans l on l.id = lr.loan_id where l.product_id = new.product_id and l.location_id = new.location_id), 0)
    into loaned;
  if total + new.quantity - loaned < 0 then raise exception 'Insufficient stock'; end if;
  return new;
end $$;

create or replace function public.create_loan(
  p_product uuid, p_location uuid, p_responsible text, p_destination text, p_quantity numeric, p_expected_return_on date, p_note text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; total numeric; loaned numeric;
begin
  if auth.uid() is null or not exists(select 1 from public.apic_members where user_id = auth.uid() and is_active) then raise exception 'not authorized'; end if;
  if length(trim(coalesce(p_responsible, ''))) = 0 then raise exception 'responsible required'; end if;
  if length(trim(coalesce(p_destination, ''))) = 0 then raise exception 'destination required'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity <> round(p_quantity, 3) then raise exception 'invalid quantity'; end if;
  if not exists(select 1 from public.products where id = p_product and archived_at is null) then raise exception 'invalid product'; end if;
  if not exists(select 1 from public.locations where id = p_location) then raise exception 'invalid location'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_product::text || ':' || p_location::text, 0));
  select coalesce(sum(quantity), 0) into total from public.stock_movements where product_id = p_product and location_id = p_location;
  select coalesce((select sum(quantity) from public.loans where product_id = p_product and location_id = p_location), 0)
    - coalesce((select sum(lr.quantity) from public.loan_returns lr join public.loans l on l.id = lr.loan_id where l.product_id = p_product and l.location_id = p_location), 0)
    into loaned;
  if total - loaned < p_quantity then raise exception 'Insufficient available stock'; end if;
  insert into public.loans(product_id, location_id, responsible, destination, quantity, expected_return_on, note, created_by)
  values (p_product, p_location, trim(p_responsible), trim(p_destination), p_quantity, p_expected_return_on, nullif(trim(coalesce(p_note, '')), ''), auth.uid())
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.return_loan(p_loan uuid, p_quantity numeric, p_note text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_loan public.loans%rowtype; v_outstanding numeric; v_id uuid;
begin
  if auth.uid() is null or not exists(select 1 from public.apic_members where user_id = auth.uid() and is_active) then raise exception 'not authorized'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity <> round(p_quantity, 3) then raise exception 'invalid quantity'; end if;
  select * into v_loan from public.loans where id = p_loan;
  if not found then raise exception 'loan not found'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_loan.product_id::text || ':' || v_loan.location_id::text, 0));
  select v_loan.quantity - coalesce(sum(quantity), 0) into v_outstanding from public.loan_returns where loan_id = p_loan;
  if v_outstanding <= 0 then raise exception 'loan already returned'; end if;
  if p_quantity > v_outstanding then raise exception 'return exceeds outstanding'; end if;
  insert into public.loan_returns(loan_id, quantity, note, created_by)
  values (p_loan, p_quantity, nullif(trim(coalesce(p_note, '')), ''), auth.uid())
  returning id into v_id;
  return v_id;
end $$;

revoke all on function public.create_loan(uuid, uuid, text, text, numeric, date, text) from public, anon;
revoke all on function public.return_loan(uuid, numeric, text) from public, anon;
grant execute on function public.create_loan(uuid, uuid, text, text, numeric, date, text) to authenticated;
grant execute on function public.return_loan(uuid, numeric, text) to authenticated;

commit;
