import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createIdGenerator, generateId, getIstDateKey } from '../src/lib/db.js';
import { createAdminSession, verifyAdminCredentials, verifyAdminSession } from '../src/lib/auth.js';
import { PUBLIC_INITIAL_PRODUCTS } from '../src/lib/publicProducts.js';

test('getIstDateKey uses Asia/Kolkata midnight boundary', () => {
  // 2026-12-13 19:00 UTC is 2026-12-14 00:30 IST
  assert.equal(getIstDateKey(new Date('2026-12-13T19:00:00.000Z')), '2026-12-14');
  // 2026-12-13 18:00 UTC is 2026-12-13 23:30 IST
  assert.equal(getIstDateKey(new Date('2026-12-13T18:00:00.000Z')), '2026-12-13');
});

test('generateId produces safe integers compatible with PostgreSQL bigint', () => {
  const ids = new Set();
  for (let i = 0; i < 200; i += 1) {
    const id = generateId();
    assert.equal(Number.isSafeInteger(id), true);
    assert.ok(id > 0);
    ids.add(id);
  }
  assert.ok(ids.size > 1);
});

test('25 independent devices generate distinct IDs during simultaneous writes', () => {
  const originalNow = Date.now;
  Date.now = () => Date.parse('2026-12-15T12:00:00.000Z');
  try {
    const devices = Array.from({ length: 25 }, (_, deviceIndex) =>
      createIdGenerator(() => deviceIndex * 10_000 + 17)
    );
    const ids = devices.flatMap((generate) => Array.from({ length: 100 }, () => generate()));
    assert.equal(ids.length, 2_500);
    assert.equal(new Set(ids).size, 2_500);
    assert.ok(ids.every((id) => Number.isSafeInteger(id) && id > 0));
  } finally {
    Date.now = originalNow;
  }
});

test('admin session token creation and verification works and rejects tampering', () => {
  const prevEmail = process.env.ADMIN_EMAIL;
  const prevPass = process.env.ADMIN_PASSWORD;
  const prevSecret = process.env.AUTH_SECRET;
  try {
    process.env.ADMIN_EMAIL = 'owner@example.com';
    process.env.ADMIN_PASSWORD = 'test-password-123';
    process.env.AUTH_SECRET = 'super-secret-signing-key-for-tests-123456';

    assert.equal(verifyAdminCredentials('OWNER@example.com', 'test-password-123'), true);
    assert.equal(verifyAdminCredentials('owner@example.com', 'wrong'), false);

    const session = createAdminSession();
    assert.equal(verifyAdminSession(session.value), true);
    assert.equal(verifyAdminSession(`${session.value}tampered`), false);
    assert.equal(verifyAdminSession('admin.9999999999.invalidsig'), false);
  } finally {
    process.env.ADMIN_EMAIL = prevEmail;
    process.env.ADMIN_PASSWORD = prevPass;
    process.env.AUTH_SECRET = prevSecret;
  }
});

test('publicProducts never leak secret costPrice or minPrice', () => {
  for (const product of PUBLIC_INITIAL_PRODUCTS) {
    assert.equal('costPrice' in product, false);
    assert.equal('minPrice' in product, false);
    assert.ok(product.id > 0);
    assert.ok(product.displayPrice > 0);
  }
});

test('supabase/schema.sql defines all 17 sync tables with RLS enabled', () => {
  const schema = fs.readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  const expectedTables = [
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
  for (const table of expectedTables) {
    assert.ok(schema.includes(`create table if not exists ${table}`), `Missing create table for ${table}`);
    assert.ok(schema.includes(`alter table ${table} enable row level security`), `Missing RLS for ${table}`);
  }
  assert.ok(schema.includes('create table if not exists meg_sync_control'), 'Missing global reset control table');
  assert.ok(schema.includes('alter table meg_sync_control enable row level security'), 'Missing RLS for reset control table');
});
