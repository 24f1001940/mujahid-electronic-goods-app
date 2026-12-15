-- Complete schema for Mujahid Electronic Goods (All 17 Sync Tables)
-- Run this in Supabase SQL Editor

create table if not exists meg_products (
  id bigint primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_invoices (
  invoice_no text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_khata (
  customer_phone text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_repairs (
  token_no text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_expenses (
  id bigint primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_raw_materials (
  id bigint primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_orders (
  order_no text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_repair_payments (
  id bigint primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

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

create table if not exists meg_customers (
  phone text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_coupons (
  code text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_review_requests (
  id bigint primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_redeem_requests (
  id bigint primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists meg_wallet_topups (
  id bigint primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

-- System metadata only; invalidates old local caches after a global data reset.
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
alter table meg_customers enable row level security;
alter table meg_coupons enable row level security;
alter table meg_review_requests enable row level security;
alter table meg_redeem_requests enable row level security;
alter table meg_wallet_topups enable row level security;
alter table meg_sync_control enable row level security;
