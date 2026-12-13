// src/lib/db.js
import Dexie from 'dexie';
import { PUBLIC_INITIAL_PRODUCTS } from './publicProducts.js';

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

// Version 4: Adds Customers, Coupons, Google Maps Review Wallet & Redeem Requests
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
  brand: 'Dawat دعوت',
  tagline: 'Made In India',
  address: 'Shop No. 2, 165, Kanhaiya Market, Hazrat Nizamuddin, Delhi-13',
  phones: ['+91 9625035483', '+91 8802572514', '+91 8595431454'],
  primaryWhatsApp: '919625035483',
  defaultTestCustomer: {
    name: 'Test Customer',
    phone: '9625035483',
    email: 'pluakalu@gmail.com'
  }
};

let initPromise = null;

export async function initDatabase() {
  if (typeof window === 'undefined') return;
  if (localStorage.getItem('meg_clean_slate') === 'true') return;

  if (!initPromise) {
    initPromise = (async () => {
      try {
        if ((await db.products.count()) === 0) {
          await db.products.bulkPut(PUBLIC_INITIAL_PRODUCTS);
        }
        if ((await db.coupons.count()) === 0) {
          await db.coupons.bulkPut([
            { id: 1, code: 'DAWAT10', type: 'PERCENT', value: 10, minOrder: 500, active: true, updatedAt: new Date().toISOString() },
            { id: 2, code: 'WELCOME50', type: 'FLAT', value: 50, minOrder: 300, active: true, updatedAt: new Date().toISOString() }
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
      db.redeemRequests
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
      db.redeemRequests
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
    }
  );
}

export async function reloadDefaultShopData() {
  if (typeof window === 'undefined') return;
  const response = await fetch('/api/admin/bootstrap', { cache: 'no-store' });
  if (!response.ok) throw new Error('Secure starter data could not be loaded. Please sign in again.');
  const data = await response.json();

  await db.transaction('rw', db.products, db.qrs, db.rawMaterials, async () => {
    const currentProducts = await db.products.toArray();
    const currentById = new Map(currentProducts.map((product) => [product.id, product]));
    const defaultIds = new Set(data.products.map((product) => product.id));
    const mergedDefaults = data.products.map((defaults) => {
      const current = currentById.get(defaults.id);
      if (!current || current.name !== defaults.name) return defaults;
      const { available: _available, ...currentRecord } = current;
      return {
        ...defaults,
        ...currentRecord,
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
    if ((await db.qrs.count()) === 0) await db.qrs.bulkPut(data.qrs);
    if ((await db.rawMaterials.count()) === 0) await db.rawMaterials.bulkPut(data.rawMaterials);
  });

  localStorage.removeItem('meg_clean_slate');
}