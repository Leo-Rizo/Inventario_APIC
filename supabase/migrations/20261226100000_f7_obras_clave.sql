-- F7 clave de obra. Aplicar solo tras autorización explícita.
-- Agrega la clave numérica o alfanumérica de cada obra. Es opcional y, cuando existe, es única.
-- create_obra acepta la clave como segundo parámetro opcional. Se reemplaza la firma anterior.

begin;

alter table public.obras add column if not exists clave text;

alter table public.obras drop constraint if exists obras_clave_format;
alter table public.obras add constraint obras_clave_format check (clave is null or length(trim(clave)) > 0);

create unique index if not exists obras_clave_unique on public.obras (clave) where clave is not null;

drop function if exists public.create_obra(text);

create or replace function public.create_obra(p_name text, p_clave text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null or not exists(select 1 from public.apic_members where user_id = auth.uid() and is_active) then
    raise exception 'not authorized';
  end if;
  if length(trim(coalesce(p_name, ''))) = 0 then
    raise exception 'obra name required';
  end if;
  if exists(select 1 from public.obras where lower(trim(name)) = lower(trim(p_name))) then
    raise exception 'obra already exists';
  end if;
  if p_clave is not null and length(trim(p_clave)) > 0 and exists(select 1 from public.obras where clave = trim(p_clave)) then
    raise exception 'obra clave already exists';
  end if;
  insert into public.obras(name, clave, created_by)
  values (trim(p_name), nullif(trim(coalesce(p_clave, '')), ''), auth.uid())
  returning id into v_id;
  return v_id;
end $$;

revoke all on function public.create_obra(text, text) from public, anon;
grant execute on function public.create_obra(text, text) to authenticated;

commit;
