-- =====================================================================
-- ChaseLight 2.0: client phone numbers (WhatsApp), invoice descriptions,
-- follow-up history, and Gmail connections.
-- Run ONCE in Supabase: SQL Editor > New query > paste > Run.
-- Safe to run twice. Run 002_security_hardening.sql first if you have not.
-- =====================================================================

-- 1. New columns -------------------------------------------------------
alter table public.clients  add column if not exists phone text;
alter table public.invoices add column if not exists description text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'clients_phone_format') then
    alter table public.clients
      add constraint clients_phone_format check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'invoices_description_len') then
    alter table public.invoices
      add constraint invoices_description_len check (description is null or char_length(description) <= 500);
  end if;
end $$;

-- 2. The overview view gains two columns at the end ---------------------
create or replace view public.invoice_overview
with (security_invoker = true) as
select
  i.id,
  i.user_id,
  i.client_id,
  c.name  as client_name,
  c.email as client_email,
  i.invoice_number,
  i.amount,
  i.currency,
  i.invoice_date,
  i.due_date,
  i.payment_link,
  i.notes,
  i.created_at,
  coalesce(p.paid_amount, 0)::numeric(14,2) as paid_amount,
  c.phone as client_phone,
  i.description
from public.invoices i
join public.clients c on c.id = i.client_id
left join lateral (
  select sum(amount) as paid_amount
  from public.payments
  where invoice_id = i.id
) p on true;

revoke all on public.invoice_overview from anon, public;
grant select on public.invoice_overview to authenticated;

-- 3. Follow-up history ---------------------------------------------------
create table if not exists public.follow_ups (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users (id) on delete cascade,
  invoice_id          uuid not null,
  channel             text not null check (channel in ('gmail', 'whatsapp', 'email_app', 'manual')),
  kind                text not null check (kind in ('invoice', 'friendly', 'firm', 'final')),
  status              text not null check (status in ('sent', 'failed', 'logged')),
  recipient           text check (recipient is null or char_length(recipient) <= 254),
  subject             text check (subject is null or char_length(subject) <= 200),
  provider_message_id text check (provider_message_id is null or char_length(provider_message_id) <= 200),
  error               text check (error is null or char_length(error) <= 200),
  created_at          timestamptz not null default now(),
  constraint follow_ups_invoice_same_user
    foreign key (invoice_id, user_id) references public.invoices (id, user_id) on delete cascade
);

create index if not exists follow_ups_user_created_idx on public.follow_ups (user_id, created_at desc);
create index if not exists follow_ups_invoice_idx on public.follow_ups (invoice_id);

alter table public.follow_ups enable row level security;
drop policy if exists follow_ups_select on public.follow_ups;
drop policy if exists follow_ups_insert on public.follow_ups;
drop policy if exists follow_ups_delete on public.follow_ups;
create policy follow_ups_select on public.follow_ups
  for select to authenticated using (user_id = (select auth.uid()));
create policy follow_ups_insert on public.follow_ups
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy follow_ups_delete on public.follow_ups
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.follow_ups from anon, public;
grant select, insert, delete on public.follow_ups to authenticated;

-- 4. Gmail connections ----------------------------------------------------
-- The refresh token is stored ENCRYPTED. The key lives only in Netlify's server settings,
-- so the database (and anyone who reads it) cannot use the token.
create table if not exists public.gmail_connections (
  user_id           uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  email             text not null check (char_length(email) <= 254),
  refresh_token_enc text not null check (char_length(refresh_token_enc) <= 4000),
  connected_at      timestamptz not null default now()
);

alter table public.gmail_connections enable row level security;
drop policy if exists gmail_connections_select on public.gmail_connections;
drop policy if exists gmail_connections_insert on public.gmail_connections;
drop policy if exists gmail_connections_update on public.gmail_connections;
drop policy if exists gmail_connections_delete on public.gmail_connections;
create policy gmail_connections_select on public.gmail_connections
  for select to authenticated using (user_id = (select auth.uid()));
create policy gmail_connections_insert on public.gmail_connections
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy gmail_connections_update on public.gmail_connections
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy gmail_connections_delete on public.gmail_connections
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.gmail_connections from anon, public;
grant select, insert, update, delete on public.gmail_connections to authenticated;

-- 5. Account deletion now also clears the new tables ----------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;

  delete from public.follow_ups       where user_id = uid;
  delete from public.gmail_connections where user_id = uid;
  delete from public.payments         where user_id = uid;
  delete from public.invoices         where user_id = uid;
  delete from public.clients          where user_id = uid;
  delete from auth.users              where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
