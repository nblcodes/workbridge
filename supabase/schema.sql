-- WorkBridge schema. Supabase SQL Editor에 붙여 넣고 실행하세요.
-- 테이블, RLS, Storage, 비즈니스 함수를 한 번에 만듭니다.

create extension if not exists "pgcrypto";

-- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text check (role is null or role in ('client', 'freelancer')),
  name text,
  email text,
  avatar_url text,
  bio text,
  company_name text,
  business_field text,
  website text,
  category text,
  skills text[] not null default '{}',
  career_years integer,
  hourly_rate integer,
  portfolio_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name, avatar_url)
  values (
    new.id,
    new.email,
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture', '')), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id),
  title text not null,
  description text not null,
  category text not null,
  skills text[] not null default '{}',
  budget bigint not null check (budget >= 0),
  duration_days integer not null default 30 check (duration_days > 0),
  recruit_start_at timestamptz not null,
  recruit_end_at timestamptz not null,
  status text not null default 'recruiting'
    check (status in ('scheduled','recruiting','closed','contract_pending','in_progress','delivered','completed','cancelled')),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  check (recruit_end_at > recruit_start_at)
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id),
  freelancer_id uuid not null references public.profiles (id),
  cover_letter text not null,
  proposed_amount bigint not null check (proposed_amount >= 0),
  proposed_days integer not null check (proposed_days > 0),
  agreed_amount bigint,
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  reject_reason text check (reject_reason is null or reject_reason in ('manual','auto','closed','negotiation_failed')),
  created_at timestamptz not null default now(),
  unique (project_id, freelancer_id)
);

create table if not exists public.bookmarks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  href text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id),
  application_id uuid not null references public.applications (id),
  client_id uuid not null references public.profiles (id),
  freelancer_id uuid not null references public.profiles (id),
  amount bigint not null,
  duration_days integer not null,
  status text not null default 'negotiating' check (status in ('negotiating','signing','signed','cancelled')),
  client_signed_at timestamptz,
  freelancer_signed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null unique references public.contracts (id),
  payer_id uuid not null references public.profiles (id),
  amount bigint not null,
  fee_amount bigint not null,
  payout_amount bigint not null,
  status text not null default 'ready' check (status in ('ready','paid','paid_out','failed','refunded')),
  order_id text not null unique,
  payment_key text,
  paid_at timestamptz,
  paid_out_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id),
  project_id uuid not null references public.projects (id),
  reviewer_id uuid not null references public.profiles (id),
  reviewee_id uuid not null references public.profiles (id),
  rating integer not null check (rating between 1 and 5),
  content text not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (contract_id, reviewer_id)
);

create table if not exists public.ai_estimates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects (id),
  user_id uuid not null references public.profiles (id),
  prompt text not null,
  items jsonb not null,
  total_amount bigint not null,
  created_at timestamptz not null default now()
);

create index if not exists projects_status_idx on public.projects (status) where deleted_at is null;
create index if not exists applications_project_idx on public.applications (project_id);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

