-- =====================================================================
-- ChaseLight two-user isolation test
-- Run in Supabase: SQL Editor > New query > paste > Run.
--
-- What it does: creates two FAKE users (A and B) inside a transaction,
-- tries to break the security rules as each of them, and rolls everything
-- back at the end. Nothing is kept. Your real data is never touched.
--
-- Pass:  the last result shows  ALL ISOLATION TESTS PASSED
-- Fail:  a red error says  TEST FAILED: <which test>
-- =====================================================================
begin;

-- Fake users (created as the database owner, before switching roles).
insert into auth.users
  (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
   created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'rls-test-a@example.invalid', 'x', now(), now(), now(), '{}', '{}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'rls-test-b@example.invalid', 'x', now(), now(), now(), '{}', '{}');

-- ---------------------------------------------------------------------
-- USER A creates data
-- ---------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

insert into public.clients (name, email) values ('Client of A', 'a-client@example.com');

insert into public.invoices (client_id, invoice_number, amount, currency, invoice_date, due_date)
select id, 'A-1', 100, 'USD', '2026-01-01', '2026-01-31' from public.clients where name = 'Client of A';

insert into public.payments (invoice_id, amount, paid_on)
select id, 40, '2026-01-10' from public.invoices where invoice_number = 'A-1';

insert into public.follow_ups (invoice_id, channel, kind, status, recipient)
select id, 'manual', 'friendly', 'logged', 'a-client@example.com' from public.invoices where invoice_number = 'A-1';

insert into public.gmail_connections (email, refresh_token_enc) values ('a@example.com', 'v1.fake-ciphertext');

update public.clients set phone = '+919876543210' where name = 'Client of A';

do $$
declare n int;
begin
  select count(*) into n from public.invoice_overview;
  if n <> 1 then raise exception 'TEST FAILED: A should see exactly their own 1 invoice, saw %', n; end if;
  select count(*) into n from public.invoice_overview where client_phone = '+919876543210';
  if n <> 1 then raise exception 'TEST FAILED: overview does not show the client phone'; end if;
end $$;

-- ---------------------------------------------------------------------
-- USER A: business rules and input validation
-- ---------------------------------------------------------------------
do $$
declare ok boolean;
begin
  ok := false;
  begin  -- payment above what is still owed (60 left)
    insert into public.payments (invoice_id, amount, paid_on)
    select id, 61, '2026-01-11' from public.invoices where invoice_number = 'A-1';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: overpayment was allowed'; end if;

  ok := false;
  begin  -- negative payment
    insert into public.payments (invoice_id, amount, paid_on)
    select id, -5, '2026-01-11' from public.invoices where invoice_number = 'A-1';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: negative payment was allowed'; end if;

  ok := false;
  begin  -- lower the invoice below what is already paid (40)
    update public.invoices set amount = 30 where invoice_number = 'A-1';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: invoice amount below paid total was allowed'; end if;

  ok := false;
  begin  -- zero amount
    insert into public.invoices (client_id, invoice_number, amount, currency, invoice_date, due_date)
    select id, 'A-ZERO', 0, 'USD', '2026-01-01', '2026-01-31' from public.clients where name = 'Client of A';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: zero amount invoice was allowed'; end if;

  ok := false;
  begin  -- negative amount
    insert into public.invoices (client_id, invoice_number, amount, currency, invoice_date, due_date)
    select id, 'A-NEG', -10, 'USD', '2026-01-01', '2026-01-31' from public.clients where name = 'Client of A';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: negative amount invoice was allowed'; end if;

  ok := false;
  begin  -- due date before invoice date
    insert into public.invoices (client_id, invoice_number, amount, currency, invoice_date, due_date)
    select id, 'A-DATE', 10, 'USD', '2026-02-01', '2026-01-01' from public.clients where name = 'Client of A';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: due date before invoice date was allowed'; end if;

  ok := false;
  begin  -- invalid currency code
    insert into public.invoices (client_id, invoice_number, amount, currency, invoice_date, due_date)
    select id, 'A-CUR', 10, 'usd1', '2026-01-01', '2026-01-31' from public.clients where name = 'Client of A';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: invalid currency was allowed'; end if;

  ok := false;
  begin  -- dangerous link scheme
    insert into public.invoices (client_id, invoice_number, amount, currency, invoice_date, due_date, payment_link)
    select id, 'A-LINK', 10, 'USD', '2026-01-01', '2026-01-31', 'javascript:alert(1)' from public.clients where name = 'Client of A';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: javascript: payment link was allowed'; end if;

  ok := false;
  begin  -- phone without a country code
    update public.clients set phone = '9876543210' where name = 'Client of A';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: invalid phone number was allowed'; end if;

  ok := false;
  begin  -- description over 500 characters
    update public.invoices set description = repeat('x', 501) where invoice_number = 'A-1';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: over-long description was allowed'; end if;

  ok := false;
  begin  -- invalid follow-up channel
    insert into public.follow_ups (invoice_id, channel, kind, status)
    select id, 'carrier-pigeon', 'friendly', 'logged' from public.invoices where invoice_number = 'A-1';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: invalid follow-up channel was allowed'; end if;

  ok := false;
  begin  -- duplicate invoice number
    insert into public.invoices (client_id, invoice_number, amount, currency, invoice_date, due_date)
    select id, 'A-1', 10, 'USD', '2026-01-01', '2026-01-31' from public.clients where name = 'Client of A';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: duplicate invoice number was allowed'; end if;
end $$;

-- ---------------------------------------------------------------------
-- USER B tries to attack A's data
-- ---------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);

