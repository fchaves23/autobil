-- =====================================================================
-- Autobil — atualização 006: planos (Gratuito, Mensal, Anual) e limites
-- Rode depois da 005, em: Supabase > SQL Editor > New query.
-- Pode rodar de novo sem problema.
--
-- Gratuito: 1 veículo, sem motoristas, até 3 lembretes, sem viagens e sem
-- acerto de contas (relatórios longos e exportação são travados no app).
-- Mensal / Anual / Fundador: tudo liberado. Administradores: tudo liberado.
-- Os limites valem pelo plano do DONO do carro.
-- Erros de limite começam com "LIMITE_PLANO:" para o app abrir o paywall.
-- =====================================================================

create table if not exists public.subscriptions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'monthly', 'yearly', 'founder')),
  current_period_end timestamptz, -- até quando o Mensal/Anual vale (null = sem prazo)
  provider text not null default 'manual', -- manual, asaas, mercadopago...
  provider_ref text,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;

drop policy if exists subscriptions_own on public.subscriptions;
create policy subscriptions_own on public.subscriptions for select
  using (user_id = auth.uid()); -- cada um lê só a própria; só o admin/servidor altera

-- Quem já usa o app hoje (família e amigos) vira Fundador: tudo liberado para sempre
insert into public.subscriptions (user_id, plan)
select p.id, 'founder' from public.profiles p
on conflict (user_id) do nothing;

create or replace function public.is_premium(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = uid
      and (s.plan = 'founder'
        or (s.plan in ('monthly', 'yearly') and (s.current_period_end is null or s.current_period_end > now())))
  ) or exists (
    select 1 from public.app_admins a join auth.users u on lower(u.email) = lower(a.email) where u.id = uid
  );
$$;

-- Um carro é completo se algum dono dele tem plano pago
create or replace function public.vehicle_is_premium(vid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.vehicle_members m
    where m.vehicle_id = vid and m.role = 'owner' and public.is_premium(m.user_id)
  );
$$;

-- Plano de quem está logado (o app usa para mostrar os limites)
create or replace function public.my_plan()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'plan', coalesce((select s.plan from public.subscriptions s where s.user_id = auth.uid()), 'free'),
    'premium', public.is_premium(auth.uid()),
    'period_end', (select s.current_period_end from public.subscriptions s where s.user_id = auth.uid())
  );
$$;

-- Quais carros da pessoa estão num plano completo (para o app liberar recursos)
create or replace function public.my_premium_vehicles()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select m.vehicle_id from public.vehicle_members m
  where m.user_id = auth.uid() and public.vehicle_is_premium(m.vehicle_id);
$$;
grant execute on function public.my_premium_vehicles() to authenticated;

-- ---------------------------------------------------------------------
-- Travas dos limites
-- ---------------------------------------------------------------------

-- 1 veículo no Gratuito (conta os carros em que a pessoa é dona)
create or replace function public.limit_vehicles()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_premium(new.owner_id) and exists (
    select 1 from public.vehicle_members m where m.user_id = new.owner_id and m.role = 'owner'
  ) then
    raise exception 'LIMITE_PLANO:veiculos';
  end if;
  return new;
end;
$$;
drop trigger if exists limit_vehicles on public.vehicles;
create trigger limit_vehicles before insert on public.vehicles
  for each row execute function public.limit_vehicles();

-- Sem motoristas no Gratuito (o dono entra normalmente)
create or replace function public.limit_members()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'driver' and not public.vehicle_is_premium(new.vehicle_id) then
    raise exception 'LIMITE_PLANO:motoristas';
  end if;
  return new;
end;
$$;
drop trigger if exists limit_members on public.vehicle_members;
create trigger limit_members before insert on public.vehicle_members
  for each row execute function public.limit_members();

create or replace function public.limit_invites()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.vehicle_is_premium(new.vehicle_id) then
    raise exception 'LIMITE_PLANO:motoristas';
  end if;
  return new;
end;
$$;
drop trigger if exists limit_invites on public.vehicle_invites;
create trigger limit_invites before insert on public.vehicle_invites
  for each row execute function public.limit_invites();

-- Até 3 lembretes no Gratuito
create or replace function public.limit_reminders()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.vehicle_is_premium(new.vehicle_id)
     and (select count(*) from public.reminders r where r.vehicle_id = new.vehicle_id) >= 3 then
    raise exception 'LIMITE_PLANO:lembretes';
  end if;
  return new;
end;
$$;
drop trigger if exists limit_reminders on public.reminders;
create trigger limit_reminders before insert on public.reminders
  for each row execute function public.limit_reminders();

