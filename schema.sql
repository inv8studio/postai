-- =============================================
--  PostAI — Supabase Schema
--  Paste this into: Supabase → SQL Editor → Run
-- =============================================

-- ── USERS ──────────────────────────────────
create table if not exists public.users (
  id              uuid primary key default gen_random_uuid(),
  email           text unique not null,
  biz_name        text,
  tagline         text,
  category        text,
  tone            text default 'Friendly',
  logo_url        text,
  color_primary   text default '#2563eb',
  color_secondary text default '#facc15',
  language        text default 'Filipino',
  credits         integer not null default 5,
  referral_code   text unique default substr(md5(random()::text), 1, 8),
  referred_by     text,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- ── POSTS ──────────────────────────────────
create table if not exists public.posts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references public.users(id) on delete cascade,
  theme         text,
  theme_icon    text,
  caption       text,
  headline      text,
  subtext       text,
  language      text default 'Filipino',
  page_name     text,
  scheduled_for text,
  status        text default 'upcoming',
  created_at    timestamptz default now()
);

-- ── REFERRALS ──────────────────────────────
create table if not exists public.referrals (
  id            uuid primary key default gen_random_uuid(),
  referrer_id   uuid references public.users(id) on delete cascade,
  referred_id   uuid references public.users(id) on delete set null,
  referred_name text,
  topped_up     boolean default false,
  topped_up_at  timestamptz,
  signed_up_at  timestamptz default now()
);

-- ── REFERRAL EVENTS ────────────────────────
create table if not exists public.referral_events (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references public.users(id) on delete cascade,
  event_type     text not null,
  credits_earned integer not null default 5,
  referred_name  text,
  note           text,
  created_at     timestamptz default now()
);

-- ── ROW LEVEL SECURITY ─────────────────────
alter table public.users            enable row level security;
alter table public.posts            enable row level security;
alter table public.referrals        enable row level security;
alter table public.referral_events  enable row level security;

create policy "public_all_users"           on public.users           for all using (true) with check (true);
create policy "public_all_posts"           on public.posts           for all using (true) with check (true);
create policy "public_all_referrals"       on public.referrals       for all using (true) with check (true);
create policy "public_all_ref_events"      on public.referral_events for all using (true) with check (true);

-- ── AUTO-UPDATE updated_at ─────────────────
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger on_users_updated
  before update on public.users
  for each row execute procedure public.handle_updated_at();

-- ── INDEXES ────────────────────────────────
create index if not exists idx_posts_user       on public.posts(user_id);
create index if not exists idx_ref_referrer     on public.referrals(referrer_id);
create index if not exists idx_ref_events_user  on public.referral_events(user_id);
create index if not exists idx_users_email      on public.users(email);
create index if not exists idx_users_ref_code   on public.users(referral_code);
