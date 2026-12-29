-- WorkBridge schema
-- Supabase SQL Editor에 전체를 붙여 넣고 실행합니다. 새 DB와 이전 버전 DB 모두에 다시 실행할 수 있습니다.
--
-- 설계 원칙
--  1. 거래 상태(지원/계약/결제/정산/리뷰)는 테이블 직접 쓰기를 막고 RPC로만 바꿉니다.
--     상태 변경, 부수 효과, 알림이 한 트랜잭션에서 처리됩니다.
--  2. 결제 확정과 환불은 PG 검증을 마친 서버(service_role)만 호출할 수 있습니다.
--  3. 중복 저장한 키(계약 당사자, 결제 금액)는 트리거가 아니라 복합 FK로 원본과 일치시킵니다.
--  4. 잠금 순서는 항상 projects -> contracts -> payments/applications 입니다. (교착 방지)
--
-- 주의: 3장은 아래 9개 테이블의 FK/UNIQUE/CHECK와 보조 인덱스를 지우고 다시 만듭니다.
-- 전체가 한 트랜잭션이라 기존 데이터가 제약을 어기면 아무것도 바뀌지 않고 롤백됩니다.
-- 데이터가 큰 운영 DB에서는 테이블 잠금이 생기므로 별도 마이그레이션으로 나눠 적용하세요.

begin;

create schema if not exists app_private;
revoke all on schema app_private from public;

-- 의미 검색용 pgvector. Supabase는 확장을 extensions 스키마에 둡니다.
create schema if not exists extensions;
create extension if not exists vector with schema extensions;
set local search_path = public, extensions;

-- ---------------------------------------------------------------------------
-- 1. 테이블 (컬럼과 PK만. 나머지 제약은 3장)
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key,
  role text,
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

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null,
  title text not null,
  description text not null,
  category text not null,
  skills text[] not null default '{}',
  budget bigint not null,
  duration_days integer not null default 30,
  recruit_start_at timestamptz not null,
  recruit_end_at timestamptz not null,
  status text not null default 'recruiting',
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  freelancer_id uuid not null,
  cover_letter text not null,
  proposed_amount bigint not null,
  proposed_days integer not null,
  agreed_amount bigint,
  status text not null default 'pending',
  reject_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.bookmarks (
  user_id uuid not null,
  project_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  type text not null,
  title text not null,
  body text not null,
  href text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  application_id uuid not null,
  client_id uuid not null,
  freelancer_id uuid not null,
  amount bigint not null,
  duration_days integer not null,
  status text not null default 'negotiating',
  client_signed_at timestamptz,
  freelancer_signed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null,
  payer_id uuid not null,
  amount bigint not null,
  fee_amount bigint not null,
  payout_amount bigint not null,
  status text not null default 'ready',
  order_id text not null,
  payment_key text,
  paid_at timestamptz,
  paid_out_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null,
  project_id uuid not null,
  reviewer_id uuid not null,
  reviewee_id uuid not null,
  rating integer not null,
  content text not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.ai_estimates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid,
  user_id uuid not null,
  prompt text not null,
  items jsonb not null,
  total_amount bigint not null,
  created_at timestamptz not null default now()
);

