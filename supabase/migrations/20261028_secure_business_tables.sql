-- Run after the original meg_* tables exist. No anon/authenticated policies are
-- added; the application uses its server-only service role after cookie auth.
create table if not exists meg_qrs (
  id bigint primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_stock_movements (
  id bigint primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_khata_transactions (
  id bigint primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_audit_logs (
  id bigint primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_sync_control (
  id text primary key,
  epoch bigint not null default 0,
  resetting boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table meg_sync_control add column if not exists resetting boolean not null default false;

create index if not exists meg_products_updated_at_idx on meg_products (updated_at);
create index if not exists meg_invoices_updated_at_idx on meg_invoices (updated_at);
create index if not exists meg_orders_updated_at_idx on meg_orders (updated_at);

alter table meg_products enable row level security;
alter table meg_invoices enable row level security;
alter table meg_khata enable row level security;
alter table meg_repairs enable row level security;
alter table meg_expenses enable row level security;
alter table meg_raw_materials enable row level security;
alter table meg_orders enable row level security;
alter table meg_repair_payments enable row level security;
alter table meg_qrs enable row level security;
alter table meg_stock_movements enable row level security;
alter table meg_khata_transactions enable row level security;
alter table meg_audit_logs enable row level security;
alter table meg_sync_control enable row level security;
