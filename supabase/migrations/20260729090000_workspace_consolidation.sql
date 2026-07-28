-- Nonails — consolidated workspace schema
--
-- Builds the model the admin panel expects (see src/admin/data/mock.ts).
--
-- Non-destructive: nothing is dropped. The two tables whose old shape clashes
-- with the new one are renamed aside to *_legacy, guarded by a column probe so
-- re-running never touches the new tables. The superseded messaging tables are
-- likewise renamed, not deleted. Drop the *_legacy tables by hand once you are
-- satisfied the new model is correct.

create extension if not exists pgcrypto;

-- ------------------------------------------------------- move old shapes aside
do $mig$
begin
  -- old appointments had a bare `service text` column; the new one has service_id
  if exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='appointments' and column_name='service')
  then
    alter table public.appointments rename to appointments_legacy;
  end if;

  -- old client_notes used created_by; the new one uses author_id
  if exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='client_notes' and column_name='created_by')
  then
    alter table public.client_notes rename to client_notes_legacy;
  end if;

  if to_regclass('public.customer_messages') is not null then
    alter table public.customer_messages rename to customer_messages_legacy;
  end if;
  if to_regclass('public.message_replies') is not null then
    alter table public.message_replies rename to message_replies_legacy;
  end if;
  if to_regclass('public.internal_messages') is not null then
    alter table public.internal_messages rename to internal_messages_legacy;
  end if;
  if to_regclass('public.internal_threads') is not null then
    alter table public.internal_threads rename to internal_threads_legacy;
  end if;
end
$mig$;

-- ------------------------------------------------------------------- identity
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  avatar_url text,
  role text not null default 'client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles add column if not exists phone text;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('client','staff','admin'));

-- Role lookups run inside RLS policies, so they must not themselves be filtered
-- by RLS or the policy recurses. security definer + pinned search_path.
create or replace function public.current_role_name()
returns text language sql stable security definer set search_path = public as $fn$
  select coalesce((select role from public.profiles where id = auth.uid()), 'anon');
$fn$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $fn$
  select public.current_role_name() in ('staff','admin');
$fn$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $fn$
  select public.current_role_name() = 'admin';
$fn$;

-- New signups get a profile row automatically.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email,
    case when coalesce(new.raw_user_meta_data ->> 'role','client') in ('client','staff','admin')
         then new.raw_user_meta_data ->> 'role' else 'client' end
  )
  on conflict (id) do nothing;
  return new;
end;
$fn$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------------ catalogue
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Manucure',
  description text not null default '',
  duration_minutes integer not null default 60 check (duration_minutes between 5 and 600),
  price_cents integer not null default 0 check (price_cents >= 0),
  deposit_cents integer not null default 0 check (deposit_cents >= 0),
  color text not null default 'mauve' check (color in ('mauve','sage','sand','rose')),
  active boolean not null default true,
  online_bookable boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  name text not null,
  role text not null default 'Prothésiste',
  email text,
  phone text,
  color text not null default 'mauve' check (color in ('mauve','sage','sand')),
  status text not null default 'active' check (status in ('active','away','invited')),
  specialties text[] not null default '{}',
  permissions text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------ CRM
-- A client exists whether or not they ever create a login; profile_id links the
-- two when they do.
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  name text not null,
  email text,
  phone text,
  birthday date,
  tags text[] not null default '{}',
  notes text not null default '',
  consent_marketing boolean not null default false,
  no_shows integer not null default 0 check (no_shows >= 0),
  joined_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists clients_profile_idx on public.clients(profile_id);

create table if not exists public.client_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists client_notes_client_idx on public.client_notes(client_id, created_at desc);

-- ------------------------------------------------------------------- planning
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  service_id uuid references public.services(id) on delete set null,
  staff_id uuid references public.team_members(id) on delete set null,
  starts_at timestamptz not null,
  duration_minutes integer not null default 60 check (duration_minutes between 5 and 600),
  price_cents integer not null default 0 check (price_cents >= 0),
  deposit_cents integer not null default 0 check (deposit_cents >= 0),
  status text not null default 'pending'
    check (status in ('pending','confirmed','completed','cancelled','no-show')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('paid','deposit','unpaid','refunded')),
  source text not null default 'online'
    check (source in ('online','phone','walk-in','internal')),
  contact_name text,
  contact_phone text,
  contact_email text,
  notes text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists appointments_starts_idx on public.appointments(starts_at);