-- 의미 검색용 임베딩. 원본에서 다시 만들 수 있는 파생 데이터라 원본 테이블과 분리합니다.
-- 행이 없으면 "아직 만들지 않음"입니다. 서버가 pending_embeddings()로 찾아 채웁니다.
create table if not exists public.project_embeddings (
  project_id uuid primary key references public.projects (id) on delete cascade,
  model text not null,
  embedding vector(512) not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profile_embeddings (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  model text not null,
  embedding vector(512) not null,
  created_at timestamptz not null default now()
);

-- 양측 서명 후 만든 계약서 PDF의 해시와 블록체인 기록. PDF 파일은 Storage에 둡니다.
create table if not exists public.contract_documents (
  contract_id uuid primary key references public.contracts (id) on delete restrict,
  sha256 text not null,
  byte_size integer not null,
  generated_at timestamptz not null default now(),
  chain_id integer,
  chain_name text,
  anchor_address text,
  tx_hash text,
  block_number bigint,
  anchored_at timestamptz,
  anchor_status text not null,
  anchor_error text,
  constraint contract_documents_sha256_check check (sha256 ~ '^[0-9a-f]{64}$'),
  constraint contract_documents_size_check check (byte_size > 0),
  constraint contract_documents_status_check check (anchor_status in ('pending', 'anchored', 'failed', 'skipped')),
  constraint contract_documents_anchor_check check (
    (anchor_status = 'anchored') = (tx_hash is not null and anchored_at is not null and chain_id is not null)
  )
);

-- ---------------------------------------------------------------------------
-- 2. 추가 컬럼과 기존 데이터 보정
-- ---------------------------------------------------------------------------

alter table public.projects add column if not exists updated_at timestamptz not null default now();
alter table public.applications add column if not exists updated_at timestamptz not null default now();
alter table public.contracts add column if not exists updated_at timestamptz not null default now();
alter table public.contracts add column if not exists counter_amount bigint;
alter table public.contracts add column if not exists negotiation_turn text not null default 'freelancer';
alter table public.contracts add column if not exists delivery_note text;
alter table public.contracts add column if not exists delivery_url text;
alter table public.payments add column if not exists updated_at timestamptz not null default now();
alter table public.payments add column if not exists refunded_at timestamptz;
alter table public.payments add column if not exists refund_reason text;
alter table public.ai_estimates add column if not exists details jsonb;

update public.applications set agreed_amount = proposed_amount where status = 'accepted' and agreed_amount is null;
update public.applications set reject_reason = 'manual' where status = 'rejected' and reject_reason is null;
update public.applications set reject_reason = null where status <> 'rejected' and reject_reason is not null;
update public.contracts set counter_amount = null where status in ('signing', 'signed') and counter_amount is not null;
update public.payments set refunded_at = now() where status = 'refunded' and refunded_at is null;

-- ---------------------------------------------------------------------------
-- 3. 제약과 인덱스
-- ---------------------------------------------------------------------------

-- 이전 버전의 이름이 제각각인 제약과 중복 인덱스를 정리합니다. PK는 건드리지 않습니다.
do $$
declare
  v_tables regclass[] := array[
    'public.profiles', 'public.projects', 'public.applications', 'public.bookmarks', 'public.notifications',
    'public.contracts', 'public.payments', 'public.reviews', 'public.ai_estimates'
  ]::regclass[];
  r record;
begin
  for r in
    select conrelid::regclass as tbl, conname
    from pg_constraint
    where conrelid = any (v_tables) and contype in ('f', 'c', 'u')
    order by (contype = 'f') desc
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;

  for r in
    select indexrelid::regclass as idx from pg_index where indrelid = any (v_tables) and not indisprimary
  loop
    execute format('drop index %s', r.idx);
  end loop;
end;
$$;

-- profiles
alter table public.profiles
  add constraint profiles_id_fkey foreign key (id) references auth.users (id) on delete cascade,
  add constraint profiles_role_check check (role in ('client', 'freelancer')),
  add constraint profiles_career_years_check check (career_years >= 0),
  add constraint profiles_hourly_rate_check check (hourly_rate >= 0);

create index profiles_freelancer_category_idx on public.profiles (category) where role = 'freelancer';
create index profiles_freelancer_skills_idx on public.profiles using gin (skills) where role = 'freelancer';

-- projects
alter table public.projects
  add constraint projects_client_id_fkey foreign key (client_id) references public.profiles (id) on delete restrict,
  add constraint projects_id_client_key unique (id, client_id), -- contracts 복합 FK의 대상
  add constraint projects_budget_check check (budget >= 0),
  add constraint projects_duration_check check (duration_days > 0),
  add constraint projects_recruit_period_check check (recruit_end_at > recruit_start_at),
  add constraint projects_status_check check (
    status in ('scheduled', 'recruiting', 'closed', 'contract_pending', 'in_progress', 'delivered', 'completed', 'cancelled')
  ),
  add constraint projects_deleted_check check (
    deleted_at is null or status not in ('contract_pending', 'in_progress', 'delivered', 'completed')
  );

create index projects_client_created_idx on public.projects (client_id, created_at desc);
create index projects_created_idx on public.projects (created_at desc) where deleted_at is null;
create index projects_status_created_idx on public.projects (status, created_at desc) where deleted_at is null;
create index projects_category_created_idx on public.projects (category, created_at desc) where deleted_at is null;
create index projects_recruit_end_idx on public.projects (recruit_end_at) where deleted_at is null;
create index projects_budget_idx on public.projects (budget desc) where deleted_at is null;
create index projects_skills_idx on public.projects using gin (skills) where deleted_at is null;
-- sync_project_lifecycle()이 목록 조회마다 실행되므로 대상 행만 담은 인덱스를 둡니다.
create index projects_scheduled_start_idx on public.projects (recruit_start_at)
  where deleted_at is null and status = 'scheduled';
create index projects_open_end_idx on public.projects (recruit_end_at)
  where deleted_at is null and status in ('scheduled', 'recruiting');

-- applications
alter table public.applications
  add constraint applications_project_id_fkey foreign key (project_id) references public.projects (id) on delete restrict,
  add constraint applications_freelancer_id_fkey foreign key (freelancer_id) references public.profiles (id) on delete restrict,
  add constraint applications_id_project_freelancer_key unique (id, project_id, freelancer_id), -- contracts 복합 FK의 대상
  add constraint applications_cover_letter_check check (btrim(cover_letter) <> ''),
  add constraint applications_proposed_amount_check check (proposed_amount > 0),
  add constraint applications_proposed_days_check check (proposed_days > 0),
  add constraint applications_agreed_amount_check check (agreed_amount > 0),
  add constraint applications_status_check check (status in ('pending', 'accepted', 'rejected')),
  add constraint applications_reject_reason_check check (reject_reason in ('manual', 'auto', 'closed', 'negotiation_failed')),
  add constraint applications_state_check check (
    (status = 'rejected') = (reject_reason is not null)
    and (status <> 'accepted' or agreed_amount is not null)
  );

-- 진행 중인 지원은 프로젝트당 1건. 거절된 뒤에는 다시 지원할 수 있습니다.
create unique index applications_active_key on public.applications (project_id, freelancer_id)
  where status in ('pending', 'accepted');
create index applications_project_created_idx on public.applications (project_id, created_at desc);
create index applications_freelancer_created_idx on public.applications (freelancer_id, created_at desc);

-- bookmarks
alter table public.bookmarks
  add constraint bookmarks_user_id_fkey foreign key (user_id) references public.profiles (id) on delete cascade,
  add constraint bookmarks_project_id_fkey foreign key (project_id) references public.projects (id) on delete cascade;

create index bookmarks_project_idx on public.bookmarks (project_id);

-- notifications
alter table public.notifications
  add constraint notifications_user_id_fkey foreign key (user_id) references public.profiles (id) on delete cascade,
  add constraint notifications_type_check check (
    type in (
      'application_received', 'application_accepted', 'application_auto_rejected', 'application_rejected',
      'recruitment_closed', 'amount_proposed', 'amount_agreed', 'amount_rejected', 'contract_signed',
      'payment_completed', 'payment_refunded', 'delivery_requested', 'completion_approved', 'review_requested'
    )
  ),
  add constraint notifications_href_check check (href like '/%' and href not like '//%'); -- 내부 경로만

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

-- contracts
alter table public.contracts
  add constraint contracts_client_id_fkey foreign key (client_id) references public.profiles (id) on delete restrict,
  add constraint contracts_freelancer_id_fkey foreign key (freelancer_id) references public.profiles (id) on delete restrict,
  -- 의뢰인은 프로젝트 소유자, 프리랜서는 지원서 작성자와 항상 같습니다.
  add constraint contracts_project_client_fkey foreign key (project_id, client_id)
    references public.projects (id, client_id) on delete restrict,
  add constraint contracts_application_fkey foreign key (application_id, project_id, freelancer_id)
    references public.applications (id, project_id, freelancer_id) on delete restrict,
  add constraint contracts_application_id_key unique (application_id),
  add constraint contracts_id_client_amount_key unique (id, client_id, amount), -- payments 복합 FK의 대상
  add constraint contracts_id_project_key unique (id, project_id), -- reviews 복합 FK의 대상
  add constraint contracts_parties_check check (client_id <> freelancer_id),
  add constraint contracts_amount_check check (amount > 0),
  add constraint contracts_counter_amount_check check (counter_amount > 0),
  add constraint contracts_duration_check check (duration_days > 0),
  add constraint contracts_status_check check (status in ('negotiating', 'signing', 'signed', 'cancelled')),
  add constraint contracts_negotiation_turn_check check (negotiation_turn in ('freelancer', 'client')),
  add constraint contracts_delivery_url_check check (delivery_url ~* '^https?://'),
  add constraint contracts_state_check check (
    case status
      when 'negotiating' then
        client_signed_at is null and freelancer_signed_at is null
        and (negotiation_turn = 'client') = (counter_amount is not null)
      when 'signing' then
        counter_amount is null and (client_signed_at is null or freelancer_signed_at is null)
      when 'signed' then
        counter_amount is null and client_signed_at is not null and freelancer_signed_at is not null
      else true
    end
  );

-- 취소된 계약은 여러 건 남을 수 있지만 살아 있는 계약은 프로젝트당 1건입니다.
create unique index contracts_open_project_key on public.contracts (project_id)
  where status in ('negotiating', 'signing', 'signed');
create index contracts_project_idx on public.contracts (project_id);
create index contracts_client_created_idx on public.contracts (client_id, created_at desc);
create index contracts_freelancer_created_idx on public.contracts (freelancer_id, created_at desc);

-- payments
alter table public.payments
  -- 결제자와 금액이 계약과 같도록 묶습니다. 결제가 생긴 뒤에는 계약 금액도 바꿀 수 없습니다.
  add constraint payments_contract_fkey foreign key (contract_id, payer_id, amount)
    references public.contracts (id, client_id, amount) on delete restrict,
  add constraint payments_contract_id_key unique (contract_id),
  add constraint payments_order_id_key unique (order_id),
  add constraint payments_payment_key_key unique (payment_key),
  add constraint payments_amount_check check (amount > 0 and fee_amount >= 0 and payout_amount >= 0),
  add constraint payments_split_check check (fee_amount + payout_amount = amount),
  add constraint payments_status_check check (status in ('ready', 'paid', 'paid_out', 'failed', 'refunded')),
  add constraint payments_state_check check (
    case status
      when 'ready' then paid_at is null and paid_out_at is null and refunded_at is null
      when 'paid' then paid_at is not null and payment_key is not null and paid_out_at is null and refunded_at is null
      when 'paid_out' then paid_at is not null and payment_key is not null and paid_out_at is not null and refunded_at is null
      when 'refunded' then paid_at is not null and payment_key is not null and paid_out_at is null and refunded_at is not null
      else true
    end
  );

create index payments_payer_created_idx on public.payments (payer_id, created_at desc);

-- reviews
alter table public.reviews
  add constraint reviews_contract_project_fkey foreign key (contract_id, project_id)
    references public.contracts (id, project_id) on delete restrict,
  add constraint reviews_reviewer_id_fkey foreign key (reviewer_id) references public.profiles (id) on delete restrict,
  add constraint reviews_reviewee_id_fkey foreign key (reviewee_id) references public.profiles (id) on delete restrict,
  add constraint reviews_contract_reviewer_key unique (contract_id, reviewer_id),
  add constraint reviews_parties_check check (reviewer_id <> reviewee_id),
  add constraint reviews_rating_check check (rating between 1 and 5),
  add constraint reviews_content_check check (btrim(content) <> '');

create index reviews_reviewee_created_idx on public.reviews (reviewee_id, created_at desc);
create index reviews_reviewer_idx on public.reviews (reviewer_id);

-- ai_estimates
alter table public.ai_estimates
  add constraint ai_estimates_user_id_fkey foreign key (user_id) references public.profiles (id) on delete cascade,
  add constraint ai_estimates_project_id_fkey foreign key (project_id) references public.projects (id) on delete set null,
  add constraint ai_estimates_total_amount_check check (total_amount > 0),
  add constraint ai_estimates_items_check check (jsonb_typeof(items) = 'array'),
  add constraint ai_estimates_details_check check (jsonb_typeof(details) = 'object');

create index ai_estimates_user_created_idx on public.ai_estimates (user_id, created_at desc);
create index ai_estimates_project_idx on public.ai_estimates (project_id) where project_id is not null;

comment on table public.profiles is 'auth.users와 1:1. email은 본인도 auth 세션에서 읽으며 API로 조회할 수 없습니다.';
comment on table public.applications is '프리랜서 지원서. 거절 후 재지원 이력을 남기므로 대리키를 씁니다.';
comment on table public.contracts is '계약. 당사자 컬럼은 조회와 RLS용 사본이며 복합 FK로 원본과 일치합니다.';
comment on table public.payments is '에스크로 결제. confirm_payment/refund_payment(service_role)로만 확정됩니다.';
comment on column public.contracts.negotiation_turn is '금액 협상에서 다음에 응답할 쪽';
comment on column public.contracts.counter_amount is '프리랜서의 카운터 제안. 의뢰인 차례일 때만 값이 있습니다.';

-- ---------------------------------------------------------------------------
-- 4. 트리거
-- ---------------------------------------------------------------------------

-- 이전 버전의 정합성 트리거는 복합 FK로 대체했습니다.
drop trigger if exists contracts_enforce_links on public.contracts;
drop trigger if exists payments_enforce_links on public.payments;
drop trigger if exists reviews_enforce_links on public.reviews;
drop function if exists public.enforce_contract_links();
drop function if exists public.enforce_payment_links();
drop function if exists public.enforce_review_links();
drop function if exists public.notify_user(uuid, text, text, text, text);

create or replace function app_private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace trigger profiles_touch before update on public.profiles
  for each row execute function app_private.touch_updated_at();
create or replace trigger projects_touch before update on public.projects
  for each row execute function app_private.touch_updated_at();
create or replace trigger applications_touch before update on public.applications
  for each row execute function app_private.touch_updated_at();
create or replace trigger contracts_touch before update on public.contracts
  for each row execute function app_private.touch_updated_at();
create or replace trigger payments_touch before update on public.payments
  for each row execute function app_private.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    update public.profiles set email = new.email where id = new.id;
    return new;
  end if;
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
drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_new_user();

-- 스키마 적용 전에 가입한 사용자의 프로필을 채웁니다.
insert into public.profiles (id, email, name)
select id, email, nullif(btrim(coalesce(raw_user_meta_data ->> 'name', raw_user_meta_data ->> 'full_name', '')), '')
from auth.users
on conflict (id) do nothing;

-- 거래 이력이 생긴 뒤 역할이 바뀌면 의뢰인/프리랜서 관계가 깨집니다.
create or replace function app_private.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.projects where client_id = old.id)
     or exists (select 1 from public.applications where freelancer_id = old.id) then
    raise exception '프로젝트나 지원 이력이 있으면 역할을 바꿀 수 없습니다.';
  end if;
  return new;
