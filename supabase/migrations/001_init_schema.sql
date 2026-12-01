-- ============================================================
-- TastePass — 001_init_schema.sql
-- Master schema: tables, indexes, triggers, Row Level Security
-- Person 3 — Backend, Integration & Deployment Lead
-- ============================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ============================================================
-- USERS (profile row linked to Supabase auth)
-- ============================================================
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  shopping_personality text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- USER PREFERENCES (Shopping DNA — single source of truth)
-- ============================================================
create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  category text not null check (category in (
    'Style', 'Colour', 'Budget', 'Quality', 'Functionality', 'Shopping Behaviour'
  )),
  preference_key text not null,
  value text not null,
  preference_type text not null default 'explicit' check (preference_type in ('explicit', 'inferred')),
  source text not null default 'onboarding',
  confidence numeric(3, 2) not null default 1.00 check (confidence >= 0 and confidence <= 1),
  priority_weight numeric(3, 2) not null default 0.50 check (priority_weight >= 0 and priority_weight <= 1),
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category, preference_key)
);

create index if not exists idx_user_preferences_user on public.user_preferences(user_id);

-- ============================================================
-- PRODUCTS (shared data model across both marketplaces)
-- ============================================================
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  marketplace text not null check (marketplace in ('Marketplace A', 'Marketplace B')),
  title text not null,
  brand text not null,
  price numeric(10, 2) not null check (price >= 0),
  currency text not null default 'MYR',
  style text,
  colour text,
  size text,
  weight_grams integer,              -- nullable: unknown weight must be excluded from scoring, not counted as a match
  material text,
  capacity_liters numeric(5, 1),     -- nullable
  durability_rating text,            -- nullable
  features jsonb not null default '[]'::jsonb,
  intended_usage text,
  image_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_products_marketplace on public.products(marketplace);

-- ============================================================
-- BEHAVIOUR EVENTS (feedback & interaction log)
-- ============================================================
create table if not exists public.behaviour_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  marketplace text,
  event_type text not null check (event_type in ('view', 'save', 'feedback', 'compare')),
  feedback_tag text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_behaviour_events_user on public.behaviour_events(user_id);
create index if not exists idx_behaviour_events_product on public.behaviour_events(product_id);

-- ============================================================
-- RECOMMENDATIONS (deterministic match results cache)
-- ============================================================
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  match_score integer not null check (match_score >= 0 and match_score <= 100),
  breakdown jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_recommendations_user on public.recommendations(user_id);

-- ============================================================
-- CONVERSATIONS & MESSAGES (TasteBuddy chat history)
-- ============================================================
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  product_context_id uuid references public.products(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_conversation_messages_conversation on public.conversation_messages(conversation_id);

-- ============================================================
-- WORLD STATE (cosmetic 3D state only — NEVER replaces Shopping DNA)
-- ============================================================
create table if not exists public.world_state (
  user_id uuid primary key references public.users(id) on delete cascade,
  current_world text not null default 'Home Island',
  unlocked_objects jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- ============================================================
-- TRIGGER: auto-create profile + world state rows for each new auth user
-- (covers anonymous demo users created via signInAnonymously)
-- ============================================================
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, null),
    coalesce(new.raw_user_meta_data->>'display_name', 'Shopper')
  )
  on conflict (id) do nothing;

  insert into public.world_state (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- updated_at auto-touch
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_preferences_touch on public.user_preferences;
create trigger trg_user_preferences_touch
  before update on public.user_preferences
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_recommendations_touch on public.recommendations;
create trigger trg_recommendations_touch
  before update on public.recommendations
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_world_state_touch on public.world_state;
create trigger trg_world_state_touch
  before update on public.world_state
  for each row execute function public.touch_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.users enable row level security;
alter table public.user_preferences enable row level security;
alter table public.products enable row level security;
alter table public.behaviour_events enable row level security;
alter table public.recommendations enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.world_state enable row level security;

-- users: each user sees/edits only their own profile
create policy "users_select_own" on public.users
  for select using (auth.uid() = id);
create policy "users_update_own" on public.users
  for update using (auth.uid() = id);

-- user_preferences: strictly per-user Shopping DNA
create policy "user_preferences_select_own" on public.user_preferences
  for select using (auth.uid() = user_id);
create policy "user_preferences_insert_own" on public.user_preferences
  for insert with check (auth.uid() = user_id);
create policy "user_preferences_update_own" on public.user_preferences
  for update using (auth.uid() = user_id);
create policy "user_preferences_delete_own" on public.user_preferences
  for delete using (auth.uid() = user_id);

-- products: public read-only catalogue (seeded by us)
create policy "products_public_select" on public.products
  for select using (true);

-- behaviour_events: per-user
create policy "behaviour_events_select_own" on public.behaviour_events
  for select using (auth.uid() = user_id);
create policy "behaviour_events_insert_own" on public.behaviour_events
  for insert with check (auth.uid() = user_id);

-- recommendations: per-user
create policy "recommendations_select_own" on public.recommendations
  for select using (auth.uid() = user_id);
create policy "recommendations_insert_own" on public.recommendations
  for insert with check (auth.uid() = user_id);
create policy "recommendations_update_own" on public.recommendations
  for update using (auth.uid() = user_id);

-- conversations: per-user
create policy "conversations_select_own" on public.conversations
  for select using (auth.uid() = user_id);
create policy "conversations_insert_own" on public.conversations
  for insert with check (auth.uid() = user_id);
create policy "conversations_delete_own" on public.conversations
  for delete using (auth.uid() = user_id);

-- conversation_messages: per-user (both read and write)
create policy "conversation_messages_select_own" on public.conversation_messages
  for select using (auth.uid() = user_id);
create policy "conversation_messages_insert_own" on public.conversation_messages
  for insert with check (auth.uid() = user_id);

-- world_state: per-user cosmetic state
create policy "world_state_select_own" on public.world_state
  for select using (auth.uid() = user_id);
create policy "world_state_insert_own" on public.world_state
  for insert with check (auth.uid() = user_id);
create policy "world_state_update_own" on public.world_state
  for update using (auth.uid() = user_id);
