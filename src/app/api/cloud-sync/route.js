// src/app/api/cloud-sync/route.js
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { getAdminSupabase, isSharedDatabaseConfigured } from '@/lib/server/supabase';
import { ensureMegSchema, getCloudSyncState, isMissingTableError, isPostgresConfigured } from '@/lib/server/schemaManager';
import { hashCustomerPassword, isCustomerPasswordHash } from '@/lib/customerPassword';
import { isStaleSyncEpoch, normalizeSyncEpoch } from '@/lib/syncEpoch';

const SEED_EPOCH_MS = Date.parse('1970-01-01T00:00:00.000Z');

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

function parseTimeMs(row) {
  const raw = row?.payload?.updatedAt || row?.payload?.createdAtIso || row?.updated_at || row?.payload?.createdAt || '';
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : SEED_EPOCH_MS;
}

async function sanitizeCustomerRow(row) {
  const payload = { ...row.payload };
  let changed = false;
  if (typeof payload.password === 'string' && payload.password) {
    if (!isCustomerPasswordHash(payload.passwordHash)) {
      payload.passwordHash = await hashCustomerPassword(payload.password);
    }
    delete payload.password;
    changed = true;
  } else if (Object.hasOwn(payload, 'password')) {
    delete payload.password;
    changed = true;
  }
  if (payload.passwordHash && !isCustomerPasswordHash(payload.passwordHash)) {
    delete payload.passwordHash;
    changed = true;
  }
  if (changed) {
    const updatedAt = new Date().toISOString();
    payload.updatedAt = updatedAt;
    return { row: { ...row, payload, updated_at: updatedAt }, changed: true };
  }
  return { row: { ...row, payload }, changed: false };
}

async function syncEpochIsActive(expectedEpoch) {
  const state = await getCloudSyncState();
  return !state.resetting && state.epoch === expectedEpoch;
}

function validateSyncBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'Sync payload must be an object.';
  for (const [_table, localKey, remoteKey] of TABLES) {
    const rows = body[localKey] ?? [];
    if (!Array.isArray(rows) || rows.length > MAX_ROWS_PER_TABLE) return `Invalid or oversized ${localKey} collection.`;
    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return `Invalid ${localKey} record.`;
      if (row[remoteKey] === undefined || row[remoteKey] === null || row[remoteKey] === '') {
        return `Missing key for a ${localKey} record.`;
      }
      if (!row.payload || typeof row.payload !== 'object' || Array.isArray(row.payload)) return `Invalid payload for ${localKey}.`;
      if (typeof row.payload.image === 'string' && row.payload.image.length > 350_000) {
        return `Product image too large in ${localKey}.`;
      }
    }
  }
  return null;
}

async function readJsonBody(request) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) throw new Error('Sync payload is too large (> 4MB).');
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) throw new Error('Sync payload is too large (> 4MB).');
  return JSON.parse(text);
}

