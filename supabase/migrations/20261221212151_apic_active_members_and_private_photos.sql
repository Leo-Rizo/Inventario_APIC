-- Reconciles the existing APIC schema. No existing table, row or policy is replaced.
alter table public.apic_members
  add column if not exists is_active boolean not null default true;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'apic_members' and policyname = 'apic_active_member_select') then
    create policy apic_active_member_select on public.apic_members
      as restrictive for select to authenticated using (is_active = true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'products' and policyname = 'apic_active_products') then
    create policy apic_active_products on public.products
      as restrictive for all to authenticated
      using (exists (select 1 from public.apic_members where user_id = (select auth.uid()) and is_active = true))
      with check (exists (select 1 from public.apic_members where user_id = (select auth.uid()) and is_active = true));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'locations' and policyname = 'apic_active_locations') then
    create policy apic_active_locations on public.locations
      as restrictive for all to authenticated
      using (exists (select 1 from public.apic_members where user_id = (select auth.uid()) and is_active = true))
      with check (exists (select 1 from public.apic_members where user_id = (select auth.uid()) and is_active = true));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'stock_movements' and policyname = 'apic_active_movements') then
    create policy apic_active_movements on public.stock_movements
      as restrictive for all to authenticated
      using (exists (select 1 from public.apic_members where user_id = (select auth.uid()) and is_active = true))
      with check (exists (select 1 from public.apic_members where user_id = (select auth.uid()) and is_active = true));
  end if;
end $$;

-- The bucket was created privately in the dashboard. These policies grant only
-- active members read and upload access. There is no public or delete policy.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', false)
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'apic_photo_read') then
    create policy apic_photo_read on storage.objects for select to authenticated
      using (bucket_id = 'product-images' and exists
        (select 1 from public.apic_members where user_id = (select auth.uid()) and is_active = true));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'apic_photo_insert') then
    create policy apic_photo_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'product-images' and exists
        (select 1 from public.apic_members where user_id = (select auth.uid()) and is_active = true));
  end if;
end $$;
