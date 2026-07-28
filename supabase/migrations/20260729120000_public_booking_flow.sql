-- Public catalogue, availability, reservations, and contact requests.

-- The published service menu becomes the initial live catalogue. These rows are
-- production content and remain fully editable from the admin panel.
insert into public.services (
  name, category, description, duration_minutes, price_cents,
  deposit_cents, color, active, online_bookable, sort_order
)
select *
from (values
  ('Pose gel complète', 'Gel', 'Rallongement, architecture et couleur au choix.', 120, 6500, 1500, 'mauve', true, true, 10),
  ('Remplissage', 'Gel', 'Entretien et rééquilibrage de la pose après 3 à 4 semaines.', 90, 4500, 1000, 'rose', true, true, 20),
  ('Gainage naturel', 'Gel', 'Renfort fin sur ongles naturels avec finition couleur ou nude.', 75, 4000, 1000, 'sage', true, true, 30),
  ('Dépose & soin', 'Soin', 'Retrait maîtrisé, remise en forme et soin hydratant.', 45, 2500, 0, 'sand', true, true, 40),
  ('Projet nail art', 'Création', 'Rendez-vous créatif avec niveau de détail confirmé avant la séance.', 120, 6500, 1500, 'mauve', true, true, 50)
) as seed(name, category, description, duration_minutes, price_cents, deposit_cents, color, active, online_bookable, sort_order)
where not exists (
  select 1 from public.services existing
  where lower(existing.name) = lower(seed.name)
);

-- Sensible bookable defaults; administrators can change every value later.
update public.salon_settings
set opening_hours = jsonb_build_object(
  'Lundi',   jsonb_build_object('enabled', true, 'start', '09:00', 'end', '18:00'),
  'Mardi',   jsonb_build_object('enabled', true, 'start', '09:00', 'end', '18:00'),
  'Mercredi',jsonb_build_object('enabled', true, 'start', '09:00', 'end', '18:00'),
  'Jeudi',   jsonb_build_object('enabled', true, 'start', '09:00', 'end', '18:00'),
  'Vendredi',jsonb_build_object('enabled', true, 'start', '09:00', 'end', '18:00'),
  'Samedi',  jsonb_build_object('enabled', true, 'start', '09:00', 'end', '18:00'),
  'Dimanche',jsonb_build_object('enabled', false, 'start', '09:00', 'end', '18:00')
)
where id = true and opening_hours = '{}'::jsonb;

create or replace function public.get_public_booking_context()
returns jsonb
language sql
stable
security definer
set search_path = public
as $fn$
  select jsonb_build_object(
    'settings', jsonb_build_object(
      'salon_name', s.salon_name,
      'email', s.email,
      'phone', s.phone,
      'address', s.address,
      'opening_hours', s.opening_hours,
      'booking_lead_hours', s.booking_lead_hours,
      'booking_window_days', s.booking_window_days,
      'online_booking_enabled', s.online_booking_enabled,
      'deposit_required', s.deposit_required
    ),
    'services', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', service.id,
        'name', service.name,
        'category', service.category,
        'description', service.description,
        'duration_minutes', service.duration_minutes,
        'price_cents', service.price_cents,
        'deposit_cents', service.deposit_cents,
        'color', service.color
      ) order by service.sort_order, service.created_at)
      from public.services service
      where service.active and service.online_bookable
    ), '[]'::jsonb)
  )
  from public.salon_settings s
  where s.id = true;