end;
$$;

create or replace trigger profiles_guard_role
  before update of role on public.profiles
  for each row when (old.role is not null and old.role is distinct from new.role)
  execute function app_private.guard_profile_role();

create or replace function app_private.guard_project_terms()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.applications where project_id = old.id) then
    raise exception '지원자가 있는 프로젝트는 예산과 마감일을 변경할 수 없습니다.';
  end if;
  return new;
end;
$$;

create or replace trigger projects_guard_terms
  before update of budget, recruit_end_at on public.projects
  for each row when (old.budget is distinct from new.budget or old.recruit_end_at is distinct from new.recruit_end_at)
  execute function app_private.guard_project_terms();

-- 두 컬럼의 조합 조건이라 FK로 표현할 수 없는 규칙만 트리거로 남깁니다.
create or replace function app_private.guard_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.contracts c
    join public.projects p on p.id = c.project_id
    where c.id = new.contract_id
      and c.status = 'signed'
      and p.status = 'completed'
      and (new.reviewer_id, new.reviewee_id) in ((c.client_id, c.freelancer_id), (c.freelancer_id, c.client_id))
  ) then
    raise exception '완료된 계약의 당사자만 서로 평가할 수 있습니다.';
  end if;
  return new;
end;
$$;

create or replace trigger reviews_guard
  before insert or update on public.reviews
  for each row execute function app_private.guard_review();

-- 임베딩에 쓰인 내용이 바뀌면 옛 벡터를 지웁니다. 상태나 예산 변경에는 영향이 없습니다.
create or replace function app_private.drop_stale_embedding()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'projects' then
    delete from public.project_embeddings where project_id = new.id;
  else
    delete from public.profile_embeddings where profile_id = new.id;
  end if;
  return new;
