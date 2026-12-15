import 'server-only';
import { createClient } from '@supabase/supabase-js';

export const ALL_MEG_TABLES = [
  'meg_products',
  'meg_invoices',
  'meg_khata',
  'meg_repairs',
  'meg_expenses',
  'meg_raw_materials',
  'meg_orders',
  'meg_repair_payments',
  'meg_qrs',
  'meg_stock_movements',
  'meg_khata_transactions',
  'meg_audit_logs',
  'meg_customers',
  'meg_coupons',
  'meg_review_requests',
  'meg_redeem_requests',
  'meg_wallet_topups'
];

let adminClient;
let cachedConfigKey = '';

function resolveSupabaseCredentials() {
  // Prefer Vercel Supabase Integration vars (SUPABASE_URL + SUPABASE_SECRET_KEY) when both are present,
  // falling back to manual NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
    return {
      url: process.env.SUPABASE_URL.trim(),
      key: process.env.SUPABASE_SECRET_KEY.trim()
    };
  }
  return {
    url: (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').trim(),
    key: (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '').trim()
  };
}

export function isSharedDatabaseConfigured() {
  const { url, key } = resolveSupabaseCredentials();
  return Boolean(url && key);
}

export function getSupabaseHost() {
  const { url } = resolveSupabaseCredentials();
  if (!url) return null;
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

export function getAdminSupabase() {
  const { url, key } = resolveSupabaseCredentials();
  if (!url || !key) {
    throw new Error('Shared database access is not configured on the server.');
  }
  const nextConfigKey = `${url}::${key.slice(0, 12)}`;
  if (!adminClient || cachedConfigKey !== nextConfigKey) {
    adminClient = createClient(url, key, { auth: { persistSession: false } });
    cachedConfigKey = nextConfigKey;
  }
  return adminClient;
}

export async function checkSupabaseSchema() {
  if (!isSharedDatabaseConfigured()) {
    return {
      configured: false,
      host: null,
      ready: false,
      missingTables: [...ALL_MEG_TABLES, 'meg_sync_control'],
      tables: {},
      syncControl: { ok: false, count: 0, error: 'Supabase is not configured.' }
    };
  }
  const supabase = getAdminSupabase();
  const [entries, controlResult] = await Promise.all([
    ALL_MEG_TABLES.map(async (table) => {
      const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
      return [
        table,
        error
          ? { ok: false, count: 0, error: error.message }
          : { ok: true, count: count ?? 0 }
      ];
    }),
    supabase.from('meg_sync_control').select('*', { count: 'exact', head: true })
  ]);
  const tables = Object.fromEntries(entries);
  const missingTables = entries.filter(([, status]) => !status.ok).map(([name]) => name);
  const syncControl = controlResult.error
    ? { ok: false, count: 0, error: controlResult.error.message }
    : { ok: true, count: controlResult.count ?? 0 };
  if (!syncControl.ok) missingTables.push('meg_sync_control');
  return {
    configured: true,
    host: getSupabaseHost(),
    ready: missingTables.length === 0,
    missingTables,
    tables,
    syncControl
  };
}