$fn$;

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

    if candidate + make_interval(mins => selected_service.duration_minutes + settings_row.buffer_minutes)
       > local_close at time zone 'Europe/Paris'
    then
      continue;
    end if;

    if exists (
      select 1
      from public.appointments appointment
      where appointment.status in ('pending', 'confirmed')
        and appointment.starts_at
          < candidate + make_interval(mins => selected_service.duration_minutes + settings_row.buffer_minutes)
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

create or replace function public.create_public_booking(
  p_service_id uuid,
  p_starts_at timestamptz,
  p_name text,
  p_email text,
  p_phone text,
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  selected_service public.services;
  selected_client public.clients;
  created_appointment public.appointments;
  normalized_email text := lower(trim(p_email));
  normalized_phone text := trim(p_phone);
  normalized_name text := trim(p_name);
begin
  if length(normalized_name) < 2
     or normalized_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
     or length(normalized_phone) < 6
  then
    raise exception 'coordonnées invalides' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_starts_at::text, 0));

  select * into selected_service
  from public.services
  where id = p_service_id and active and online_bookable;
  if selected_service.id is null then
    raise exception 'prestation indisponible' using errcode = 'P0002';
  end if;

  if not exists (
    select 1
    from public.get_available_booking_slots(p_service_id, (p_starts_at at time zone 'Europe/Paris')::date) slot
    where slot.slot_start = p_starts_at
  ) then
    raise exception 'ce créneau vient de devenir indisponible' using errcode = '23514';
  end if;

  if (
    select count(*)
    from public.appointments appointment
    where lower(appointment.contact_email) = normalized_email
      and appointment.starts_at > now()
      and appointment.status in ('pending', 'confirmed')
  ) >= 3 then
    raise exception 'trop de réservations actives pour cette adresse' using errcode = '54000';
  end if;

  if auth.uid() is not null then
    select * into selected_client from public.clients where profile_id = auth.uid();
  end if;
  if selected_client.id is null then
    select * into selected_client
    from public.clients
    where lower(email) = normalized_email
    order by created_at
    limit 1;
  end if;
  if selected_client.id is null then
    insert into public.clients (profile_id, name, email, phone, tags)
    values (
      case when auth.uid() is not null then auth.uid() else null end,
      normalized_name,
      normalized_email,
      normalized_phone,
      array['Réservation en ligne']
    )
    returning * into selected_client;
  else
    update public.clients
    set name = normalized_name,
        email = normalized_email,
        phone = normalized_phone,
        updated_at = now()
    where id = selected_client.id
    returning * into selected_client;
  end if;

  insert into public.appointments (
    client_id, service_id, starts_at, duration_minutes, price_cents,
    deposit_cents, status, payment_status, source, contact_name,
    contact_phone, contact_email, notes, created_by
  )
  values (
    selected_client.id, selected_service.id, p_starts_at,
    selected_service.duration_minutes, selected_service.price_cents,
    selected_service.deposit_cents, 'pending', 'unpaid', 'online',
    normalized_name, normalized_phone, normalized_email,
    left(coalesce(trim(p_notes), ''), 1000), auth.uid()
  )
  returning * into created_appointment;

  insert into public.activity_log (type, title, detail, actor_id)
  values (
    'booking',
    'Réservation en ligne',
    normalized_name || ' · ' || selected_service.name,
    auth.uid()
  );

  return jsonb_build_object(
    'id', created_appointment.id,
    'status', created_appointment.status,
    'starts_at', created_appointment.starts_at,
    'service_name', selected_service.name,
    'duration_minutes', selected_service.duration_minutes,
    'price_cents', selected_service.price_cents
  );
end;
$fn$;

create or replace function public.create_public_message(
  p_name text,
  p_email text,
  p_phone text,
  p_subject text,
  p_body text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  selected_client public.clients;
  created_conversation public.conversations;
  normalized_email text := lower(trim(p_email));
  normalized_name text := trim(p_name);
begin
  if length(normalized_name) < 2
     or normalized_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
     or length(trim(p_body)) < 10
  then
    raise exception 'message ou coordonnées invalides' using errcode = '22023';
  end if;

  select * into selected_client
  from public.clients
  where lower(email) = normalized_email
  order by created_at
  limit 1;

  if selected_client.id is null then
    insert into public.clients (name, email, phone, tags)
    values (normalized_name, normalized_email, nullif(trim(p_phone), ''), array['Contact site'])
    returning * into selected_client;
  end if;

  if (
    select count(*)
    from public.messages message
    join public.conversations conversation on conversation.id = message.conversation_id
    where conversation.client_id = selected_client.id
      and message.direction = 'incoming'
      and message.created_at > now() - interval '10 minutes'
  ) >= 3 then
    raise exception 'veuillez patienter avant d’envoyer un nouveau message' using errcode = '54000';
  end if;

  insert into public.conversations (client_id, channel, subject)
  values (selected_client.id, 'internal', left(coalesce(nullif(trim(p_subject), ''), 'Demande depuis le site'), 140))
  returning * into created_conversation;

  insert into public.messages (conversation_id, direction, body)
  values (created_conversation.id, 'incoming', left(trim(p_body), 3000));

  insert into public.activity_log (type, title, detail)
  values ('message', 'Nouveau message du site', normalized_name);

  return jsonb_build_object('conversation_id', created_conversation.id, 'ok', true);
end;
$fn$;

revoke all on function public.get_public_booking_context() from public;
revoke all on function public.get_available_booking_slots(uuid, date) from public;
revoke all on function public.create_public_booking(uuid, timestamptz, text, text, text, text) from public;
revoke all on function public.create_public_message(text, text, text, text, text) from public;

grant execute on function public.get_public_booking_context() to anon, authenticated;
grant execute on function public.get_available_booking_slots(uuid, date) to anon, authenticated;
grant execute on function public.create_public_booking(uuid, timestamptz, text, text, text, text) to anon, authenticated;
grant execute on function public.create_public_message(text, text, text, text, text) to anon, authenticated;
