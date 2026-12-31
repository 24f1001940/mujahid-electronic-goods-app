// src/lib/db.js
import Dexie from 'dexie';
import { PUBLIC_INITIAL_PRODUCTS } from './publicProducts.js';
import { PRODUCT_IMAGE_FALLBACK } from './imageUtils.js';
import { hashCustomerPassword, isCustomerPasswordHash } from './customerPassword.js';
import { isStaleSyncEpoch, normalizeSyncEpoch } from './syncEpoch.js';

export const SEED_TIMESTAMP = '1970-01-01T00:00:00.000Z';

// IST (Asia/Kolkata) YYYY-MM-DD business date key so midnight totals match Delhi shop hours
export function getIstDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
}

function randomIdSuffix() {
  if (globalThis.crypto?.getRandomValues) {
    return globalThis.crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  }
  return Math.floor(Math.random() * 1_000_000);
}

// Each browser uses a random sequence start plus a monotonic per-second counter.
// This stays inside JS's safe integer range while reducing simultaneous-device collisions.
export function createIdGenerator(randomSuffix = randomIdSuffix) {
  let lastSecond = -1;
  let sequence = 0;
  return function nextId() {
    const currentSecond = Math.floor(Date.now() / 1000);
    if (currentSecond !== lastSecond) {
      lastSecond = currentSecond;
      sequence = randomSuffix() % 1_000_000;
    } else {
      sequence = (sequence + 1) % 1_000_000;
    }
    return currentSecond * 1_000_000 + sequence;
  };
}

const generateNumericId = createIdGenerator();

export function generateId() {
  return generateNumericId();
}

export const db = new Dexie('MujahidElectronicsDB_v3');

db.version(1).stores({
  products: '++id, name, category, itemType, syncStatus',
  invoices: '++id, invoiceNo, customerName, customerPhone, customerEmail, dateOnly, udhaarAmount, syncStatus',
  khata: '++id, customerPhone, customerName, customerEmail, totalUdhaar, updatedAt',
  repairs: '++id, tokenNo, customerPhone, status, syncStatus',
  expenses: '++id, title, amount, category, dateOnly, createdAt',
  qrs: '++id, name, upiId',
  rawMaterials: '++id, name, stock, unitCost, qtyPerKit'
});

db.version(2).stores({
  products: '++id, name, category, itemType, syncStatus, updatedAt, isActive',
  invoices: '++id, &invoiceNo, customerName, customerPhone, customerEmail, dateOnly, dateKey, udhaarAmount, syncStatus, updatedAt',
  khata: '++id, &customerPhone, customerName, customerEmail, totalUdhaar, updatedAt',
  repairs: '++id, &tokenNo, customerPhone, status, syncStatus, updatedAt',
  expenses: '++id, title, amount, category, dateOnly, dateKey, createdAt, updatedAt',
  qrs: '++id, name, upiId',
  rawMaterials: '++id, name, stock, unitCost, qtyPerKit, updatedAt',
  stockMovements: '++id, productId, type, referenceId, createdAt, syncStatus',
  khataTransactions: '++id, customerPhone, type, invoiceNo, createdAt, syncStatus',
  auditLogs: '++id, action, entityType, entityId, createdAt, syncStatus',
  orders: '++id, &orderNo, customerPhone, status, createdAt, updatedAt, syncStatus',
  repairPayments: '++id, tokenNo, type, createdAt, syncStatus'
});

db.version(3).stores({
  products: '++id, name, category, itemType, syncStatus, updatedAt, isActive',
  invoices: '++id, &invoiceNo, customerName, customerPhone, customerEmail, dateOnly, dateKey, udhaarAmount, syncStatus, updatedAt',
  khata: '++id, &customerPhone, customerName, customerEmail, totalUdhaar, updatedAt',
  repairs: '++id, &tokenNo, customerPhone, status, syncStatus, updatedAt',
  expenses: '++id, title, amount, category, dateOnly, dateKey, createdAt, updatedAt, syncStatus',
  qrs: '++id, name, upiId',
  rawMaterials: '++id, name, stock, unitCost, qtyPerKit, updatedAt',
  stockMovements: '++id, productId, type, referenceId, createdAt, syncStatus',
  khataTransactions: '++id, customerPhone, type, invoiceNo, createdAt, syncStatus',
  auditLogs: '++id, action, entityType, entityId, createdAt, syncStatus',
  orders: '++id, &orderNo, customerPhone, status, createdAt, updatedAt, syncStatus',
  repairPayments: '++id, tokenNo, type, createdAt, syncStatus'
});

