import 'server-only';
import { Client } from 'pg';
import { getAdminBootstrapData } from './defaultData.js';
import { ALL_MEG_TABLES, getAdminSupabase } from './supabase.js';

const SCHEMA_SQL = `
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

NOTIFY pgrst, 'reload schema';
`;

let schemaEnsurePromise = null;

function getPostgresConnectionString() {
  const raw = (process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL || '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    parsed.searchParams.delete('sslmode');
    return parsed.toString();
  } catch {
    return raw;
  }
}

export function isPostgresConfigured() {
  return Boolean(getPostgresConnectionString());
}

export function isMissingTableError(errorOrMessage) {
  const msg = typeof errorOrMessage === 'string'
    ? errorOrMessage
    : `${errorOrMessage?.code || ''} ${errorOrMessage?.message || ''}`;
  return (
    msg.includes('PGRST205') ||
    msg.includes('42P01') ||
    msg.includes('Could not find the table') ||
    msg.includes('does not exist')
  );
}

async function runSql(sql) {
  const connectionString = getPostgresConnectionString();
  if (!connectionString) {
    throw new Error('POSTGRES_URL is not configured on the server.');
  }
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10_000
  });
  await client.connect();
  try {
    await client.query(sql);
  } finally {
    await client.end().catch(() => {});
  }
  // Brief pause so PostgREST picks up NOTIFY pgrst, 'reload schema'
  await new Promise((resolve) => setTimeout(resolve, 250));
}

export async function ensureMegSchema() {
  if (!isPostgresConfigured()) return false;
  if (!schemaEnsurePromise) {
    schemaEnsurePromise = runSql(SCHEMA_SQL).finally(() => {
      schemaEnsurePromise = null;
    });
  }
  await schemaEnsurePromise;
  return true;
}

export async function seedCloudStarterData() {
  const supabase = getAdminSupabase();
  const starter = getAdminBootstrapData();
  const now = new Date().toISOString();

  const productRows = starter.products.map((p) => ({
    id: p.id,
    payload: { ...p, isDeleted: false, updatedAt: now, syncStatus: 'SYNCED' },
    updated_at: now
  }));
  const qrRows = starter.qrs.map((q) => ({
    id: q.id,
    payload: { ...q, isDeleted: false, updatedAt: now },
    updated_at: now
  }));
  const rawRows = starter.rawMaterials.map((rm) => ({
    id: rm.id,
    payload: { ...rm, isDeleted: false, updatedAt: now },
    updated_at: now
  }));
  const couponRows = [
    {
      code: 'DAWAT10',
      payload: { id: 1, code: 'DAWAT10', type: 'PERCENT', value: 10, minOrder: 500, active: true, isDeleted: false, updatedAt: now },
      updated_at: now
    },
    {
      code: 'WELCOME50',
      payload: { id: 2, code: 'WELCOME50', type: 'FLAT', value: 50, minOrder: 300, active: true, isDeleted: false, updatedAt: now },
      updated_at: now
    }
  ];

  const results = await Promise.all([
    supabase.from('meg_products').upsert(productRows),
    supabase.from('meg_qrs').upsert(qrRows),
    supabase.from('meg_raw_materials').upsert(rawRows),
    supabase.from('meg_coupons').upsert(couponRows)
  ]);

  for (const res of results) {
    if (res.error) throw new Error(res.error.message);
  }
}

export async function resetAndSeedMegDatabase({ seedDefaults = true } = {}) {
  const dropSql = `DROP TABLE IF EXISTS ${ALL_MEG_TABLES.join(', ')} CASCADE;`;
  await runSql(`${dropSql}\n${SCHEMA_SQL}`);
  if (seedDefaults) {
    await seedCloudStarterData();
  }
  return {
    reset: true,
    seeded: seedDefaults,
    tables: ALL_MEG_TABLES.length
  };
}