do $$
declare n int; ok boolean; a_client uuid; a_invoice uuid;
begin
  -- B cannot read anything of A's
  select count(*) into n from public.clients;          if n <> 0 then raise exception 'TEST FAILED: B can read A clients (%)', n; end if;
  select count(*) into n from public.invoices;         if n <> 0 then raise exception 'TEST FAILED: B can read A invoices (%)', n; end if;
  select count(*) into n from public.payments;         if n <> 0 then raise exception 'TEST FAILED: B can read A payments (%)', n; end if;
  select count(*) into n from public.invoice_overview; if n <> 0 then raise exception 'TEST FAILED: B can read A overview (%)', n; end if;
  select count(*) into n from public.follow_ups;       if n <> 0 then raise exception 'TEST FAILED: B can read A follow-ups (%)', n; end if;
  select count(*) into n from public.gmail_connections; if n <> 0 then raise exception 'TEST FAILED: B can read A Gmail connection (%)', n; end if;

  -- B cannot change or delete A's rows (0 rows affected, no error)
  update public.invoices set amount = 1;            get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: B updated % of A invoices', n; end if;
  update public.clients set name = 'hacked';        get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: B updated % of A clients', n; end if;
  update public.payments set amount = 1;            get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: B updated % of A payments', n; end if;
  delete from public.payments;                      get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: B deleted % of A payments', n; end if;
  delete from public.invoices;                      get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: B deleted % of A invoices', n; end if;
  delete from public.clients;                       get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: B deleted % of A clients', n; end if;
  delete from public.follow_ups;                    get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: B deleted % of A follow-ups', n; end if;
  update public.gmail_connections set email = 'x@evil.test'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: B changed A Gmail connection'; end if;
  delete from public.gmail_connections;             get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: B deleted A Gmail connection', n; end if;

  -- Look up A's ids as the database owner would know them, via a privileged helper block below.
  null;
end $$;

-- Attempts that need A's real ids: fetch them as the owner, then try as B.
reset role;
create temp table ids as
  select (select id from public.clients  where name = 'Client of A')       as client_id,
         (select id from public.invoices where invoice_number = 'A-1')     as invoice_id;
grant select on ids to authenticated;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);

