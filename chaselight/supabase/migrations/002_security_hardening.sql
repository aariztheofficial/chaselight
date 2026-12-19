-- =====================================================================
-- ChaseLight 1.1: security hardening and account deletion
-- Run ONCE in Supabase: SQL Editor > New query > paste > Run.
-- Safe to run on a project that already ran schema.sql. Safe to run twice.
-- =====================================================================

-- 1. Lock down the two trigger functions.
--    - search_path = '' stops a malicious schema from hijacking names.
--    - Nobody needs to call them directly, so remove public execute rights.
alter function public.check_payment_total() set search_path = '';
alter function public.check_invoice_amount() set search_path = '';
revoke all on function public.check_payment_total() from public, anon, authenticated;
revoke all on function public.check_invoice_amount() from public, anon, authenticated;

-- 2. Account deletion.
--    This is the ONLY SECURITY DEFINER function in ChaseLight. It can delete
--    exactly one account: the one belonging to the logged-in caller.
--    The user id comes from the verified login token (auth.uid()), never from
--    anything the browser sends.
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

  -- Delete in a safe order (payments, then invoices, then clients), then the login itself.
  delete from public.payments where user_id = uid;
  delete from public.invoices where user_id = uid;
  delete from public.clients  where user_id = uid;
  delete from auth.users      where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
