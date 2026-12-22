-- F3-R3 password gate. Not applied by this file; review before running in SQL Editor.
-- RLS restrictive policies block direct PostgREST access for accounts that still
-- require a password change. Triggers are added because SECURITY DEFINER functions
-- (for example public.create_product_with_stock) run as the owner and bypass RLS.
begin;

create or replace function public.apic_password_change_complete()
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from auth.users u
    where u.id = auth.uid()
      and (u.raw_app_meta_data ->> 'apic_managed_account') = 'true'
      and (u.raw_app_meta_data ->> 'password_reset_required') = 'false'
  );
$$;
revoke all on function public.apic_password_change_complete() from public, anon;
grant execute on function public.apic_password_change_complete() to authenticated;
grant select, insert, update on public.apic_members to service_role;

do $$
declare t text;
begin
  foreach t in array array['apic_members','categories','units','locations','products','product_images','stock_movements'] loop
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t and policyname='apic_password_gate') then
      execute format('create policy apic_password_gate on public.%I as restrictive for all to authenticated using (public.apic_password_change_complete()) with check (public.apic_password_change_complete())', t);
    end if;
  end loop;
end $$;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='apic_password_gate') then
    create policy apic_password_gate on storage.objects as restrictive for all to authenticated
      using (bucket_id <> 'product-images' or public.apic_password_change_complete())
      with check (bucket_id <> 'product-images' or public.apic_password_change_complete());
  end if;
end $$;

-- Generic insert guard for tables written by SECURITY DEFINER code paths.
create or replace function public.apic_reject_temporary_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.role() <> 'service_role' and not public.apic_password_change_complete() then
    raise exception 'password change required';
  end if;
  return new;
end $$;

drop trigger if exists apic_reject_temporary_product_insert on public.products;
do $$ begin
  if not exists (select 1 from pg_trigger where tgrelid='public.products'::regclass and tgname='apic_reject_temporary_insert') then
    create trigger apic_reject_temporary_insert before insert on public.products
      for each row execute function public.apic_reject_temporary_insert();
  end if;
  if not exists (select 1 from pg_trigger where tgrelid='public.stock_movements'::regclass and tgname='apic_reject_temporary_insert') then
    create trigger apic_reject_temporary_insert before insert on public.stock_movements
      for each row execute function public.apic_reject_temporary_insert();
  end if;
end $$;

commit;
