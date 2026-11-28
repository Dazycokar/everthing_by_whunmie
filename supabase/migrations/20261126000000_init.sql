-- Everything by Whunmie: initial schema.
--
-- Safe to run more than once. Apply it with `npm run db:migrate`, or paste it into the
-- Supabase dashboard (SQL Editor) and press Run. The app connects with the database owner
-- role, so these tables are only reachable through the app's server code.

-- ---------------------------------------------------------------------------
-- Accounts
-- ---------------------------------------------------------------------------
create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null,
  phone         text not null default '',
  address       text not null default '',
  password_hash text not null,
  role          text not null check (role in ('client', 'admin')),
  created_at    timestamptz not null default now()
);
-- One account per email address, whatever the capital letters.
create unique index if not exists users_email_lower_key on users (lower(email));

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table if not exists products (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  category    text not null check (category in ('kitchen', 'appliances', 'decor')),
  description text not null default '',
  price       integer not null check (price > 0),        -- whole naira
  stock       integer not null check (stock >= 0),
  tone        text not null check (tone in ('glaze', 'deep', 'marigold', 'porcelain', 'sky')),
  icon        text not null default 'vase',
  image       text,                                      -- stored file name, see Storage
  featured    boolean not null default false,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists products_shop_idx on products (category, name) where active;

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create sequence if not exists order_number_seq start 1001;

create table if not exists orders (
  id                   uuid primary key default gen_random_uuid(),
  number               text not null unique default ('EW-' || nextval('order_number_seq')),
  user_id              uuid not null references users (id) on delete restrict,
  subtotal             integer not null check (subtotal >= 0),
  delivery_fee         integer not null check (delivery_fee >= 0),
  total                integer not null check (total >= 0),
  status               text not null default 'pending'
                         check (status in ('pending', 'accepted', 'out_for_delivery', 'delivered', 'declined', 'cancelled')),
  payment_status       text not null default 'unpaid'
                         check (payment_status in ('unpaid', 'submitted', 'approved', 'rejected')),
  payment_sender_name  text,
  payment_receipt      text,
  payment_submitted_at timestamptz,
  payment_approved_at  timestamptz,
  payment_note         text,                             -- reason shown to the client when a payment is rejected
  delivery             jsonb not null,                   -- { name, phone, address, city, notes }
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index if not exists orders_user_idx on orders (user_id, created_at desc);
create index if not exists orders_attention_idx on orders (created_at)
  where status not in ('declined', 'cancelled') and (status = 'pending' or payment_status = 'submitted');
create index if not exists orders_receipt_idx on orders (payment_receipt) where payment_receipt is not null;

create table if not exists order_items (
  order_id   uuid not null references orders (id) on delete cascade,
  line_no    integer not null,
  product_id uuid not null references products (id) on delete restrict,
  name       text not null,                              -- name and price as they were when ordered
  price      integer not null check (price >= 0),
  qty        integer not null check (qty between 1 and 20),
  primary key (order_id, line_no)
);
create index if not exists order_items_product_idx on order_items (product_id);

create table if not exists order_events (
  id       bigint generated always as identity primary key,
  order_id uuid not null references orders (id) on delete cascade,
  at       timestamptz not null default now(),
  text     text not null
);
create index if not exists order_events_order_idx on order_events (order_id, at);

-- ---------------------------------------------------------------------------
-- Chat
-- ---------------------------------------------------------------------------
create table if not exists messages (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references users (id) on delete cascade,  -- the client whose conversation this is
  sender         text not null check (sender in ('client', 'admin')),
  body           text not null default '',
  attachment     jsonb,                                  -- { name, originalName, kind, size }
  auto           boolean not null default false,         -- true for the automatic away reply
  created_at     timestamptz not null default now(),
  read_by_admin  boolean not null default false,
  read_by_client boolean not null default false,
  check (body <> '' or attachment is not null)
);
create index if not exists messages_thread_idx on messages (user_id, created_at);
create index if not exists messages_unread_admin_idx on messages (user_id) where sender = 'client' and not read_by_admin;
create index if not exists messages_unread_client_idx on messages (user_id) where sender = 'admin' and not read_by_client;
create index if not exists messages_attachment_idx on messages ((attachment ->> 'name')) where attachment is not null;

-- ---------------------------------------------------------------------------
-- Store settings (a single row) and login throttling
-- ---------------------------------------------------------------------------
create table if not exists settings (
  id              integer primary key default 1 check (id = 1),
  store_name      text not null,
  bank_name       text not null,
  account_name    text not null,
  account_number  text not null,
  delivery_fee    integer not null check (delivery_fee >= 0),
  phone           text not null default '',
  chat            jsonb not null default '{}'::jsonb,    -- away message, opening hours, "I'm away" switch
  admin_last_seen timestamptz                            -- when the admin area was last open
);

insert into settings (id, store_name, bank_name, account_name, account_number, delivery_fee, phone)
values (1, 'Everything by Whunmie', 'Your bank name', 'Everything by Whunmie', '0000000000', 3000, '')
on conflict (id) do nothing;

create table if not exists login_attempts (
  key      text primary key,
  count    integer not null default 1,
  first_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Security: row level security on, with no policies.
--
-- Supabase exposes every table in the "public" schema through its Data API to anyone who
-- holds the project's public (anon / publishable) key. With RLS on and no policies, that
-- key can read and write nothing here. The app itself connects as the database owner,
-- which is not affected by RLS. Access is also revoked from the API roles where they exist.
-- ---------------------------------------------------------------------------
alter table users          enable row level security;
alter table products       enable row level security;
alter table orders         enable row level security;
alter table order_items    enable row level security;
alter table order_events   enable row level security;
alter table messages       enable row level security;
alter table settings       enable row level security;
alter table login_attempts enable row level security;

do $$
declare
  t text;
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    foreach t in array array['users', 'products', 'orders', 'order_items', 'order_events', 'messages', 'settings', 'login_attempts'] loop
      execute format('revoke all on table public.%I from anon, authenticated', t);
    end loop;
    revoke all on sequence public.order_number_seq from anon, authenticated;
  end if;
end $$;
