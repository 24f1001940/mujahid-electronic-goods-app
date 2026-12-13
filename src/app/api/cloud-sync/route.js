// src/app/api/cloud-sync/route.js
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { getAdminSupabase } from '@/lib/server/supabase';

const TABLES = [
  ['meg_products', 'products', 'id'],
  ['meg_invoices', 'invoices', 'invoice_no'],
  ['meg_khata', 'khata', 'customer_phone'],
  ['meg_repairs', 'repairs', 'token_no'],
  ['meg_expenses', 'expenses', 'id'],
  ['meg_raw_materials', 'rawMaterials', 'id'],
  ['meg_orders', 'orders', 'order_no'],
  ['meg_repair_payments', 'repairPayments', 'id'],
  ['meg_qrs', 'qrs', 'id'],
  ['meg_stock_movements', 'stockMovements', 'id'],
  ['meg_khata_transactions', 'khataTransactions', 'id'],
  ['meg_audit_logs', 'auditLogs', 'id'],
  ['meg_customers', 'customers', 'phone'],
  ['meg_coupons', 'coupons', 'code'],
  ['meg_review_requests', 'reviewRequests', 'id'],
  ['meg_redeem_requests', 'redeemRequests', 'id'],
  ['meg_wallet_topups', 'walletTopups', 'id']
];

const MAX_BODY_BYTES = 4 * 1024 * 1024;
const MAX_ROWS_PER_TABLE = 5_000;
const NO_STORE = { 'Cache-Control': 'private, no-store' };

function failure(message, status) {
  return NextResponse.json({ success: false, error: message }, { status, headers: NO_STORE });
}

function validateSyncBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'Sync payload must be an object.';
  if (body.replaceCloud === true) return 'Cloud replacement is disabled until an atomic backup-and-restore flow is available.';
  for (const [_table, localKey, remoteKey] of TABLES) {
    const rows = body[localKey] ?? [];
    if (!Array.isArray(rows) || rows.length > MAX_ROWS_PER_TABLE) return `Invalid or oversized ${localKey} collection.`;
    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return `Invalid ${localKey} record.`;
      if (row[remoteKey] === undefined || row[remoteKey] === null) return `Missing key for a ${localKey} record.`;
      if (!row.payload || typeof row.payload !== 'object' || Array.isArray(row.payload)) return `Invalid payload for ${localKey}.`;
      if (row.updated_at !== undefined && !Number.isFinite(Date.parse(row.updated_at))) return `Invalid timestamp in ${localKey}.`;
      if (typeof row.payload.image === 'string' && row.payload.image.length > 350_000) return 'Product image exceeds the sync limit.';
    }
  }
  return null;
}

async function readJsonBody(request) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) throw new Error('Sync payload is too large.');
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) throw new Error('Sync payload is too large.');
  return JSON.parse(text);
}

export async function POST(request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return failure('Unauthorized', 401);
  }

  let body;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    return failure(error instanceof Error ? error.message : 'Invalid sync payload.', 400);
  }
  const validationError = validateSyncBody(body);
  if (validationError) return failure(validationError, 400);

  try {
    const supabase = getAdminSupabase();
    const result = {};
    for (const [table, localKey, remoteKey] of TABLES) {
      const rows = body[localKey] ?? [];
      const { data: remoteRows, error: readError } = await supabase
        .from(table)
        .select(`${remoteKey}, payload`);
      if (readError) throw readError;

      const remoteByKey = new Map((remoteRows || []).map((row) => [String(row[remoteKey]), row]));
      const rowsToUpsert = rows.filter((row) => {
        const remote = remoteByKey.get(String(row[remoteKey]));
        if (!remote) return true;
        const incomingTime = Date.parse(row.payload.updatedAt || row.payload.createdAt || row.updated_at || '');
        const remoteTime = Date.parse(remote.payload?.updatedAt || remote.payload?.createdAt || remote.updated_at || '');
        return !Number.isFinite(remoteTime) || (Number.isFinite(incomingTime) && incomingTime > remoteTime);
      });

      if (rowsToUpsert.length > 0) {
        const { error: upsertError } = await supabase.from(table).upsert(rowsToUpsert);
        if (upsertError) throw upsertError;
      }

      const { data: syncedRows, error: selectError } = await supabase.from(table).select('payload');
      if (selectError) throw selectError;
      result[localKey] = syncedRows?.map((row) => row.payload) || [];
    }

    result.syncedAt = new Date().toISOString();
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (error) {
    console.error('Cloud sync failed:', error instanceof Error ? error.message : 'unknown error');
    return failure('Cloud sync failed. No sync success was recorded.', 503);
  }
}