db.version(4).stores({
  products: '++id, name, category, itemType, syncStatus, updatedAt, isActive',
  invoices: '++id, &invoiceNo, customerName, customerPhone, customerEmail, dateOnly, dateKey, udhaarAmount, syncStatus, updatedAt',
  khata: '++id, &customerPhone, customerName, customerEmail, totalUdhaar, updatedAt',
  repairs: '++id, &tokenNo, customerPhone, status, syncStatus, updatedAt',
  expenses: '++id, title, amount, category, dateOnly, dateKey, createdAt, updatedAt, syncStatus',
  qrs: '++id, name, upiId',
  rawMaterials: '++id, name, stock, unitCost, qtyPerKit, updatedAt',
  stockMovements: '++id, productId, type, referenceId, createdAt, syncStatus',
  khataTransactions: '++id, customerPhone, type, invoiceNo, createdAt, syncStatus',
  auditLogs: '++id, action, entityType, entityId, createdAt, syncStatus',
  orders: '++id, &orderNo, customerPhone, status, createdAt, updatedAt, syncStatus',
  repairPayments: '++id, tokenNo, type, createdAt, syncStatus',
  customers: '++id, &phone, email, name, walletBalance, createdAt, updatedAt',
  coupons: '++id, &code, type, value, minOrder, active, updatedAt',
  reviewRequests: '++id, customerPhone, reviewerName, status, createdAt, updatedAt',
  redeemRequests: '++id, customerPhone, upiId, amount, status, createdAt, updatedAt'
});

db.version(5).stores({
  products: '++id, name, category, itemType, syncStatus, updatedAt, isActive',
  invoices: '++id, &invoiceNo, customerName, customerPhone, customerEmail, dateOnly, dateKey, udhaarAmount, syncStatus, updatedAt',
  khata: '++id, &customerPhone, customerName, customerEmail, totalUdhaar, updatedAt',
  repairs: '++id, &tokenNo, customerPhone, status, syncStatus, updatedAt',
  expenses: '++id, title, amount, category, dateOnly, dateKey, createdAt, updatedAt, syncStatus',
  qrs: '++id, name, upiId',
  rawMaterials: '++id, name, stock, unitCost, qtyPerKit, updatedAt',
  stockMovements: '++id, productId, type, referenceId, createdAt, syncStatus',
  khataTransactions: '++id, customerPhone, type, invoiceNo, createdAt, syncStatus',
  auditLogs: '++id, action, entityType, entityId, createdAt, syncStatus',
  orders: '++id, &orderNo, customerPhone, status, createdAt, updatedAt, syncStatus',
  repairPayments: '++id, tokenNo, type, createdAt, syncStatus',
  customers: '++id, &phone, email, name, walletBalance, createdAt, updatedAt',
  coupons: '++id, &code, type, value, minOrder, active, updatedAt',
  reviewRequests: '++id, customerPhone, reviewerName, status, createdAt, updatedAt',
  redeemRequests: '++id, customerPhone, upiId, amount, status, createdAt, updatedAt',
  walletTopups: '++id, customerPhone, amount, utr, status, createdAt, updatedAt'
});

export const SHOP_CONFIG = {
  name: 'MUJAHID ELECTRONIC GOODS',
  brand: 'Original Electronics & Audio Systems',
  tagline: 'New Delhi',
  address: 'Shop No. 2, 165, Kanhaiya Market, Hazrat Nizamuddin, New Delhi - 110013',
  phones: ['+91 8802572514', '+91 8595431454'],
  primaryWhatsApp: '918802572514',
  defaultTestCustomer: {
    name: 'Test Customer',
    phone: '8802572514',
    email: 'pluakalu@gmail.com'
  }
};