create index if not exists appointments_client_idx on public.appointments(client_id, starts_at desc);
create index if not exists appointments_staff_idx on public.appointments(staff_id, starts_at);

create table if not exists public.appointment_status_events (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------ messaging
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete cascade,
  channel text not null default 'internal' check (channel in ('email','sms','internal')),
  subject text not null default '',
  starred boolean not null default false,
  archived boolean not null default false,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists conversations_client_idx on public.conversations(client_id, last_message_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  direction text not null default 'incoming' check (direction in ('incoming','outgoing')),
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_idx on public.messages(conversation_id, created_at);

create or replace function public.touch_conversation()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  update public.conversations
     set last_message_at = new.created_at
   where id = new.conversation_id;
  return new;
end;
$fn$;
drop trigger if exists on_message_created on public.messages;
create trigger on_message_created
  after insert on public.messages
  for each row execute function public.touch_conversation();

-- ---------------------------------------------------------------------- stock
create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text not null default '',
  category text not null default 'Divers',
  sku text unique,
  stock integer not null default 0,
  minimum integer not null default 0 check (minimum >= 0),
  unit text not null default 'pièce',
  purchase_price_cents integer not null default 0 check (purchase_price_cents >= 0),
  retail_price_cents integer,
  supplier text not null default '',
  last_ordered date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.inventory_items(id) on delete cascade,
  delta integer not null,
  reason text not null default 'adjustment',
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Stock is derived from movements so the history is never lost.
create or replace function public.apply_inventory_movement()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  update public.inventory_items
     set stock = stock + new.delta, updated_at = now()
   where id = new.item_id;
  return new;
end;
$fn$;
drop trigger if exists on_inventory_movement on public.inventory_movements;
create trigger on_inventory_movement
  after insert on public.inventory_movements
  for each row execute function public.apply_inventory_movement();

-- ---------------------------------------------------------------------- money
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  staff_id uuid references public.team_members(id) on delete set null,
  amount_cents integer not null default 0 check (amount_cents >= 0),
  tip_cents integer not null default 0 check (tip_cents >= 0),
  method text not null default 'Carte'
    check (method in ('Carte','Espèces','Virement','Lien de paiement')),
  status text not null default 'paid' check (status in ('paid','pending','refunded')),
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists transactions_occurred_idx on public.transactions(occurred_at desc);

create table if not exists public.transaction_items (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  label text not null,
  amount_cents integer not null default 0
);

-- ------------------------------------------------------------------- settings
create table if not exists public.salon_settings (
  id boolean primary key default true check (id),
  salon_name text not null default 'Nonails',
  tagline text not null default 'Nail Beauty',
  email text,
  phone text,
  address text,
  opening_hours jsonb not null default '{}',
  booking_lead_hours integer not null default 12,
  cancellation_hours integer not null default 24,
  deposit_required boolean not null default false,
  notify_email boolean not null default true,
  notify_sms boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.salon_settings (id) values (true) on conflict (id) do nothing;

create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('booking','message','payment','stock','client')),
  title text not null,
  detail text not null default '',
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists activity_log_created_idx on public.activity_log(created_at desc);

-- -------------------------------------------------------------------- derived
-- Visit counts and spend are computed, never stored, so they cannot drift.
create or replace view public.client_stats as
select
  c.id as client_id,
  count(a.id) filter (where a.status = 'completed') as visits,
  coalesce(sum(a.price_cents) filter (where a.status = 'completed'), 0) as total_spent_cents,
  max(a.starts_at) filter (where a.status = 'completed') as last_visit,
  min(a.starts_at) filter (where a.starts_at > now()
        and a.status in ('pending','confirmed')) as next_appointment
from public.clients c
left join public.appointments a on a.client_id = c.id
group by c.id;