do $$
declare ok boolean; cid uuid; iid uuid;
begin
  select client_id, invoice_id into cid, iid from ids;

  ok := false;
  begin  -- B makes an invoice for A's client
    insert into public.invoices (client_id, invoice_number, amount, currency, invoice_date, due_date)
    values (cid, 'B-STEAL', 10, 'USD', '2026-01-01', '2026-01-31');
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: B could attach an invoice to A client'; end if;

  ok := false;
  begin  -- B claims a row for A (spoofed user_id)
    insert into public.clients (user_id, name) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Planted by B');
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: B could insert a client owned by A'; end if;

  ok := false;
  begin  -- B records a payment on A's invoice
    insert into public.payments (invoice_id, amount, paid_on) values (iid, 1, '2026-01-12');
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: B could add a payment to A invoice'; end if;

  ok := false;
  begin  -- B logs a follow-up on A's invoice
    insert into public.follow_ups (invoice_id, channel, kind, status) values (iid, 'manual', 'friendly', 'logged');
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: B could add a follow-up to A invoice'; end if;

  ok := false;
  begin  -- B plants a Gmail connection owned by A
    insert into public.gmail_connections (user_id, email, refresh_token_enc)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'x@evil.test', 'v1.x');
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: B could create a Gmail connection for A'; end if;

  ok := false;
  begin  -- B inserts a payment claiming A as the owner
    insert into public.payments (user_id, invoice_id, amount, paid_on)
    values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', iid, 1, '2026-01-12');
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: B could forge a payment owned by A'; end if;

  ok := false;
  begin  -- B tries to hand one of their own rows to A
    insert into public.clients (name) values ('B own client');
    update public.clients set user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' where name = 'B own client';
  exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: B could transfer ownership of a row to A'; end if;
end $$;

-- ---------------------------------------------------------------------
-- Logged-out visitors (anon) get nothing
-- ---------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$
declare ok boolean;
begin
  ok := false;
  begin perform count(*) from public.invoices;         exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: anon can read invoices'; end if;
  ok := false;
  begin perform count(*) from public.clients;          exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: anon can read clients'; end if;
  ok := false;
  begin perform count(*) from public.payments;         exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: anon can read payments'; end if;
  ok := false;
  begin perform count(*) from public.invoice_overview; exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: anon can read the overview'; end if;
  ok := false;
  begin perform count(*) from public.follow_ups;       exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: anon can read follow-ups'; end if;
  ok := false;
  begin perform count(*) from public.gmail_connections; exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: anon can read Gmail connections'; end if;
  ok := false;
  begin perform public.delete_my_account();            exception when others then ok := true; end;
  if not ok then raise exception 'TEST FAILED: anon can call delete_my_account'; end if;
end $$;

-- ---------------------------------------------------------------------
-- Account deletion: B deletes their account, A is untouched
-- ---------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
insert into public.clients (name) values ('B client before deletion');
select public.delete_my_account();

reset role;
do $$
declare n int;
begin
  select count(*) into n from auth.users where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  if n <> 0 then raise exception 'TEST FAILED: B login still exists after deletion'; end if;
  select count(*) into n from public.clients where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  if n <> 0 then raise exception 'TEST FAILED: B data still exists after deletion'; end if;
  select count(*) into n from public.invoices where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  if n <> 1 then raise exception 'TEST FAILED: A invoice was affected by B deletion (count %)', n; end if;
  select count(*) into n from public.payments where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  if n <> 1 then raise exception 'TEST FAILED: A payment was affected by B deletion (count %)', n; end if;
  select count(*) into n from public.follow_ups where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  if n <> 1 then raise exception 'TEST FAILED: A follow-up was affected by B deletion (count %)', n; end if;
  select count(*) into n from public.gmail_connections where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  if n <> 1 then raise exception 'TEST FAILED: A Gmail connection was affected by B deletion (count %)', n; end if;
  select count(*) into n from auth.users where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  if n <> 1 then raise exception 'TEST FAILED: A login was affected by B deletion'; end if;
end $$;

-- Undo everything. No test data is kept.
rollback;

select 'ALL ISOLATION TESTS PASSED' as result;