function parseTimestampMs(row) {
  const raw = row?.updatedAt || row?.createdAtIso || row?.createdAt || '';
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

// Safely merge cloud rows into a Dexie table with a unique secondary key (&orderNo, &phone, etc.)
export async function safeMergeByUniqueKey(table, rows, uniqueField) {
  if (!Array.isArray(rows) || rows.length === 0) return;
  for (const row of rows) {
    if (!row || !row[uniqueField]) continue;
    const existing = await table.where(uniqueField).equals(row[uniqueField]).first();
    if (existing) {
      // Do not overwrite a newer local record with an older snapshot
      if (parseTimestampMs(existing) > parseTimestampMs(row)) continue;
      await table.put({ ...existing, ...row, id: existing.id });
    } else {
      const { id: _ignoreId, ...cleanRow } = row;
      await table.add(cleanRow);
    }
  }
}

// Authoritatively replace a unique-key table with cloud sync results so wipes and deletes stay identical across devices
export async function replaceTableByUniqueKey(table, rows, uniqueField) {
  if (!Array.isArray(rows)) return;
  const seen = new Set();
  const cleanRows = [];
  for (const row of rows) {
    if (!row || !row[uniqueField]) continue;
    const key = String(row[uniqueField]);
    if (seen.has(key)) continue;
    seen.add(key);
    const { id: _ignoreId, ...rest } = row;
    cleanRows.push(rest);
  }
  await table.clear();
  if (cleanRows.length > 0) {
    await table.bulkAdd(cleanRows);
  }
}

// Safely merge public Supabase data without erasing admin secret costPrice/minPrice or causing ConstraintErrors
export async function safeMergePublicData(pubData) {
  if (!pubData) return;

  const cloudEpoch = normalizeSyncEpoch(pubData.syncEpoch);
  const localEpoch = typeof window === 'undefined'
    ? 0
    : normalizeSyncEpoch(localStorage.getItem('meg_cloud_epoch'));
  const resetApplied = isStaleSyncEpoch(localEpoch, cloudEpoch);
  if (resetApplied && typeof window !== 'undefined') {
    await wipeEntireDatabaseClean();
    localStorage.removeItem('meg_customer_phone');
    localStorage.removeItem('meg_public_cart');
    localStorage.removeItem('meg_wishlist');
  }
  if (typeof window !== 'undefined' && cloudEpoch >= localEpoch) {
    localStorage.setItem('meg_cloud_epoch', String(cloudEpoch));
  }

  if (pubData.productsSynced && Array.isArray(pubData.products)) {
    // Filter out recently deleted IDs (60s tombstone window) so an in-flight GET never resurrects a just-deleted product!
    let recentlyDeleted = new Set();
    if (typeof window !== 'undefined') {
      try {
        const rawDel = JSON.parse(localStorage.getItem('meg_deleted_prod_ids') || '{}');
        const nowMs = Date.now();
        const pruned = {};
        for (const [k, ts] of Object.entries(rawDel)) {
          if (nowMs - Number(ts) < 60_000) {
            pruned[k] = ts;
            recentlyDeleted.add(Number(k));
          }
        }
        localStorage.setItem('meg_deleted_prod_ids', JSON.stringify(pruned));
      } catch {}
    }
    const existingProducts = await db.products.toArray();
    const existingMap = new Map(existingProducts.map((p) => [Number(p.id), p]));
    const incoming = pubData.products.filter((p) => p && p.id && !recentlyDeleted.has(Number(p.id)));
    const cloudIds = new Set(incoming.map((p) => Number(p.id)));

    const merged = incoming
      .map((cloudProd) => {
        const local = existingMap.get(Number(cloudProd.id));
        const cloudImage = typeof cloudProd.image === 'string' && cloudProd.image !== PRODUCT_IMAGE_FALLBACK
          ? cloudProd.image
          : '';
        const localImage = typeof local?.image === 'string' && local.image !== PRODUCT_IMAGE_FALLBACK
          ? local.image
          : '';
        return {
          ...local,
          ...cloudProd,
          // Keep a locally uploaded photo if an older public snapshot has no image yet.
          image: cloudImage || localImage || cloudProd.image || local?.image || PRODUCT_IMAGE_FALLBACK,
          images: Array.isArray(cloudProd.images) && cloudProd.images.length > 0
            ? cloudProd.images
            : (local?.images || []),
          // Prefer real cloud costPrice/minPrice when provided (admin), otherwise keep local!
          costPrice: cloudProd.costPrice ?? local?.costPrice ?? 0,
          minPrice: cloudProd.minPrice ?? local?.minPrice ?? cloudProd.displayPrice
        };
      });

    if (merged.length > 0) {
      await db.products.bulkPut(merged);
    }

    // Strict cloud mirror reconciliation: remove ANY local product that no longer exists in Firestore!
    for (const local of existingProducts) {
      if (recentlyDeleted.has(Number(local.id)) || (!cloudIds.has(Number(local.id)) && local.syncStatus !== 'PENDING_SYNC')) {
        await db.products.delete(local.id);
      }
    }
  }

  if (pubData.couponsSynced && Array.isArray(pubData.coupons)) {
    if (pubData.coupons.length > 0) {
      await safeMergeByUniqueKey(db.coupons, pubData.coupons, 'code');
    }
  }
  if (pubData.qrsSynced && Array.isArray(pubData.qrs)) {
    await db.qrs.clear();
    if (pubData.qrs.length > 0) {
      await db.qrs.bulkPut(pubData.qrs);
    }
  }
  if (pubData.customer) {
    await safeMergeByUniqueKey(db.customers, [pubData.customer], 'phone');
  }
  if (Array.isArray(pubData.orders) && pubData.orders.length > 0) {
    await safeMergeByUniqueKey(db.orders, pubData.orders, 'orderNo');
  }
  if (Array.isArray(pubData.repairs) && pubData.repairs.length > 0) {
    await safeMergeByUniqueKey(db.repairs, pubData.repairs, 'tokenNo');
  }
  if (Array.isArray(pubData.invoices) && pubData.invoices.length > 0) {
    await safeMergeByUniqueKey(db.invoices, pubData.invoices, 'invoiceNo');
  }
  if (Array.isArray(pubData.walletTopups) && pubData.walletTopups.length > 0) {
    await db.walletTopups.bulkPut(pubData.walletTopups);
  }
  if (Array.isArray(pubData.reviewRequests) && pubData.reviewRequests.length > 0) {
    await db.reviewRequests.bulkPut(pubData.reviewRequests);
  }
  if (Array.isArray(pubData.redeemRequests) && pubData.redeemRequests.length > 0) {
    await db.redeemRequests.bulkPut(pubData.redeemRequests);
  }
  return resetApplied;
}

// Soft-delete so deletions sync across all devices instead of coming back from cloud
export async function softDeleteRecord(table, id) {
  if (id === undefined || id === null) return;
  const now = new Date().toISOString();
  await table.update(id, { isDeleted: true, updatedAt: now, syncStatus: 'PENDING_SYNC' });
}

let initPromise = null;

export async function initDatabase() {
  if (typeof window === 'undefined') return;
  if (localStorage.getItem('meg_clean_slate') === 'true') return;

  if (!initPromise) {
    initPromise = (async () => {
      try {
        if ((await db.products.count()) === 0) {
          await db.products.bulkPut(
            PUBLIC_INITIAL_PRODUCTS.map((p) => ({
              ...p,
              updatedAt: SEED_TIMESTAMP,
              isDeleted: false
            }))
          );
        }
        if ((await db.coupons.count()) === 0) {
          await db.coupons.bulkPut([
            { id: 1, code: 'DAWAT10', type: 'PERCENT', value: 10, minOrder: 500, active: true, isDeleted: false, updatedAt: SEED_TIMESTAMP },
            { id: 2, code: 'WELCOME50', type: 'FLAT', value: 50, minOrder: 300, active: true, isDeleted: false, updatedAt: SEED_TIMESTAMP }
          ]);
        }
      } catch (error) {
        console.warn('Public catalog initialization failed:', error);
        initPromise = null;
      }
    })();
  }
  return initPromise;
}

export async function migrateLegacyCustomerPasswords() {
  const customers = await db.customers.toArray();
  let migrated = 0;
  let failed = 0;
  for (const customer of customers) {
    if (typeof customer?.password !== 'string') continue;
    const updated = { ...customer };
    if (updated.password && !isCustomerPasswordHash(updated.passwordHash)) {
      try {
        updated.passwordHash = await hashCustomerPassword(updated.password);
      } catch {
        failed += 1;
        continue;
      }
    }
    delete updated.password;
    await db.customers.put(updated);
    migrated += 1;
  }
  return { migrated, failed };
}

export async function clearTestTransactionsOnly() {
  await db.transaction(
    'rw',
    [
      db.invoices,
      db.khata,
      db.khataTransactions,
      db.repairs,
      db.expenses,
      db.stockMovements,
      db.auditLogs,
      db.orders,
      db.repairPayments,
      db.reviewRequests,
      db.redeemRequests,
      db.walletTopups
    ],
    async () => {
      await db.invoices.clear();
      await db.khata.clear();
      await db.khataTransactions.clear();
      await db.repairs.clear();
      await db.expenses.clear();
      await db.stockMovements.clear();
      await db.auditLogs.clear();
      await db.orders.clear();
      await db.repairPayments.clear();
      await db.reviewRequests.clear();
      await db.redeemRequests.clear();
      await db.walletTopups.clear();
    }
  );
}

export async function wipeEntireDatabaseClean() {
  if (typeof window !== 'undefined') {
    localStorage.setItem('meg_clean_slate', 'true');
  }
  await db.transaction(
    'rw',
    [
      db.products,
      db.invoices,
      db.khata,
      db.khataTransactions,
      db.repairs,
      db.expenses,
      db.stockMovements,
      db.auditLogs,
      db.orders,
      db.repairPayments,
      db.qrs,
      db.rawMaterials,
      db.customers,
      db.coupons,
      db.reviewRequests,
      db.redeemRequests,
      db.walletTopups
    ],
    async () => {
      await db.products.clear();
      await db.invoices.clear();
      await db.khata.clear();
      await db.khataTransactions.clear();
      await db.repairs.clear();
      await db.expenses.clear();
      await db.stockMovements.clear();
      await db.auditLogs.clear();
      await db.orders.clear();
      await db.repairPayments.clear();
      await db.qrs.clear();
      await db.rawMaterials.clear();
      await db.customers.clear();
      await db.coupons.clear();
      await db.reviewRequests.clear();
      await db.redeemRequests.clear();
      await db.walletTopups.clear();
    }
  );
}

export async function reloadDefaultShopData() {
  if (typeof window === 'undefined') return;
  const response = await fetch('/api/admin/bootstrap', { cache: 'no-store' });
  if (!response.ok) throw new Error('Secure starter data could not be loaded. Please sign in again.');
  const data = await response.json();
  const now = new Date().toISOString();

  await db.transaction('rw', db.products, db.qrs, db.rawMaterials, async () => {
    const currentProducts = await db.products.toArray();
    const currentById = new Map(currentProducts.map((product) => [product.id, product]));
    const defaultIds = new Set(data.products.map((product) => product.id));
    const mergedDefaults = data.products.map((defaults) => {
      const current = currentById.get(defaults.id);
      if (!current || current.name !== defaults.name) return { ...defaults, isDeleted: false, updatedAt: now };
      const { available: _available, ...currentRecord } = current;
      return {
        ...defaults,
        ...currentRecord,
        isDeleted: false,
        updatedAt: now,
        costPrice: current.costPrice ?? defaults.costPrice,
        minPrice: current.minPrice ?? defaults.minPrice,
        stock: current.stock ?? defaults.stock,
        arrivalDate: current.arrivalDate ?? defaults.arrivalDate,
        isLegacyStock: current.isLegacyStock ?? defaults.isLegacyStock,
        image: typeof current.image === 'string' &&
          (current.image.startsWith('data:image/') || current.image.startsWith('/images/'))
          ? current.image
          : defaults.image
      };
    });
    const customProducts = currentProducts.filter((product) => !defaultIds.has(product.id));
    await db.products.clear();
    await db.products.bulkPut([...mergedDefaults, ...customProducts]);
    if ((await db.qrs.count()) === 0) await db.qrs.bulkPut(data.qrs.map((q) => ({ ...q, updatedAt: now })));
    if ((await db.rawMaterials.count()) === 0) await db.rawMaterials.bulkPut(data.rawMaterials.map((rm) => ({ ...rm, updatedAt: now })));
  });

  localStorage.removeItem('meg_clean_slate');
}