-- lifecycle: start/end dates
create or replace function public.notify_user(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_body text,
  p_href text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception '로그인이 필요합니다.';
  end if;
  insert into public.notifications (user_id, type, title, body, href)
  values (p_user_id, p_type, p_title, p_body, p_href);
end;
$$;

create or replace function public.sync_project_lifecycle()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.projects
    set status = 'recruiting'
    where deleted_at is null
      and status = 'scheduled'
      and recruit_start_at <= now();

  insert into public.notifications (user_id, type, title, body, href)
  select a.freelancer_id, 'recruitment_closed', '모집이 마감되었습니다', p.title || ' 모집이 마감되었습니다.', '/me/applications'
  from public.applications a
  join public.projects p on p.id = a.project_id
  where p.deleted_at is null
    and p.status in ('scheduled', 'recruiting')
    and p.recruit_end_at < now()
    and a.status = 'pending';

  update public.projects
    set status = 'closed'
    where deleted_at is null
      and status in ('scheduled', 'recruiting')
      and recruit_end_at < now();

  update public.applications a
    set status = 'rejected', reject_reason = 'closed'
    from public.projects p
    where a.project_id = p.id
      and p.status = 'closed'
      and a.status = 'pending';
end;
$$;

create or replace function public.accept_application(p_application_id uuid, p_amount bigint)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_app public.applications;
  v_project public.projects;
  v_contract_id uuid;
begin
  perform public.sync_project_lifecycle();
  select * into v_app from public.applications where id = p_application_id;
  select * into v_project from public.projects where id = v_app.project_id;
  if v_project.client_id <> auth.uid() then
    raise exception '수락 권한이 없습니다.';
  end if;
  if v_app.status <> 'pending' then
    raise exception '검토 중인 지원서만 수락할 수 있습니다.';
  end if;

  update public.applications set status = 'accepted', agreed_amount = p_amount where id = p_application_id;
  update public.applications
    set status = 'rejected', reject_reason = 'auto'
    where project_id = v_project.id and status = 'pending' and id <> p_application_id;
  update public.projects set status = 'contract_pending' where id = v_project.id;

  insert into public.contracts (project_id, application_id, client_id, freelancer_id, amount, duration_days, status)
  values (v_project.id, v_app.id, v_project.client_id, v_app.freelancer_id, p_amount, v_app.proposed_days, 'negotiating')
  returning id into v_contract_id;

  insert into public.notifications (user_id, type, title, body, href)
  values (v_app.freelancer_id, 'application_accepted', '지원이 수락되었습니다', v_project.title || ' 지원이 수락되었습니다.', '/me/applications');

  insert into public.notifications (user_id, type, title, body, href)
  select freelancer_id, 'application_auto_rejected', '다른 지원자가 선정되었습니다', v_project.title || ' 모집이 종료되었습니다.', '/me/applications'
  from public.applications
  where project_id = v_project.id and reject_reason = 'auto';

  return v_contract_id;
end;
$$;

create or replace function public.close_project(p_project_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project public.projects;
begin
  select * into v_project from public.projects where id = p_project_id and deleted_at is null;
  if v_project.client_id <> auth.uid() then
    raise exception '마감 권한이 없습니다.';
  end if;
  if v_project.status not in ('scheduled', 'recruiting') then
    raise exception '모집 단계에서만 마감할 수 있습니다.';
  end if;
  update public.projects set status = 'closed' where id = p_project_id;
  update public.applications set status = 'rejected', reject_reason = 'closed'
    where project_id = p_project_id and status = 'pending';
  insert into public.notifications (user_id, type, title, body, href)
  select freelancer_id, 'recruitment_closed', '모집이 마감되었습니다', v_project.title || ' 모집이 마감되었습니다.', '/me/applications'
  from public.applications where project_id = p_project_id;
end;
$$;

-- RLS
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.applications enable row level security;
alter table public.bookmarks enable row level security;
alter table public.notifications enable row level security;
alter table public.contracts enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.ai_estimates enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (true);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists projects_select on public.projects;
create policy projects_select on public.projects for select using (deleted_at is null);
drop policy if exists projects_insert on public.projects;
create policy projects_insert on public.projects for insert with check (auth.uid() = client_id);
drop policy if exists projects_update on public.projects;
create policy projects_update on public.projects for update using (auth.uid() = client_id) with check (auth.uid() = client_id);

drop policy if exists applications_select on public.applications;
create policy applications_select on public.applications for select using (
  freelancer_id = auth.uid()
  or exists (select 1 from public.projects p where p.id = project_id and p.client_id = auth.uid())
);
drop policy if exists applications_insert on public.applications;
create policy applications_insert on public.applications for insert with check (freelancer_id = auth.uid());
drop policy if exists applications_update on public.applications;
create policy applications_update on public.applications for update using (
  freelancer_id = auth.uid()
  or exists (select 1 from public.projects p where p.id = project_id and p.client_id = auth.uid())
);

drop policy if exists bookmarks_own on public.bookmarks;
create policy bookmarks_own on public.bookmarks for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists notifications_own on public.notifications;
create policy notifications_own on public.notifications for select using (user_id = auth.uid());
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update using (user_id = auth.uid());
drop policy if exists notifications_insert on public.notifications;

drop policy if exists contracts_party on public.contracts;
create policy contracts_party on public.contracts for select using (client_id = auth.uid() or freelancer_id = auth.uid());
drop policy if exists contracts_update on public.contracts;
create policy contracts_update on public.contracts for update using (client_id = auth.uid() or freelancer_id = auth.uid());
drop policy if exists contracts_insert on public.contracts;
create policy contracts_insert on public.contracts for insert with check (client_id = auth.uid());

drop policy if exists payments_party on public.payments;
create policy payments_party on public.payments for select using (
  payer_id = auth.uid()
  or exists (select 1 from public.contracts c where c.id = contract_id and c.freelancer_id = auth.uid())
);
drop policy if exists payments_insert on public.payments;
create policy payments_insert on public.payments for insert with check (payer_id = auth.uid());
drop policy if exists payments_update on public.payments;
create policy payments_update on public.payments for update using (
  payer_id = auth.uid()
  or exists (select 1 from public.contracts c where c.id = contract_id and (c.client_id = auth.uid() or c.freelancer_id = auth.uid()))
);

drop policy if exists reviews_select on public.reviews;
create policy reviews_select on public.reviews for select using (true);
drop policy if exists reviews_insert on public.reviews;
create policy reviews_insert on public.reviews for insert with check (reviewer_id = auth.uid());

drop policy if exists estimates_own on public.ai_estimates;
create policy estimates_own on public.ai_estimates for all using (user_id = auth.uid()) with check (user_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists avatars_select_public on storage.objects;
create policy avatars_select_public on storage.objects for select using (bucket_id = 'avatars');

grant execute on function public.sync_project_lifecycle() to authenticated, anon;
grant execute on function public.accept_application(uuid, bigint) to authenticated;
grant execute on function public.close_project(uuid) to authenticated;
grant execute on function public.notify_user(uuid, text, text, text, text) to authenticated;
