-- Nonails — functional workspace hardening and client messaging

-- ---------------------------------------------------------------- settings
alter table public.salon_settings
  add column if not exists booking_window_days integer not null default 90,
  add column if not exists buffer_minutes integer not null default 15,
  add column if not exists online_booking_enabled boolean not null default true,
  add column if not exists waitlist_enabled boolean not null default false,
  add column if not exists confirmation_enabled boolean not null default true,
  add column if not exists reminder_enabled boolean not null default true,
  add column if not exists sms_reminder_template text not null default '';

drop index if exists public.team_members_profile_unique;
do $constraint$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.team_members'::regclass
      and conname = 'team_members_profile_id_key'
  ) then
    alter table public.team_members
      add constraint team_members_profile_id_key unique (profile_id);
  end if;
end
$constraint$;

-- ---------------------------------------------------------- identity safety
-- Browser sign-up metadata is untrusted. Public sign-ups are always clients;
-- staff/admin roles are assigned by an existing administrator.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  created_name text;
begin
  created_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));

  insert into public.profiles (id, full_name, email, role)
  values (new.id, created_name, new.email, 'client')
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), profiles.full_name);

  insert into public.clients (profile_id, name, email, joined_at)
  values (new.id, created_name, new.email, current_date)
  on conflict (profile_id) do update
    set email = excluded.email,
        name = coalesce(nullif(public.clients.name, ''), excluded.name);

  return new;
end;
$fn$;

-- A row policy cannot stop a user from changing a protected column on their
-- own row, so enforce the role boundary at the trigger level.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
begin
  if new.role is distinct from old.role
     and not public.is_admin()
     and coalesce(auth.role(), '') <> 'service_role'
  then
    raise exception 'only an administrator may change account roles' using errcode = '42501';
  end if;
  return new;
end;
$fn$;

drop trigger if exists protect_profile_role_change on public.profiles;
create trigger protect_profile_role_change
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- Existing client profiles created before this migration receive their CRM row.
insert into public.clients (profile_id, name, email, joined_at)
select p.id, coalesce(nullif(p.full_name, ''), split_part(p.email, '@', 1)), p.email, p.created_at::date
from public.profiles p
where p.role = 'client'
on conflict (profile_id) do nothing;

-- Clients may cancel their own appointment, but cannot silently reprice or
-- reassign it through the REST API.
create or replace function public.protect_client_appointment_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
begin
  if public.is_staff() or coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;

  if new.status <> 'cancelled'
     or new.client_id is distinct from old.client_id
     or new.service_id is distinct from old.service_id
     or new.staff_id is distinct from old.staff_id
     or new.starts_at is distinct from old.starts_at
     or new.duration_minutes is distinct from old.duration_minutes
     or new.price_cents is distinct from old.price_cents
     or new.deposit_cents is distinct from old.deposit_cents
     or new.payment_status is distinct from old.payment_status
     or new.source is distinct from old.source
     or new.contact_name is distinct from old.contact_name
     or new.contact_phone is distinct from old.contact_phone
     or new.contact_email is distinct from old.contact_email
     or new.notes is distinct from old.notes
  then
    raise exception 'clients may only cancel their own appointment' using errcode = '42501';
  end if;
  return new;
end;
$fn$;

drop trigger if exists protect_client_appointment_update on public.appointments;
create trigger protect_client_appointment_update
  before update on public.appointments
  for each row execute function public.protect_client_appointment_update();

-- ---------------------------------------------------------- client workspace
create or replace function public.get_client_space()
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $fn$
declare
  client_row public.clients;
  result jsonb;
begin
  if auth.uid() is null or public.current_role_name() <> 'client' then
    raise exception 'client access required' using errcode = '42501';
  end if;

  select * into client_row
  from public.clients
  where profile_id = auth.uid();

  if client_row.id is null then
    raise exception 'client profile is not linked' using errcode = 'P0002';
  end if;

  select jsonb_build_object(
    'profile', (
      select jsonb_build_object(
        'id', p.id,
        'full_name', p.full_name,
        'email', p.email,
        'phone', p.phone,
        'created_at', p.created_at
      )
      from public.profiles p
      where p.id = auth.uid()
    ),
    'client', to_jsonb(client_row),
    'appointments', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', a.id,
          'service_name', coalesce(s.name, 'Prestation'),
          'starts_at', a.starts_at,
          'duration_minutes', a.duration_minutes,
          'status', a.status,
          'notes', a.notes,
          'price_cents', a.price_cents
        )
        order by a.starts_at
      )
      from public.appointments a
      left join public.services s on s.id = a.service_id
      where a.client_id = client_row.id
    ), '[]'::jsonb),
    'messages', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'conversation_id', c.id,
          'subject', c.subject,
          'body', m.body,
          'direction', m.direction,
          'created_at', m.created_at
        )
        order by m.created_at
      )
      from public.conversations c
      join public.messages m on m.conversation_id = c.id
      where c.client_id = client_row.id and not c.archived
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$fn$;

create or replace function public.send_client_message(
  p_conversation_id uuid,
  p_subject text,
  p_body text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  client_id_value uuid;
  conversation_id_value uuid;
  message_id_value uuid;
begin
  if auth.uid() is null or public.current_role_name() <> 'client' then
    raise exception 'client access required' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(p_body, ''))) = 0 then
    raise exception 'message body is required';
  end if;

  client_id_value := public.my_client_id();
  if client_id_value is null then
    raise exception 'client profile is not linked' using errcode = 'P0002';
  end if;

  if p_conversation_id is null then
    insert into public.conversations (client_id, channel, subject)
    values (client_id_value, 'internal', coalesce(nullif(trim(p_subject), ''), 'Message à l’atelier'))
    returning id into conversation_id_value;
  else
    select id into conversation_id_value
    from public.conversations
    where id = p_conversation_id and client_id = client_id_value and not archived;
    if conversation_id_value is null then
      raise exception 'conversation access denied' using errcode = '42501';
    end if;
  end if;

  insert into public.messages (conversation_id, sender_id, direction, body)
  values (conversation_id_value, auth.uid(), 'incoming', trim(p_body))
  returning id into message_id_value;

  return jsonb_build_object(
    'conversation_id', conversation_id_value,
    'message_id', message_id_value
  );
end;
$fn$;

grant execute on function public.get_client_space() to authenticated;
grant execute on function public.send_client_message(uuid, text, text) to authenticated;