end;
$$;

create or replace trigger projects_drop_embedding
  after update of title, description, category, skills on public.projects
  for each row when (
    (old.title, old.description, old.category, old.skills) is distinct from (new.title, new.description, new.category, new.skills)
  )
  execute function app_private.drop_stale_embedding();
create or replace trigger profiles_drop_embedding
  after update of category, skills, career_years, bio on public.profiles
  for each row when (
    (old.category, old.skills, old.career_years, old.bio) is distinct from (new.category, new.skills, new.career_years, new.bio)
  )
  execute function app_private.drop_stale_embedding();

-- ---------------------------------------------------------------------------
-- 5. 내부 함수 (API에 노출되지 않음)
-- ---------------------------------------------------------------------------

create or replace function app_private.require_uid()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;
  return v_uid;
end;
$$;

create or replace function app_private.notify(p_user_id uuid, p_type text, p_title text, p_body text, p_href text)
returns void
language sql
set search_path = ''
as $$
  insert into public.notifications (user_id, type, title, body, href)
  values (p_user_id, p_type, p_title, p_body, p_href);
$$;

-- 소유자 확인과 행 잠금을 함께 합니다.
create or replace function app_private.lock_own_project(p_project_id uuid)
returns public.projects
language plpgsql
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_uid();
  v_project public.projects;
begin
  select * into v_project from public.projects where id = p_project_id and deleted_at is null for update;
  if v_project.id is null then
    raise exception '프로젝트를 찾을 수 없습니다.';
  end if;
  if v_project.client_id <> v_uid then
    raise exception '프로젝트 소유자만 처리할 수 있습니다.';
  end if;
  return v_project;
end;
$$;

-- 프로젝트를 먼저 잠근 뒤 계약을 잠급니다.
create or replace function app_private.lock_contract(p_contract_id uuid)
returns public.contracts
language plpgsql
set search_path = ''
as $$
declare
  v_contract public.contracts;
begin
  perform 1 from public.projects
    where id = (select project_id from public.contracts where id = p_contract_id)
    for update;
  select * into v_contract from public.contracts where id = p_contract_id for update;
  if v_contract.id is null then
    raise exception '계약서를 찾을 수 없습니다.';
  end if;
  return v_contract;
end;
$$;

create or replace function app_private.lock_party_contract(p_contract_id uuid)
returns public.contracts
language plpgsql
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_uid();
  v_contract public.contracts := app_private.lock_contract(p_contract_id);
begin
  if v_uid not in (v_contract.client_id, v_contract.freelancer_id) then
    raise exception '계약 당사자만 처리할 수 있습니다.';
  end if;
  return v_contract;
end;
$$;

-- 대기 중인 지원을 일괄 거절하고, 이번에 거절된 사람에게만 알립니다.
create or replace function app_private.reject_pending(p_project public.projects, p_reason text, p_type text, p_title text)
returns void
language sql
set search_path = ''
as $$
  with rejected as (
    update public.applications
    set status = 'rejected', reject_reason = p_reason
    where project_id = p_project.id and status = 'pending'
    returning freelancer_id
  )
  insert into public.notifications (user_id, type, title, body, href)
  select freelancer_id, p_type, p_title, p_project.title || ' 모집 결과가 업데이트되었습니다.', '/me/applications'
  from rejected;
$$;

-- 임베딩할 문장. src/lib/ai/vector.ts의 projectText/freelancerText와 형식을 맞춥니다.
create or replace function app_private.project_search_text(p public.projects)
returns text
language sql
stable
set search_path = ''
as $$
  select p.title || E'\n분야: ' || p.category || E'\n기술: ' || array_to_string(p.skills, ', ') || E'\n' || left(p.description, 1500);
$$;

-- 이름과 이메일은 넣지 않습니다.
create or replace function app_private.profile_search_text(p public.profiles)
returns text
language sql
stable
set search_path = ''
as $$
  select '분야: ' || coalesce(p.category, '') || E'\n기술: ' || array_to_string(p.skills, ', ')
    || E'\n경력: ' || coalesce(p.career_years, 0) || E'년\n' || left(coalesce(p.bio, ''), 1500);
$$;

-- ---------------------------------------------------------------------------
-- 6. RPC
-- ---------------------------------------------------------------------------

-- 모집 시작/마감 시각을 상태에 반영합니다. 동시에 실행돼도 마감 알림은 한 번만 생성됩니다.
create or replace function public.sync_project_lifecycle()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.projects
  set status = 'recruiting'
  where deleted_at is null and status = 'scheduled' and recruit_start_at <= now() and recruit_end_at > now();

  with closed as (
    update public.projects
    set status = 'closed'
    where deleted_at is null and status in ('scheduled', 'recruiting') and recruit_end_at <= now()
    returning id, title
  ), rejected as (
    update public.applications a
    set status = 'rejected', reject_reason = 'closed'
    from closed c
    where a.project_id = c.id and a.status = 'pending'
    returning a.freelancer_id, c.title
  )
  insert into public.notifications (user_id, type, title, body, href)
  select freelancer_id, 'recruitment_closed', '모집이 마감되었습니다', title || ' 모집이 마감되었습니다.', '/me/applications'
  from rejected;
end;
$$;

