-- Nonails — row level security
--
-- Model:
--   anon    : may read the bookable service catalogue, nothing else
--   client  : may read/write only rows tied to their own client record
--   staff   : full operational access
--   admin   : staff, plus team, settings and destructive operations
--
-- Every policy leans on public.is_staff() / public.is_admin(), which are
-- security definer so they do not recurse through the profiles policy.

-- helper: the caller's client row, if they have one
create or replace function public.my_client_id()
returns uuid language sql stable security definer set search_path = public as $fn$
  select id from public.clients where profile_id = auth.uid();
$fn$;

alter table public.profiles                  enable row level security;
alter table public.clients                   enable row level security;
alter table public.client_notes              enable row level security;
alter table public.services                  enable row level security;
alter table public.team_members              enable row level security;
alter table public.appointments              enable row level security;
alter table public.appointment_status_events enable row level security;
alter table public.conversations             enable row level security;
alter table public.messages                  enable row level security;
alter table public.inventory_items           enable row level security;
alter table public.inventory_movements       enable row level security;
alter table public.transactions              enable row level security;
alter table public.transaction_items         enable row level security;
alter table public.salon_settings            enable row level security;
alter table public.activity_log              enable row level security;

-- ------------------------------------------------------------------ profiles
drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles
  for select using (id = auth.uid() or public.is_staff());

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Role escalation must never be self-service.
drop policy if exists profiles_admin_insert on public.profiles;
create policy profiles_admin_insert on public.profiles
  for insert with check (public.is_admin());

-- ------------------------------------------------------------------- clients
drop policy if exists clients_staff_all on public.clients;
create policy clients_staff_all on public.clients
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists clients_self_read on public.clients;
create policy clients_self_read on public.clients
  for select using (profile_id = auth.uid());

drop policy if exists clients_self_update on public.clients;
create policy clients_self_update on public.clients
  for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Notes are internal: staff only, never visible to the client they describe.
drop policy if exists client_notes_staff_all on public.client_notes;
create policy client_notes_staff_all on public.client_notes
  for all using (public.is_staff()) with check (public.is_staff());

-- ------------------------------------------------------------------ catalogue
-- The public site needs to list bookable services without a session.
drop policy if exists services_public_read on public.services;
create policy services_public_read on public.services
  for select using (active and online_bookable or public.is_staff());

drop policy if exists services_staff_write on public.services;
create policy services_staff_write on public.services
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists team_read on public.team_members;
create policy team_read on public.team_members
  for select using (public.is_staff());

drop policy if exists team_admin_write on public.team_members;
create policy team_admin_write on public.team_members
  for all using (public.is_admin()) with check (public.is_admin());

-- -------------------------------------------------------------- appointments
drop policy if exists appointments_staff_all on public.appointments;
create policy appointments_staff_all on public.appointments
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists appointments_own_read on public.appointments;
create policy appointments_own_read on public.appointments
  for select using (client_id = public.my_client_id());

drop policy if exists appointments_own_insert on public.appointments;
create policy appointments_own_insert on public.appointments
  for insert with check (client_id = public.my_client_id());

-- A client may cancel their own booking but not reprice or reassign it; the
-- column-level guard lives in the app, this keeps the row scoped to them.
drop policy if exists appointments_own_update on public.appointments;
create policy appointments_own_update on public.appointments
  for update using (client_id = public.my_client_id())
  with check (client_id = public.my_client_id());

drop policy if exists appointment_events_staff on public.appointment_status_events;
create policy appointment_events_staff on public.appointment_status_events
  for all using (public.is_staff()) with check (public.is_staff());

-- ----------------------------------------------------------------- messaging
drop policy if exists conversations_staff_all on public.conversations;
create policy conversations_staff_all on public.conversations
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists conversations_own on public.conversations;
create policy conversations_own on public.conversations
  for select using (client_id = public.my_client_id());

drop policy if exists messages_staff_all on public.messages;
create policy messages_staff_all on public.messages
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists messages_own_read on public.messages;
create policy messages_own_read on public.messages
  for select using (exists (
    select 1 from public.conversations c
     where c.id = messages.conversation_id and c.client_id = public.my_client_id()));

drop policy if exists messages_own_send on public.messages;
create policy messages_own_send on public.messages
  for insert with check (
    sender_id = auth.uid() and exists (
      select 1 from public.conversations c
       where c.id = messages.conversation_id and c.client_id = public.my_client_id()));

-- ------------------------------------------------------- back office only
drop policy if exists inventory_staff on public.inventory_items;
create policy inventory_staff on public.inventory_items
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists inventory_moves_staff on public.inventory_movements;
create policy inventory_moves_staff on public.inventory_movements
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists transactions_staff on public.transactions;
create policy transactions_staff on public.transactions
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists transactions_own_read on public.transactions;
create policy transactions_own_read on public.transactions
  for select using (client_id = public.my_client_id());

drop policy if exists transaction_items_staff on public.transaction_items;
create policy transaction_items_staff on public.transaction_items
  for all using (public.is_staff()) with check (public.is_staff());

drop policy if exists activity_staff on public.activity_log;
create policy activity_staff on public.activity_log
  for all using (public.is_staff()) with check (public.is_staff());

-- Settings are readable by staff, writable by admins only.
drop policy if exists settings_read on public.salon_settings;
create policy settings_read on public.salon_settings
  for select using (public.is_staff());

drop policy if exists settings_admin_write on public.salon_settings;
create policy settings_admin_write on public.salon_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- The legacy tables hold nothing but are still reachable over the API; lock
-- them down rather than leaving them open.
do $rls$
declare t text;
begin
  foreach t in array array['appointments_legacy','client_notes_legacy','customer_messages_legacy',
                           'internal_messages_legacy','internal_threads_legacy','message_replies_legacy']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I enable row level security', t);
    end if;
  end loop;
end
$rls$;