-- Viagens e acerto de contas só nos planos pagos
create or replace function public.limit_premium_only()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.vehicle_is_premium(new.vehicle_id) then
    raise exception 'LIMITE_PLANO:%', tg_argv[0];
  end if;
  return new;
end;
$$;
drop trigger if exists limit_trips on public.trips;
create trigger limit_trips before insert on public.trips
  for each row execute function public.limit_premium_only('viagens');
drop trigger if exists limit_settlements on public.settlements;
create trigger limit_settlements before insert on public.settlements
  for each row execute function public.limit_premium_only('acerto');

-- Convites por e-mail: só aceita os de carros com plano pago (os outros ficam
-- guardados e entram quando o dono assinar)
create or replace function public.accept_pending_invites()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  my_email text;
  n int := 0;
begin
  select lower(email) into my_email from auth.users where id = auth.uid();
  if my_email is null then
    return 0;
  end if;
  with accepted as (
    delete from public.vehicle_invites i
    where lower(i.email) = my_email and public.vehicle_is_premium(i.vehicle_id)
    returning i.vehicle_id
  ), ins as (
    insert into public.vehicle_members (vehicle_id, user_id, role)
    select vehicle_id, auth.uid(), 'driver' from accepted
    on conflict do nothing
    returning 1
  )
  select count(*) into n from ins;
  return n;
end;
$$;

-- ---------------------------------------------------------------------
-- Painel do administrador: ver e mudar o plano de cada pessoa
-- ---------------------------------------------------------------------
drop function if exists public.admin_users();
create function public.admin_users()
returns table (
  id uuid, name text, email text, avatar_url text, created_at timestamptz, last_sign_in_at timestamptz,
  disabled boolean, is_admin boolean, vehicles bigint, entries bigint, plan text, plan_until timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_app_admin() then raise exception 'Acesso só para administradores.'; end if;
  return query
    select u.id, coalesce(p.name, ''), u.email::text, p.avatar_url, u.created_at, u.last_sign_in_at,
      (u.banned_until is not null and u.banned_until > now()),
      exists (select 1 from public.app_admins a where lower(a.email) = lower(u.email)),
      (select count(*) from public.vehicle_members m where m.user_id = u.id),
      (select count(*) from public.entries e where e.user_id = u.id),
      coalesce(s.plan, 'free'), s.current_period_end
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.subscriptions s on s.user_id = u.id
    order by u.created_at desc;
end;
$$;

-- months: quantos meses liberar (Mensal = 1, Anual = 12). Gratuito e Fundador ignoram.
create or replace function public.admin_set_plan(uid uuid, new_plan text, months int default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_app_admin() then raise exception 'Acesso só para administradores.'; end if;
  if new_plan not in ('free', 'monthly', 'yearly', 'founder') then raise exception 'Plano inválido.'; end if;
  insert into public.subscriptions (user_id, plan, current_period_end, provider, updated_at)
  values (
    uid, new_plan,
    case when new_plan in ('monthly', 'yearly')
      then now() + make_interval(months => coalesce(months, case when new_plan = 'yearly' then 12 else 1 end))
    end,
    'manual', now()
  )
  on conflict (user_id) do update set
    plan = excluded.plan, current_period_end = excluded.current_period_end, provider = 'manual', updated_at = now();
end;
$$;

-- Visão geral ganha a contagem de assinantes
create or replace function public.admin_overview()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_app_admin() then raise exception 'Acesso só para administradores.'; end if;
  return json_build_object(
    'users', (select count(*) from auth.users),
    'users_30d', (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'active_7d', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'vehicles', (select count(*) from public.vehicles),
    'entries', (select count(*) from public.entries),
    'entries_30d', (select count(*) from public.entries where created_at > now() - interval '30 days'),
    'trips', (select count(*) from public.trips),
    'total_spent', (select coalesce(sum(amount), 0) from public.entries),
    'paying_monthly', (select count(*) from public.subscriptions where plan = 'monthly' and (current_period_end is null or current_period_end > now())),
    'paying_yearly', (select count(*) from public.subscriptions where plan = 'yearly' and (current_period_end is null or current_period_end > now())),
    'founders', (select count(*) from public.subscriptions where plan = 'founder')
  );
end;
$$;

revoke all on function public.admin_users() from public, anon;
revoke all on function public.admin_set_plan(uuid, text, int) from public, anon;
grant execute on function public.admin_users() to authenticated;
grant execute on function public.admin_set_plan(uuid, text, int) to authenticated;
grant execute on function public.my_plan() to authenticated;

notify pgrst, 'reload schema';