export async function POST(request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return failure('Unauthorized admin session.', 401);
  }

  if (!isSharedDatabaseConfigured()) {
    return failure('Supabase database environment variables are not configured on the server.', 503);
  }

  let body;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    return failure(error instanceof Error ? error.message : 'Invalid sync payload.', 400);
  }

  const validationError = validateSyncBody(body);
  if (validationError) return failure(validationError, 400);

  const requestedReplaceCloud = body.replaceCloud === true;

  try {
    const supabase = getAdminSupabase();
    const result = {};
    let schemaEnsured = false;
    const syncState = await getCloudSyncState();
    if (syncState.resetting) return failure('The shop database is resetting. Retry shortly.', 503);
    const cloudEpoch = syncState.epoch;
    const resetApplied = isStaleSyncEpoch(body.syncEpoch, cloudEpoch);
    const replaceCloud = requestedReplaceCloud && !resetApplied;

    for (const [table, localKey, remoteKey] of TABLES) {
      if (!(await syncEpochIsActive(cloudEpoch))) {
        return failure('The shop database reset while syncing. Retry shortly.', 503);
      }
      let rows = resetApplied ? [] : body[localKey] ?? [];
      if (table === 'meg_customers' && rows.length > 0) {
        rows = (await Promise.all(rows.map(sanitizeCustomerRow))).map((entry) => entry.row);
      }

      let { data: remoteRows, error: readError } = await supabase
        .from(table)
        .select(`${remoteKey}, payload, updated_at`);
      if (readError && !schemaEnsured && isMissingTableError(readError) && isPostgresConfigured()) {
        await ensureMegSchema();
        schemaEnsured = true;
        const retry = await supabase.from(table).select(`${remoteKey}, payload, updated_at`);
        remoteRows = retry.data;
        readError = retry.error;
      }
      if (readError) {
        throw new Error(`Table "${table}" read failed (run supabase/schema.sql in Supabase SQL Editor if missing): ${readError.message}`);
      }

      if (table === 'meg_customers' && (remoteRows || []).length > 0) {
        const normalizedRemote = await Promise.all(remoteRows.map(sanitizeCustomerRow));
        const migrationRows = normalizedRemote.filter((entry) => entry.changed).map((entry) => entry.row);
        if (migrationRows.length > 0) {
          if (!(await syncEpochIsActive(cloudEpoch))) {
            return failure('The shop database reset while syncing. Retry shortly.', 503);
          }
          const { error: migrationError } = await supabase.from(table).upsert(migrationRows);
          if (migrationError) throw new Error(`Customer password migration failed: ${migrationError.message}`);
        }
        remoteRows = normalizedRemote.map((entry) => entry.row);
      }

      if (replaceCloud) {
        const existingKeys = (remoteRows || []).map((r) => r[remoteKey]);
        if (existingKeys.length > 0) {
          if (!(await syncEpochIsActive(cloudEpoch))) {
            return failure('The shop database reset while syncing. Retry shortly.', 503);
          }
          const { error: delError } = await supabase.from(table).delete().in(remoteKey, existingKeys);
          if (delError) throw new Error(`Table "${table}" clear failed: ${delError.message}`);
        }
        if (rows.length > 0) {
          if (!(await syncEpochIsActive(cloudEpoch))) {
            return failure('The shop database reset while syncing. Retry shortly.', 503);
          }
          const { error: insError } = await supabase.from(table).upsert(rows);
          if (insError) throw new Error(`Table "${table}" restore failed: ${insError.message}`);
        }
      } else {
        const remoteByKey = new Map((remoteRows || []).map((row) => [String(row[remoteKey]), row]));
        const hasRemoteRecords = (remoteRows || []).length > 0;

        const rowsToUpsert = rows
          .filter((row) => {
            const incomingMs = parseTimeMs(row);
            const remote = remoteByKey.get(String(row[remoteKey]));

            // If cloud already has real data, never upload untouched 1970 local seed defaults
            if (!remote) {
              if (hasRemoteRecords && incomingMs <= SEED_EPOCH_MS) return false;
              return true;
            }

            const remoteMs = parseTimeMs(remote);
            return incomingMs > remoteMs;
          })
          .map((row) => {
            if (table === 'meg_customers' && !isCustomerPasswordHash(row.payload?.passwordHash)) {
              const remote = remoteByKey.get(String(row[remoteKey]));
              if (isCustomerPasswordHash(remote?.payload?.passwordHash)) {
                return { ...row, payload: { ...row.payload, passwordHash: remote.payload.passwordHash } };
              }
            }
            return row;
          });

        if (rowsToUpsert.length > 0) {
          if (!(await syncEpochIsActive(cloudEpoch))) {
            return failure('The shop database reset while syncing. Retry shortly.', 503);
          }
          const { error: upsertError } = await supabase.from(table).upsert(rowsToUpsert);
          if (upsertError) {
            throw new Error(`Table "${table}" upsert failed: ${upsertError.message}`);
          }
        }
      }

      const { data: syncedRows, error: selectError } = await supabase.from(table).select('payload');
      if (selectError) {
        throw new Error(`Table "${table}" select failed: ${selectError.message}`);
      }
      if (!(await syncEpochIsActive(cloudEpoch))) {
        return failure('The shop database reset while syncing. Retry shortly.', 503);
      }
      result[localKey] = (syncedRows || []).map((row) => {
        if (localKey !== 'customers') return row.payload;
        const payload = { ...row.payload };
        delete payload.password;
        return payload;
      });
    }

    result.syncedAt = new Date().toISOString();
    result.syncEpoch = normalizeSyncEpoch(cloudEpoch);
    result.resetApplied = resetApplied;
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown database error';
    console.error('Cloud sync failed:', msg);
    return failure(msg, 503);
  }
}
