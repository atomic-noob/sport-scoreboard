-- Sylve: keep the tournament PIN private, and stop owners changing their own verification badge.
-- Run in the Supabase SQL editor in TWO steps, with the app deploy in between.
--
-- STEP A (run first, safe: only adds things and copies PINs)
-- ---------------------------------------------------------
alter table public.tournaments add column if not exists has_pin boolean not null default false;

create table if not exists public.tournament_pins (
  tournament_id uuid primary key references public.tournaments(id) on delete cascade,
  pin text not null
);

alter table public.tournament_pins enable row level security;

drop policy if exists "owner reads pin" on public.tournament_pins;
drop policy if exists "owner adds pin" on public.tournament_pins;
drop policy if exists "owner changes pin" on public.tournament_pins;
drop policy if exists "owner removes pin" on public.tournament_pins;

create policy "owner reads pin" on public.tournament_pins for select to authenticated
  using (exists (select 1 from public.tournaments t where t.id = tournament_id and t.created_by = auth.uid()));
create policy "owner adds pin" on public.tournament_pins for insert to authenticated
  with check (exists (select 1 from public.tournaments t where t.id = tournament_id and t.created_by = auth.uid()));
create policy "owner changes pin" on public.tournament_pins for update to authenticated
  using (exists (select 1 from public.tournaments t where t.id = tournament_id and t.created_by = auth.uid()))
  with check (exists (select 1 from public.tournaments t where t.id = tournament_id and t.created_by = auth.uid()));
create policy "owner removes pin" on public.tournament_pins for delete to authenticated
  using (exists (select 1 from public.tournaments t where t.id = tournament_id and t.created_by = auth.uid()));

revoke all on public.tournament_pins from anon;

-- Keep the public "has a PIN" flag in step with the private table.
create or replace function public.sync_tournament_has_pin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    update public.tournaments set has_pin = false where id = old.tournament_id;
    return old;
  end if;
  update public.tournaments set has_pin = true where id = new.tournament_id;
  return new;
end;
$$;

drop trigger if exists tournament_pins_sync on public.tournament_pins;
create trigger tournament_pins_sync after insert or update or delete on public.tournament_pins
  for each row execute function public.sync_tournament_has_pin();

-- Copy the existing PINs across.
insert into public.tournament_pins (tournament_id, pin)
select id, pin from public.tournaments where pin is not null and pin <> ''
on conflict (tournament_id) do nothing;

update public.tournaments set has_pin = true where pin is not null and pin <> '';

-- Only an admin may change the verification badge (owners can still edit everything else).
create or replace function public.guard_verification_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.verification_status in ('verified', 'official') and not public.is_sylve_admin() then
      new.verification_status := 'unverified';
    end if;
  elsif new.verification_status is distinct from old.verification_status and not public.is_sylve_admin() then
    new.verification_status := old.verification_status;
  end if;
  return new;
end;
$$;

drop trigger if exists tournaments_guard_verification on public.tournaments;
create trigger tournaments_guard_verification before insert or update on public.tournaments
  for each row execute function public.guard_verification_status();

-- STEP B (run AFTER the new app version is live): remove the public copy of the PIN.
-- ---------------------------------------------------------------------------------
-- update public.tournaments set pin = null;
-- alter table public.tournaments drop column pin;
