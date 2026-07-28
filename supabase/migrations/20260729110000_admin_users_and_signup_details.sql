-- One login form, two account roles, and administrator-managed access.

alter table public.profiles
  add column if not exists address text;

alter table public.clients
  add column if not exists address text;

-- Remove the former intermediate auth role. Team records remain separate from
-- login permissions; an account must explicitly be an admin to use back office.
update public.profiles set role = 'client' where role = 'staff';
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('client', 'admin'));

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $fn$
  select public.is_admin();
$fn$;

-- Public sign-up metadata is untrusted. Every self-created account is a client,
-- while optional contact fields are copied to both identity and CRM records.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  created_name text;
  created_phone text;
  created_address text;
begin
  created_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(new.email, '@', 1)
  );
  created_phone := nullif(trim(new.raw_user_meta_data ->> 'phone'), '');
  created_address := nullif(trim(new.raw_user_meta_data ->> 'address'), '');

  insert into public.profiles (id, full_name, email, phone, address, role)
  values (new.id, created_name, new.email, created_phone, created_address, 'client')
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), profiles.full_name),
        phone = coalesce(excluded.phone, profiles.phone),
        address = coalesce(excluded.address, profiles.address);

  insert into public.clients (profile_id, name, email, phone, address, joined_at)
  values (new.id, created_name, new.email, created_phone, created_address, current_date)
  on conflict (profile_id) do update
    set email = excluded.email,
        name = coalesce(nullif(public.clients.name, ''), excluded.name),
        phone = coalesce(excluded.phone, public.clients.phone),
        address = coalesce(excluded.address, public.clients.address);

  return new;
end;
$fn$;

-- Browser users may edit their own contact data, but cannot grant themselves
-- administrator access. Trusted dashboard/service contexts remain usable.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security invoker
set search_path = public
as $fn$
begin
  if new.role is distinct from old.role
     and not public.is_admin()
     and coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin')
  then
    raise exception 'only an administrator may change account roles' using errcode = '42501';
  end if;
  return new;
end;
$fn$;

-- The admin panel calls this function instead of performing a raw role update.
-- Keeping the last administrator prevents an accidental total lockout.
create or replace function public.set_user_role(p_user_id uuid, p_role text)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $fn$
declare
  updated_profile public.profiles;
  admin_count integer;
begin
  if not public.is_admin() then
    raise exception 'administrator access required' using errcode = '42501';
  end if;

  if p_role not in ('client', 'admin') then
    raise exception 'invalid account role' using errcode = '22023';
  end if;

  if p_role = 'client' then
    select count(*) into admin_count from public.profiles where role = 'admin';
    if admin_count <= 1
       and exists (select 1 from public.profiles where id = p_user_id and role = 'admin')
    then
      raise exception 'the last administrator cannot be demoted' using errcode = '23514';
    end if;
  end if;

  update public.profiles
  set role = p_role,
      updated_at = now()
  where id = p_user_id
  returning * into updated_profile;

  if updated_profile.id is null then
    raise exception 'account not found' using errcode = 'P0002';
  end if;

  return updated_profile;
end;
$fn$;

revoke all on function public.set_user_role(uuid, text) from public;
grant execute on function public.set_user_role(uuid, text) to authenticated;
