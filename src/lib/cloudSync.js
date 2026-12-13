// src/lib/cloudSync.js
import { db } from './db';
import { compressBase64IfLarge } from './imageUtils';

async function safeMergeByUniqueKey(table, rows, uniqueField) {
  if (!Array.isArray(rows) || rows.length === 0) return;
  for (const row of rows) {
    if (!row || !row[uniqueField]) continue;
    const existing = await table.where(uniqueField).equals(row[uniqueField]).first();
    if (existing) {
      await table.put({ ...row, id: existing.id });
    } else {
      const { id: _ignoreId, ...cleanRow } = row;
      await table.add(cleanRow);
    }
  }
}

export async function syncDeviceWithCloud() {
  try {
    const [
      rawProducts,
      invoices,
      khata,
      repairs,
      expenses,
      rawMaterials,
      orders,
      repairPayments,
      rawQrs,
      stockMovements,
      khataTransactions,
      auditLogs,
      customers,
      coupons,
      reviewRequests,
      redeemRequests,
      walletTopups
    ] = await Promise.all([
      db.products.toArray(),
      db.invoices.toArray(),
      db.khata.toArray(),
      db.repairs.toArray(),
      db.expenses.toArray(),
      db.rawMaterials.toArray(),
      db.orders.toArray(),
      db.repairPayments.toArray(),
      db.qrs.toArray(),
      db.stockMovements.toArray(),
      db.khataTransactions.toArray(),
      db.auditLogs.toArray(),
      db.customers.toArray(),
      db.coupons.toArray(),
      db.reviewRequests.toArray(),
      db.redeemRequests.toArray(),
      db.walletTopups.toArray()
    ]);

    const products = await Promise.all(
      rawProducts.map(async (p) => {
        const cleanMain = await compressBase64IfLarge(p.image, 90000);
        const cleanGallery = Array.isArray(p.images)
          ? await Promise.all(p.images.slice(0, 4).map((img) => compressBase64IfLarge(img, 70000)))
          : [];
        if (cleanMain !== p.image) {
          await db.products.update(p.id, { image: cleanMain, images: cleanGallery });
        }
        return { ...p, image: cleanMain, images: cleanGallery };
      })
    );

    const qrs = await Promise.all(
      rawQrs.map(async (qr) => {
        const cleanQr = await compressBase64IfLarge(qr.customQrImage, 80000);
        if (cleanQr !== qr.customQrImage) {
          await db.qrs.update(qr.id, { customQrImage: cleanQr });
        }
        return { ...qr, customQrImage: cleanQr };
      })
    );

    const now = new Date().toISOString();
    const payload = {
      products: products.map((p) => ({ id: p.id, payload: { ...p, syncStatus: 'SYNCED' }, updated_at: p.updatedAt || now })),
      invoices: invoices.map((i) => ({ invoice_no: i.invoiceNo, payload: { ...i, syncStatus: 'SYNCED' }, updated_at: i.updatedAt || i.createdAtIso || now })),
      khata: khata.map((k) => ({ customer_phone: k.customerPhone, payload: k, updated_at: k.updatedAt || now })),
      repairs: repairs.map((r) => ({ token_no: r.tokenNo, payload: { ...r, syncStatus: 'SYNCED' }, updated_at: r.updatedAt || now })),
      expenses: expenses.map((e) => ({ id: e.id, payload: { ...e, syncStatus: 'SYNCED' }, updated_at: e.updatedAt || e.createdAtIso || now })),
      rawMaterials: rawMaterials.map((rm) => ({ id: rm.id, payload: rm, updated_at: rm.updatedAt || now })),
      orders: orders.map((order) => ({ order_no: order.orderNo, payload: order, updated_at: order.updatedAt || order.createdAt || now })),
      repairPayments: repairPayments.map((payment) => ({ id: payment.id, payload: payment, updated_at: payment.createdAt || now })),
      qrs: qrs.map((qr) => ({ id: qr.id, payload: qr, updated_at: qr.updatedAt || now })),
      stockMovements: stockMovements.map((m) => ({ id: m.id, payload: m, updated_at: m.createdAt || now })),
      khataTransactions: khataTransactions.map((t) => ({ id: t.id, payload: t, updated_at: t.createdAt || now })),
      auditLogs: auditLogs.map((l) => ({ id: l.id, payload: l, updated_at: l.createdAt || now })),
      customers: customers.map((c) => ({ phone: c.phone, payload: c, updated_at: c.updatedAt || c.createdAt || now })),
      coupons: coupons.map((cp) => ({ code: cp.code, payload: cp, updated_at: cp.updatedAt || now })),
      reviewRequests: reviewRequests.map((rv) => ({ id: rv.id, payload: rv, updated_at: rv.updatedAt || rv.createdAt || now })),
      redeemRequests: redeemRequests.map((rd) => ({ id: rd.id, payload: rd, updated_at: rd.updatedAt || rd.createdAt || now })),
      walletTopups: walletTopups.map((wt) => ({ id: wt.id, payload: wt, updated_at: wt.updatedAt || wt.createdAt || now }))
    };

    const response = await fetch('/api/cloud-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const responseText = await response.text();
    let result;
    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error(`Cloud sync returned HTTP ${response.status}. ${responseText.slice(0, 100)}`);
    }
    if (!response.ok) throw new Error(result.error || 'Cloud sync failed');

    // Safely merge unique-key tables so customer orders & accounts NEVER fail to sync!
    await safeMergeByUniqueKey(db.orders, result.orders, 'orderNo');
    await safeMergeByUniqueKey(db.invoices, result.invoices, 'invoiceNo');
    await safeMergeByUniqueKey(db.khata, result.khata, 'customerPhone');
    await safeMergeByUniqueKey(db.repairs, result.repairs, 'tokenNo');
    await safeMergeByUniqueKey(db.customers, result.customers, 'phone');
    await safeMergeByUniqueKey(db.coupons, result.coupons, 'code');

    // Standard ID-keyed tables
    const idTables = {
      products: db.products,
      expenses: db.expenses,
      rawMaterials: db.rawMaterials,
      repairPayments: db.repairPayments,
      qrs: db.qrs,
      stockMovements: db.stockMovements,
      khataTransactions: db.khataTransactions,
      auditLogs: db.auditLogs,
      reviewRequests: db.reviewRequests,
      redeemRequests: db.redeemRequests,
      walletTopups: db.walletTopups
    };
    for (const [key, localTable] of Object.entries(idTables)) {
      if (result[key]?.length > 0) await localTable.bulkPut(result[key]);
    }

    return {
      success: true,
      syncedAt: result.syncedAt || new Date().toISOString(),
      message: 'Cloud sync completed successfully.'
    };
  } catch (err) {
    return { success: false, message: `Sync deferred (Offline): ${err.message}` };
  }
}