create table users (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique check (phone ~ '^\+254[17][0-9]{8}$'),
  name text,
  status text not null default 'active' check (status in ('active', 'suspended')),
  location_consent_at timestamptz,
  created_at timestamptz not null default now()
);

create table login_codes (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  code_hash text not null,
  ip text not null,
  attempts int not null default 0,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index login_codes_phone on login_codes (phone, created_at desc);
create index login_codes_ip on login_codes (ip, created_at desc);
create index login_codes_created on login_codes (created_at);

-- Only a hash of the cookie is stored, so a leaked table cannot be used to log in.
create table sessions (
  token_hash text primary key,
  user_id uuid not null references users (id) on delete cascade,
  location_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index sessions_user on sessions (user_id);

create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  label text not null,
  area text not null,
  landmark text not null,
  lat double precision,
  lng double precision,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  check ((lat is null) = (lng is null))
);
create index addresses_user on addresses (user_id);
create unique index addresses_one_default on addresses (user_id) where is_default;

-- Everyone can shop and ride. These are the extra things a person can be.
create table user_roles (
  user_id uuid not null references users (id) on delete cascade,
  role text not null check (role in (
    'seller', 'rider', 'bar', 'distributor', 'influencer',
    'admin_owner', 'admin_safety', 'admin_shop', 'admin_money')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  note text not null default '',
  decided_by uuid references users (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);
create index user_roles_status on user_roles (status, role);

create table audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references users (id) on delete set null,
  actor_name text not null,
  action text not null,
  created_at timestamptz not null default now()
);

-- Supabase exposes public tables through its own API. The app talks to Postgres directly, so close that door.
alter table users enable row level security;
alter table login_codes enable row level security;
alter table sessions enable row level security;
alter table addresses enable row level security;
alter table user_roles enable row level security;
alter table audit_log enable row level security;
