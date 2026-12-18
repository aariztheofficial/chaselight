-- =====================================================================
-- ChaseLight V1 database schema
-- Run this ONCE in Supabase: SQL Editor > New query > paste > Run.
-- Safe to re-run only on an empty project (it creates new objects).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- TABLES
-- ---------------------------------------------------------------------

create table public.clients (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 120),
  email       text check (
                email is null
                or (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
              ),
  created_at  timestamptz not null default now(),
  constraint clients_id_user_unique unique (id, user_id)
);

create unique index clients_user_name_unique on public.clients (user_id, lower(name));

create table public.invoices (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id       uuid not null,
  invoice_number  text not null check (char_length(btrim(invoice_number)) between 1 and 60),
  amount          numeric(14,2) not null check (amount > 0 and amount < 1000000000000),
  currency        text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  invoice_date    date not null,
  due_date        date not null,
  payment_link    text check (
                    payment_link is null
                    or (char_length(payment_link) <= 2048 and payment_link ~* '^https?://[^\s]+$')
                  ),
  notes           text check (notes is null or char_length(notes) <= 1000),
  created_at      timestamptz not null default now(),
  constraint invoices_dates_ok check (due_date >= invoice_date),
  constraint invoices_id_user_unique unique (id, user_id),
  constraint invoices_number_unique unique (user_id, invoice_number),
  -- The client must belong to the same user as the invoice.
  constraint invoices_client_same_user
    foreign key (client_id, user_id) references public.clients (id, user_id) on delete restrict
);

create index invoices_user_due_idx on public.invoices (user_id, due_date);
create index invoices_client_idx on public.invoices (client_id);

create table public.payments (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  invoice_id  uuid not null,
  amount      numeric(14,2) not null check (amount > 0 and amount < 1000000000000),
  paid_on     date not null,
  note        text check (note is null or char_length(note) <= 300),
  created_at  timestamptz not null default now(),
  -- The invoice must belong to the same user as the payment.
  constraint payments_invoice_same_user
    foreign key (invoice_id, user_id) references public.invoices (id, user_id) on delete cascade
);

create index payments_invoice_idx on public.payments (invoice_id);

-- ---------------------------------------------------------------------
-- BUSINESS RULES (triggers)
-- ---------------------------------------------------------------------

-- A payment can never push the total paid above the invoice amount.
create or replace function public.check_payment_total()
returns trigger
language plpgsql
as $$
declare
  inv_amount numeric(14,2);
  paid_total numeric(14,2);
begin
  select amount into inv_amount
    from public.invoices where id = new.invoice_id for update;

  select coalesce(sum(amount), 0) into paid_total
    from public.payments
    where invoice_id = new.invoice_id and id is distinct from new.id;

  if paid_total + new.amount > inv_amount then
    raise exception 'Payments cannot add up to more than the invoice amount'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger payments_total_guard
  before insert or update of amount, invoice_id on public.payments
  for each row execute function public.check_payment_total();

-- The invoice amount cannot be edited below what is already paid.
create or replace function public.check_invoice_amount()
returns trigger
language plpgsql
as $$
declare
  paid_total numeric(14,2);
begin
  select coalesce(sum(amount), 0) into paid_total
    from public.payments where invoice_id = new.id;

  if new.amount < paid_total then
    raise exception 'Invoice amount cannot be lower than the payments already recorded'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger invoices_amount_guard
  before update of amount on public.invoices
  for each row when (new.amount is distinct from old.amount)
  execute function public.check_invoice_amount();

-- ---------------------------------------------------------------------
-- VIEW: invoices with client details and amount paid
-- security_invoker = true means the view obeys the caller's RLS rules.
-- ---------------------------------------------------------------------

create view public.invoice_overview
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
  coalesce(p.paid_amount, 0)::numeric(14,2) as paid_amount
from public.invoices i
join public.clients c on c.id = i.client_id
left join lateral (
  select sum(amount) as paid_amount
  from public.payments
  where invoice_id = i.id
) p on true;

-- ---------------------------------------------------------------------
-- ROW LEVEL SECURITY: each user can only touch their own rows
-- ---------------------------------------------------------------------

alter table public.clients  enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;

-- clients
create policy clients_select on public.clients
  for select to authenticated using (user_id = (select auth.uid()));
create policy clients_insert on public.clients
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy clients_update on public.clients
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy clients_delete on public.clients
  for delete to authenticated using (user_id = (select auth.uid()));

-- invoices
create policy invoices_select on public.invoices
  for select to authenticated using (user_id = (select auth.uid()));
create policy invoices_insert on public.invoices
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy invoices_update on public.invoices
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy invoices_delete on public.invoices
  for delete to authenticated using (user_id = (select auth.uid()));

-- payments
create policy payments_select on public.payments
  for select to authenticated using (user_id = (select auth.uid()));
create policy payments_insert on public.payments
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy payments_update on public.payments
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy payments_delete on public.payments
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- PRIVILEGES: logged-out visitors (anon) get nothing
-- ---------------------------------------------------------------------

revoke all on public.clients, public.invoices, public.payments, public.invoice_overview from anon;
revoke all on public.clients, public.invoices, public.payments, public.invoice_overview from public;

grant select, insert, update, delete on public.clients, public.invoices, public.payments to authenticated;
grant select on public.invoice_overview to authenticated;
