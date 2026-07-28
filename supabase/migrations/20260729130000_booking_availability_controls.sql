-- Admin-controlled closures and unavailable periods for online booking.

create table if not exists public.booking_availability_blocks (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint booking_availability_blocks_valid_range check (ends_at > starts_at)
);

create index if not exists booking_availability_blocks_range_idx
  on public.booking_availability_blocks(starts_at, ends_at);

alter table public.booking_availability_blocks enable row level security;

drop policy if exists booking_availability_blocks_admin_all
  on public.booking_availability_blocks;
create policy booking_availability_blocks_admin_all
  on public.booking_availability_blocks
  for all
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.admin_create_availability_block(
  p_date date,
  p_start time,
  p_end time,
  p_all_day boolean,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  local_start timestamp;
  local_end timestamp;
  created_block public.booking_availability_blocks;
begin
  if not public.is_admin() then
    raise exception 'admin access required' using errcode = '42501';
  end if;

  if p_date < current_date then
    raise exception 'la date doit être aujourd’hui ou dans le futur' using errcode = '22023';
  end if;

  if p_all_day then
    local_start := p_date::timestamp;
    local_end := (p_date + 1)::timestamp;
  else
    if p_start is null or p_end is null or p_end <= p_start then
      raise exception 'la plage horaire est invalide' using errcode = '22023';
    end if;
    local_start := p_date + p_start;
    local_end := p_date + p_end;
  end if;

  insert into public.booking_availability_blocks (
    starts_at,
    ends_at,
    reason,
    created_by
  )
  values (
    local_start at time zone 'Europe/Paris',
    local_end at time zone 'Europe/Paris',
    left(trim(coalesce(p_reason, '')), 160),
    auth.uid()
  )
  returning * into created_block;

  insert into public.activity_log (type, title, detail, actor_id)
  values (
    'booking',
    'Indisponibilité ajoutée',
    to_char(local_start, 'DD/MM/YYYY HH24:MI') || ' → ' || to_char(local_end, 'DD/MM/YYYY HH24:MI'),
    auth.uid()
  );

  return jsonb_build_object(
    'id', created_block.id,
    'starts_at', created_block.starts_at,
    'ends_at', created_block.ends_at,
    'reason', created_block.reason,
    'created_at', created_block.created_at
  );
end;
$fn$;

revoke all on function public.admin_create_availability_block(date, time, time, boolean, text)
  from public;
grant execute on function public.admin_create_availability_block(date, time, time, boolean, text)
  to authenticated;

create or replace function public.get_available_booking_slots(
  p_service_id uuid,
  p_date date
)
returns table(slot_start timestamptz, label text)
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  selected_service public.services;
  settings_row public.salon_settings;
  day_name text;
  day_config jsonb;
  open_time time;
  close_time time;
  local_open timestamp;
  local_close timestamp;
  candidate timestamptz;
  candidate_end timestamptz;
begin
  select * into selected_service
  from public.services
  where id = p_service_id and active and online_bookable;

  if selected_service.id is null then return; end if;

  select * into settings_row from public.salon_settings where id = true;
  if not coalesce(settings_row.online_booking_enabled, false) then return; end if;
  if p_date < current_date
     or p_date > current_date + settings_row.booking_window_days
  then return; end if;

  day_name := case extract(isodow from p_date)
    when 1 then 'Lundi'
    when 2 then 'Mardi'
    when 3 then 'Mercredi'
    when 4 then 'Jeudi'
    when 5 then 'Vendredi'
    when 6 then 'Samedi'
    else 'Dimanche'
  end;
  day_config := settings_row.opening_hours -> day_name;
  if not coalesce((day_config ->> 'enabled')::boolean, false) then return; end if;

  open_time := coalesce(nullif(day_config ->> 'start', '')::time, '09:00'::time);
  close_time := coalesce(nullif(day_config ->> 'end', '')::time, '18:00'::time);
  local_open := p_date + open_time;
  local_close := p_date + close_time;

  for candidate in
    select generated_local at time zone 'Europe/Paris'
    from generate_series(local_open, local_close, interval '30 minutes') generated_local
  loop
    if candidate < now() + make_interval(hours => settings_row.booking_lead_hours) then
      continue;
    end if;

    candidate_end := candidate
      + make_interval(mins => selected_service.duration_minutes + settings_row.buffer_minutes);

    if candidate_end > local_close at time zone 'Europe/Paris' then
      continue;
    end if;

    if exists (
      select 1
      from public.booking_availability_blocks availability
      where availability.starts_at < candidate_end
        and availability.ends_at > candidate
    ) then
      continue;
    end if;

    if exists (
      select 1
      from public.appointments appointment
      where appointment.status in ('pending', 'confirmed')
        and appointment.starts_at < candidate_end
        and appointment.starts_at
              + make_interval(mins => appointment.duration_minutes + settings_row.buffer_minutes)
          > candidate
    ) then
      continue;
    end if;

    slot_start := candidate;
    label := to_char(candidate at time zone 'Europe/Paris', 'HH24:MI');
    return next;
  end loop;
end;
$fn$;

revoke all on function public.get_available_booking_slots(uuid, date) from public;
grant execute on function public.get_available_booking_slots(uuid, date) to anon, authenticated;