-- 지원서와 북마크 행을 공개하지 않고 집계만 제공합니다. 재지원은 한 명으로 셉니다.
create or replace function public.project_list_stats(p_project_ids uuid[])
returns table (project_id uuid, applicant_count integer, bookmark_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    (select count(distinct a.freelancer_id)::int from public.applications a where a.project_id = p.id),
    (select count(*)::int from public.bookmarks b where b.project_id = p.id)
  from public.projects p
  where p.id = any (p_project_ids) and p.deleted_at is null;
$$;

create or replace function public.close_project(p_project_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project public.projects := app_private.lock_own_project(p_project_id);
begin
  if v_project.status not in ('scheduled', 'recruiting') then
    raise exception '모집 단계에서만 마감할 수 있습니다.';
  end if;
  update public.projects set status = 'closed' where id = v_project.id;
  perform app_private.reject_pending(v_project, 'closed', 'recruitment_closed', '모집이 마감되었습니다');
end;
$$;

create or replace function public.cancel_project(p_project_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project public.projects := app_private.lock_own_project(p_project_id);
  v_contract public.contracts;
begin
  if v_project.status not in ('scheduled', 'recruiting', 'closed', 'contract_pending')
     or exists (select 1 from public.contracts where project_id = v_project.id and status = 'signed') then
    raise exception '계약 체결 이전에만 취소할 수 있습니다.';
  end if;

  update public.contracts set status = 'cancelled'
  where project_id = v_project.id and status in ('negotiating', 'signing')
  returning * into v_contract;
  if v_contract.id is not null then
    update public.applications set status = 'rejected', reject_reason = 'closed' where id = v_contract.application_id;
    perform app_private.notify(
      v_contract.freelancer_id, 'recruitment_closed', '프로젝트가 취소되었습니다',
      v_project.title || ' 프로젝트가 의뢰인 요청으로 취소되었습니다.', '/me/applications'
    );
  end if;

  update public.projects set status = 'cancelled' where id = v_project.id;
  perform app_private.reject_pending(v_project, 'closed', 'recruitment_closed', '프로젝트가 취소되었습니다');
end;
$$;

create or replace function public.delete_project(p_project_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project public.projects := app_private.lock_own_project(p_project_id);
begin
  if v_project.status in ('contract_pending', 'in_progress', 'delivered', 'completed') then
    raise exception '거래가 진행 중이거나 완료된 프로젝트는 삭제할 수 없습니다.';
  end if;
  update public.projects set deleted_at = now() where id = v_project.id;
  perform app_private.reject_pending(v_project, 'closed', 'recruitment_closed', '모집이 마감되었습니다');
end;
$$;

create or replace function public.apply_to_project(p_project_id uuid, p_cover_letter text, p_amount bigint, p_days integer)
returns public.applications
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_uid();
  v_project public.projects;
  v_application public.applications;
begin
  if not exists (select 1 from public.profiles where id = v_uid and role = 'freelancer') then
    raise exception '프리랜서만 지원할 수 있습니다.';
  end if;
  if coalesce(btrim(p_cover_letter), '') = '' or coalesce(p_amount, 0) <= 0 or coalesce(p_days, 0) <= 0 then
    raise exception '자기소개, 예상 단가, 예상 기간을 입력해 주세요.';
  end if;
  select * into v_project from public.projects where id = p_project_id and deleted_at is null for update;
  if v_project.id is null or v_project.status <> 'recruiting' or v_project.recruit_end_at <= now() then
    raise exception '모집 중인 프로젝트에만 지원할 수 있습니다.';
  end if;
  if exists (
    select 1 from public.applications
    where project_id = p_project_id and freelancer_id = v_uid and status in ('pending', 'accepted')
  ) then
    raise exception '이미 지원한 프로젝트입니다.';
  end if;

  insert into public.applications (project_id, freelancer_id, cover_letter, proposed_amount, proposed_days)
  values (p_project_id, v_uid, btrim(p_cover_letter), p_amount, p_days)
  returning * into v_application;
  perform app_private.notify(
    v_project.client_id, 'application_received', '새 지원서가 도착했습니다',
    v_project.title || '에 새로운 지원이 있습니다.', '/projects/' || v_project.id || '/applicants'
  );
  return v_application;
end;
$$;

create or replace function public.accept_application(p_application_id uuid, p_amount bigint)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project public.projects;
  v_application public.applications;
  v_contract_id uuid;
begin
  if coalesce(p_amount, 0) <= 0 then
    raise exception '합의 금액을 입력해 주세요.';
  end if;
  v_project := app_private.lock_own_project((select project_id from public.applications where id = p_application_id));
  select * into v_application from public.applications where id = p_application_id for update;
  if v_application.status <> 'pending' then
    raise exception '검토 중인 지원서만 수락할 수 있습니다.';
  end if;
  if v_project.status <> 'recruiting' then
    raise exception '모집 중인 프로젝트의 지원서만 수락할 수 있습니다.';
  end if;

  update public.applications set status = 'accepted', agreed_amount = p_amount where id = v_application.id;
  update public.projects set status = 'contract_pending' where id = v_project.id;
  insert into public.contracts (project_id, application_id, client_id, freelancer_id, amount, duration_days)
  values (v_project.id, v_application.id, v_project.client_id, v_application.freelancer_id, p_amount, v_application.proposed_days)
  returning id into v_contract_id;

  perform app_private.notify(
    v_application.freelancer_id, 'application_accepted', '지원이 수락되었습니다',
    v_project.title || ' 지원이 수락되었습니다. 합의 금액을 확인해 주세요.', '/contracts/' || v_contract_id
  );
  perform app_private.reject_pending(v_project, 'auto', 'application_auto_rejected', '다른 지원자가 선정되었습니다');
  return v_contract_id;
end;
$$;

create or replace function public.reject_application(p_application_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project public.projects;
  v_freelancer_id uuid;
begin
  v_project := app_private.lock_own_project((select project_id from public.applications where id = p_application_id));
  update public.applications set status = 'rejected', reject_reason = 'manual'
  where id = p_application_id and status = 'pending'
  returning freelancer_id into v_freelancer_id;
  if v_freelancer_id is null then
    raise exception '검토 중인 지원서만 거절할 수 있습니다.';
  end if;
  perform app_private.notify(
    v_freelancer_id, 'application_rejected', '지원이 거절되었습니다',
    v_project.title || ' 지원이 거절되었습니다.', '/me/applications'
  );
end;
$$;

create or replace function public.respond_contract_amount(p_contract_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_uid();
  v_contract public.contracts := app_private.lock_party_contract(p_contract_id);
  v_other uuid := case when v_uid = v_contract.client_id then v_contract.freelancer_id else v_contract.client_id end;
  v_amount bigint := coalesce(v_contract.counter_amount, v_contract.amount);
begin
  if v_contract.status <> 'negotiating' then
    raise exception '금액 합의 중인 계약만 응답할 수 있습니다.';
  end if;
  if (v_contract.negotiation_turn = 'client') <> (v_uid = v_contract.client_id) then
    raise exception '상대방의 응답을 기다리는 중입니다.';
  end if;

  if p_accept then
    update public.contracts set status = 'signing', amount = v_amount, counter_amount = null where id = v_contract.id;
    update public.applications set agreed_amount = v_amount where id = v_contract.application_id;
    perform app_private.notify(
      v_other, 'amount_agreed', '합의 금액에 동의했습니다', '계약서 서명을 진행해 주세요.', '/contracts/' || v_contract.id
    );
  else
    update public.contracts set status = 'cancelled' where id = v_contract.id;
    update public.applications set status = 'rejected', reject_reason = 'negotiation_failed' where id = v_contract.application_id;
    update public.projects set status = case when recruit_end_at > now() then 'recruiting' else 'closed' end
    where id = v_contract.project_id;
    perform app_private.notify(
      v_other, 'amount_rejected', '금액 합의가 결렬되었습니다', '프로젝트가 모집 단계로 돌아갔습니다.',
      '/projects/' || v_contract.project_id
    );
  end if;
end;
$$;

create or replace function public.counter_contract_amount(p_contract_id uuid, p_amount bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_uid();
  v_contract public.contracts := app_private.lock_party_contract(p_contract_id);
begin
  if v_uid <> v_contract.freelancer_id or v_contract.status <> 'negotiating' or v_contract.negotiation_turn <> 'freelancer' then
    raise exception '지금은 카운터 제안을 할 수 없습니다.';
  end if;
  if coalesce(p_amount, 0) <= 0 then
    raise exception '제안 금액을 입력해 주세요.';
  end if;
  update public.contracts set counter_amount = p_amount, negotiation_turn = 'client' where id = v_contract.id;
  perform app_private.notify(
    v_contract.client_id, 'amount_proposed', '프리랜서가 금액을 다시 제안했습니다',
    '제안 금액 ' || to_char(p_amount, 'FM999,999,999,999,999') || '원', '/contracts/' || v_contract.id
  );
end;
$$;

create or replace function public.propose_contract_amount(p_contract_id uuid, p_amount bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_uid();
  v_contract public.contracts := app_private.lock_party_contract(p_contract_id);
begin
  if v_uid <> v_contract.client_id or v_contract.status <> 'negotiating' or v_contract.negotiation_turn <> 'client' then
    raise exception '지금은 새 금액을 제시할 수 없습니다.';
  end if;
  if coalesce(p_amount, 0) <= 0 then
    raise exception '제안 금액을 입력해 주세요.';
  end if;
  update public.contracts set amount = p_amount, counter_amount = null, negotiation_turn = 'freelancer' where id = v_contract.id;
  update public.applications set agreed_amount = p_amount where id = v_contract.application_id;
  perform app_private.notify(
    v_contract.freelancer_id, 'amount_proposed', '의뢰인이 합의 금액을 다시 제안했습니다',
    '제안 금액 ' || to_char(p_amount, 'FM999,999,999,999,999') || '원', '/contracts/' || v_contract.id
  );
end;
$$;

-- 본인 서명만 기록합니다. 양측이 서명하면 계약 체결과 결제 준비를 함께 처리합니다.
create or replace function public.sign_contract(p_contract_id uuid)
returns public.contracts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_uid();
  v_contract public.contracts := app_private.lock_party_contract(p_contract_id);
  v_client_signed timestamptz := v_contract.client_signed_at;
  v_freelancer_signed timestamptz := v_contract.freelancer_signed_at;
  v_fee bigint;
begin
  if v_contract.status = 'signed' then
    return v_contract;
  end if;
  if v_contract.status <> 'signing' then
    raise exception '금액 합의 후에 서명할 수 있습니다.';
  end if;

  if v_uid = v_contract.client_id then
    v_client_signed := coalesce(v_client_signed, now());
  else
    v_freelancer_signed := coalesce(v_freelancer_signed, now());
  end if;
  update public.contracts
  set client_signed_at = v_client_signed,
      freelancer_signed_at = v_freelancer_signed,
      status = case when v_client_signed is not null and v_freelancer_signed is not null then 'signed' else 'signing' end
  where id = v_contract.id
  returning * into v_contract;

  if v_contract.status = 'signed' then
    v_fee := round(v_contract.amount * 0.1); -- 앱의 PLATFORM_FEE_RATE와 같은 값
    insert into public.payments (contract_id, payer_id, amount, fee_amount, payout_amount, order_id)
    values (v_contract.id, v_contract.client_id, v_contract.amount, v_fee, v_contract.amount - v_fee, 'order-' || gen_random_uuid());
    perform app_private.notify(
      v_contract.client_id, 'contract_signed', '계약이 체결되었습니다', '에스크로 결제를 진행해 주세요.', '/contracts/' || v_contract.id
    );
    perform app_private.notify(
      v_contract.freelancer_id, 'contract_signed', '계약이 체결되었습니다',
      '의뢰인 결제가 끝나면 작업을 시작할 수 있습니다.', '/contracts/' || v_contract.id
    );
  end if;
  return v_contract;
end;
$$;

-- [service_role] PG 승인을 확인한 서버와 웹훅이 호출합니다. 같은 결제로 여러 번 호출해도 결과가 같습니다.
create or replace function public.confirm_payment(p_order_id text, p_amount bigint, p_payment_key text)
returns public.payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contract public.contracts;
  v_payment public.payments;
begin
  select * into v_payment from public.payments where order_id = p_order_id;
  if v_payment.id is null then
    raise exception '결제 정보를 찾을 수 없습니다.';
  end if;
  v_contract := app_private.lock_contract(v_payment.contract_id);
  select * into v_payment from public.payments where id = v_payment.id for update;

  if v_payment.amount is distinct from p_amount then
    raise exception '결제 금액이 계약 금액과 일치하지 않습니다.';
  end if;
  if v_payment.status in ('paid', 'paid_out') and v_payment.payment_key = p_payment_key then
    return v_payment;
  end if;
  if v_payment.status not in ('ready', 'failed') or v_contract.status <> 'signed' then
    raise exception '결제할 수 있는 상태가 아닙니다.';
  end if;

  update public.payments set status = 'paid', payment_key = p_payment_key, paid_at = now()
  where id = v_payment.id
  returning * into v_payment;
  update public.projects set status = 'in_progress' where id = v_contract.project_id;
  perform app_private.notify(
    v_contract.freelancer_id, 'payment_completed', '에스크로 결제가 완료되었습니다', '작업을 시작해 주세요.', '/contracts/' || v_contract.id
  );
  return v_payment;
end;
$$;

-- [service_role] PG 취소를 마친 서버와 웹훅이 호출합니다.
create or replace function public.refund_payment(p_order_id text, p_reason text)
returns public.payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contract public.contracts;
  v_payment public.payments;
  v_reason text := coalesce(nullif(btrim(p_reason), ''), '에스크로 결제가 환불되었습니다.');
begin
  select * into v_payment from public.payments where order_id = p_order_id;
  if v_payment.id is null then
    raise exception '결제 정보를 찾을 수 없습니다.';
  end if;
  v_contract := app_private.lock_contract(v_payment.contract_id);
  select * into v_payment from public.payments where id = v_payment.id for update;

  if v_payment.status = 'refunded' then
    return v_payment;
  end if;
  if v_payment.status <> 'paid' then
    raise exception '에스크로 보관 중인 결제만 환불할 수 있습니다.';
  end if;

  update public.payments set status = 'refunded', refunded_at = now(), refund_reason = v_reason
  where id = v_payment.id
  returning * into v_payment;
  update public.contracts set status = 'cancelled' where id = v_contract.id;
  update public.projects set status = 'cancelled' where id = v_contract.project_id;
  perform app_private.notify(
    v_contract.freelancer_id, 'payment_refunded', '결제가 환불되었습니다', v_reason, '/contracts/' || v_contract.id
  );
  return v_payment;
end;
$$;

create or replace function public.request_delivery(p_contract_id uuid, p_note text, p_url text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_uid();
  v_contract public.contracts := app_private.lock_party_contract(p_contract_id);
  v_url text := nullif(btrim(p_url), '');
begin
  if v_uid <> v_contract.freelancer_id then
    raise exception '프리랜서만 납품할 수 있습니다.';
  end if;
  if coalesce(btrim(p_note), '') = '' then
    raise exception '납품 내용을 입력해 주세요.';
  end if;
  if v_url !~* '^https?://' then
    raise exception '결과물 URL은 http:// 또는 https://로 시작해야 합니다.';
  end if;
  update public.projects set status = 'delivered' where id = v_contract.project_id and status = 'in_progress';
  if not found then
    raise exception '작업 중인 계약만 납품할 수 있습니다.';
  end if;
  update public.contracts set delivery_note = btrim(p_note), delivery_url = v_url where id = v_contract.id;
  perform app_private.notify(
    v_contract.client_id, 'delivery_requested', '납품이 요청되었습니다', '결과물을 확인해 주세요.', '/contracts/' || v_contract.id
  );
end;
$$;

create or replace function public.approve_completion(p_contract_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_uid();
  v_contract public.contracts := app_private.lock_party_contract(p_contract_id);
begin
  if v_uid <> v_contract.client_id then
    raise exception '의뢰인만 완료 승인할 수 있습니다.';
  end if;
  update public.projects set status = 'completed' where id = v_contract.project_id and status = 'delivered';
  if not found then
    raise exception '납품 요청 후에만 완료 승인할 수 있습니다.';
  end if;
  update public.payments set status = 'paid_out', paid_out_at = now() where contract_id = v_contract.id and status = 'paid';
  if not found then
    raise exception '에스크로에 보관된 결제가 없습니다.';
  end if;
  perform app_private.notify(
    v_contract.freelancer_id, 'completion_approved', '프로젝트가 완료되었습니다',
    '수수료 차감 후 정산이 완료되었습니다.', '/contracts/' || v_contract.id
  );
  perform app_private.notify(
    party, 'review_requested', '상호 평가를 남겨 주세요', '프로젝트 리뷰를 작성할 수 있습니다.', '/reviews/new/' || v_contract.id
  )
  from unnest(array[v_contract.client_id, v_contract.freelancer_id]) as party;
end;
$$;

create or replace function public.create_review(p_contract_id uuid, p_rating integer, p_content text, p_tags text[])
returns public.reviews
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := app_private.require_uid();
  v_contract public.contracts := app_private.lock_party_contract(p_contract_id);
  v_review public.reviews;
begin
  if p_rating is null or p_rating not between 1 and 5 or coalesce(btrim(p_content), '') = '' then
    raise exception '별점과 리뷰 내용을 입력해 주세요.';
  end if;
  if exists (select 1 from public.reviews where contract_id = v_contract.id and reviewer_id = v_uid) then
    raise exception '리뷰는 한 번만 작성할 수 있습니다.';
  end if;
  insert into public.reviews (contract_id, project_id, reviewer_id, reviewee_id, rating, content, tags)
  values (
    v_contract.id, v_contract.project_id, v_uid,
    case when v_uid = v_contract.client_id then v_contract.freelancer_id else v_contract.client_id end,
    p_rating, btrim(p_content), coalesce(p_tags, '{}')
  )
  returning * into v_review;
  return v_review;
end;
$$;

-- [service_role] 아직 임베딩이 없거나 다른 모델로 만든 행을 돌려줍니다.
create or replace function public.pending_embeddings(p_model text, p_limit integer)
returns table (kind text, id uuid, content text, content_hash text)
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  select t.kind, t.id, t.content, md5(t.content)
  from (
    select 'project' as kind, p.id, app_private.project_search_text(p) as content, p.created_at
    from public.projects p
    left join public.project_embeddings e on e.project_id = p.id and e.model = p_model
    where p.deleted_at is null and e.project_id is null
    union all
    select 'profile', p.id, app_private.profile_search_text(p), p.created_at
    from public.profiles p
    left join public.profile_embeddings e on e.profile_id = p.id and e.model = p_model
    where p.role = 'freelancer' and e.profile_id is null and (p.category is not null or p.skills <> '{}' or p.bio is not null)
  ) t
  order by t.created_at desc
  limit least(greatest(p_limit, 1), 500);
$$;

-- [service_role] 임베딩을 만드는 사이 내용이 바뀐 행은 해시가 달라 저장하지 않습니다.
-- FOR SHARE로 원본을 잠가, 동시에 수정 중이면 끝난 뒤의 내용으로 다시 비교합니다.
create or replace function public.save_embeddings(p_model text, p_rows jsonb)
returns void
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
begin
  insert into public.project_embeddings (project_id, model, embedding)
  select p.id, p_model, r.embedding::text::vector
  from jsonb_to_recordset(p_rows) as r(kind text, id uuid, content_hash text, embedding jsonb)
  join public.projects p on p.id = r.id
  where r.kind = 'project' and md5(app_private.project_search_text(p)) = r.content_hash
  for share of p
  on conflict (project_id) do update
  set model = excluded.model, embedding = excluded.embedding, created_at = now();

  insert into public.profile_embeddings (profile_id, model, embedding)
  select p.id, p_model, r.embedding::text::vector
  from jsonb_to_recordset(p_rows) as r(kind text, id uuid, content_hash text, embedding jsonb)
  join public.profiles p on p.id = r.id
  where r.kind = 'profile' and md5(app_private.profile_search_text(p)) = r.content_hash
  for share of p
  on conflict (profile_id) do update
  set model = excluded.model, embedding = excluded.embedding, created_at = now();
end;
$$;

-- [service_role] 코사인 유사도가 높은 순. 전체를 정확히 비교하므로 조건을 걸어도 결과가 빠지지 않습니다.
-- 수만 건까지는 이 방식으로 충분합니다. 그보다 커지면 HNSW 인덱스와 iterative scan을 검토하세요.
create or replace function public.match_projects(
  p_model text, p_embedding vector, p_limit integer, p_recruiting_only boolean default false, p_exclude_id uuid default null
)
returns table (id uuid, similarity double precision)
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  select p.id, 1 - (e.embedding <=> p_embedding)
  from public.project_embeddings e
  join public.projects p on p.id = e.project_id
  where e.model = p_model
    and p.deleted_at is null
    and p.id is distinct from p_exclude_id
    and (
      not p_recruiting_only
      or (p.status in ('scheduled', 'recruiting') and p.recruit_start_at <= now() and p.recruit_end_at > now())
    )
  order by e.embedding <=> p_embedding, p.id
  limit least(greatest(p_limit, 1), 200);
$$;

create or replace function public.match_freelancers(p_model text, p_embedding vector, p_limit integer)
returns table (id uuid, similarity double precision)
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  select p.id, 1 - (e.embedding <=> p_embedding)
  from public.profile_embeddings e
  join public.profiles p on p.id = e.profile_id
  where e.model = p_model and p.role = 'freelancer'
  order by e.embedding <=> p_embedding, p.id
  limit least(greatest(p_limit, 1), 200);
$$;

-- ---------------------------------------------------------------------------
-- 7. 권한과 RLS
-- ---------------------------------------------------------------------------

-- Supabase는 public 스키마의 모든 권한을 API 역할에 기본 부여합니다. 모두 회수하고 필요한 것만 줍니다.
revoke all on
  public.profiles, public.projects, public.applications, public.bookmarks, public.notifications,
  public.contracts, public.payments, public.reviews, public.ai_estimates,
  public.project_embeddings, public.profile_embeddings, public.contract_documents
from public, anon, authenticated;

grant all on
  public.profiles, public.projects, public.applications, public.bookmarks, public.notifications,
  public.contracts, public.payments, public.reviews, public.ai_estimates,
  public.project_embeddings, public.profile_embeddings, public.contract_documents
to service_role;

-- email은 빠져 있습니다. 그래서 profiles에는 select=* 를 쓸 수 없습니다.
grant select (
  id, role, name, avatar_url, bio, company_name, business_field, website, category, skills,
  career_years, hourly_rate, portfolio_url, created_at, updated_at
) on public.profiles to anon, authenticated;
grant update (
  role, name, avatar_url, bio, company_name, business_field, website, category, skills,
  career_years, hourly_rate, portfolio_url
) on public.profiles to authenticated;

grant select on public.projects, public.reviews to anon, authenticated;
grant insert (client_id, title, description, category, skills, budget, duration_days, recruit_start_at, recruit_end_at, status)
  on public.projects to authenticated;
grant update (title, description, category, skills, budget, duration_days, recruit_start_at, recruit_end_at)
  on public.projects to authenticated;

grant select on public.applications, public.contracts, public.payments, public.notifications, public.contract_documents to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select, insert, delete on public.bookmarks to authenticated;
grant select, insert on public.ai_estimates to authenticated;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.applications enable row level security;
alter table public.bookmarks enable row level security;
alter table public.notifications enable row level security;
alter table public.contracts enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.ai_estimates enable row level security;
-- 정책을 두지 않아 API 역할은 읽을 수 없습니다. 서버가 RPC로만 씁니다.
alter table public.project_embeddings enable row level security;
alter table public.profile_embeddings enable row level security;
alter table public.contract_documents enable row level security;

-- 이전 버전 정책을 모두 지우고 다시 만듭니다. 남은 정책은 OR로 합쳐져 권한이 넓어지기 때문입니다.
do $$
declare
  r record;
begin
  for r in
    select tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in (
      'profiles', 'projects', 'applications', 'bookmarks', 'notifications', 'contracts', 'payments', 'reviews', 'ai_estimates',
      'contract_documents'
    )
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end;
$$;

-- (select auth.uid())로 감싸면 행마다가 아니라 쿼리당 한 번만 평가됩니다.
create policy profiles_select on public.profiles for select to anon, authenticated using (true);
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy projects_select on public.projects for select to anon, authenticated
  using (deleted_at is null or client_id = (select auth.uid()));
create policy projects_insert_own on public.projects for insert to authenticated
  with check (
    client_id = (select auth.uid())
    and status in ('scheduled', 'recruiting')
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'client')
  );
create policy projects_update_own on public.projects for update to authenticated
  using (client_id = (select auth.uid()) and deleted_at is null and status in ('scheduled', 'recruiting', 'closed'))
  with check (client_id = (select auth.uid()));

create policy applications_select_party on public.applications for select to authenticated
  using (
    freelancer_id = (select auth.uid())
    or project_id in (select id from public.projects where client_id = (select auth.uid()))
  );

create policy bookmarks_select_own on public.bookmarks for select to authenticated using (user_id = (select auth.uid()));
create policy bookmarks_delete_own on public.bookmarks for delete to authenticated using (user_id = (select auth.uid()));
create policy bookmarks_insert_own on public.bookmarks for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'freelancer')
  );

create policy notifications_select_own on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy notifications_update_own on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy contracts_select_party on public.contracts for select to authenticated
  using (client_id = (select auth.uid()) or freelancer_id = (select auth.uid()));

create policy contract_documents_select_party on public.contract_documents for select to authenticated
  using (
    contract_id in (
      select id from public.contracts
      where client_id = (select auth.uid()) or freelancer_id = (select auth.uid())
    )
  );

create policy payments_select_party on public.payments for select to authenticated
  using (
    payer_id = (select auth.uid())
    or contract_id in (select id from public.contracts where freelancer_id = (select auth.uid()))
  );

create policy reviews_select on public.reviews for select to anon, authenticated using (true);

create policy ai_estimates_select_own on public.ai_estimates for select to authenticated using (user_id = (select auth.uid()));
create policy ai_estimates_insert_own on public.ai_estimates for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (project_id is null or project_id in (select id from public.projects where client_id = (select auth.uid())))
  );

-- 함수 실행 권한
revoke all on all functions in schema app_private from public, anon, authenticated;
revoke all on function
  public.handle_new_user(), public.sync_project_lifecycle(), public.project_list_stats(uuid[]),
  public.close_project(uuid), public.cancel_project(uuid), public.delete_project(uuid),
  public.apply_to_project(uuid, text, bigint, integer), public.accept_application(uuid, bigint), public.reject_application(uuid),
  public.respond_contract_amount(uuid, boolean), public.counter_contract_amount(uuid, bigint),
  public.propose_contract_amount(uuid, bigint), public.sign_contract(uuid),
  public.confirm_payment(text, bigint, text), public.refund_payment(text, text),
  public.request_delivery(uuid, text, text), public.approve_completion(uuid),
  public.create_review(uuid, integer, text, text[]),
  public.pending_embeddings(text, integer), public.save_embeddings(text, jsonb),
  public.match_projects(text, vector, integer, boolean, uuid), public.match_freelancers(text, vector, integer)
from public, anon, authenticated;

grant execute on function public.sync_project_lifecycle(), public.project_list_stats(uuid[]) to anon, authenticated, service_role;
grant execute on function
  public.close_project(uuid), public.cancel_project(uuid), public.delete_project(uuid),
  public.apply_to_project(uuid, text, bigint, integer), public.accept_application(uuid, bigint), public.reject_application(uuid),
  public.respond_contract_amount(uuid, boolean), public.counter_contract_amount(uuid, bigint),
  public.propose_contract_amount(uuid, bigint), public.sign_contract(uuid),
  public.request_delivery(uuid, text, text), public.approve_completion(uuid),
  public.create_review(uuid, integer, text, text[])
to authenticated;
grant execute on function
  public.confirm_payment(text, bigint, text), public.refund_payment(text, text),
  public.pending_embeddings(text, integer), public.save_embeddings(text, jsonb),
  public.match_projects(text, vector, integer, boolean, uuid), public.match_freelancers(text, vector, integer)
to service_role;

-- ---------------------------------------------------------------------------
-- 8. Storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- 계약서 PDF는 공개하지 않습니다. 서버가 service_role로 올리고, 다운로드는 당사자 확인 후 앱이 합니다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contracts', 'contracts', false, 5242880, array['application/pdf', 'image/png'])
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists avatars_select_public on storage.objects;
create policy avatars_select_public on storage.objects for select using (bucket_id = 'avatars');
drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- 같은 경로에 다시 올리는 upsert에는 UPDATE 정책도 필요합니다.
drop policy if exists avatars_update_own on storage.objects;
create policy avatars_update_own on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;

-- PostgREST가 새 FK와 함수를 바로 인식하게 합니다.
notify pgrst, 'reload schema';
