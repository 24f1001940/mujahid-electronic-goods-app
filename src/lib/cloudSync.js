// src/lib/cloudSync.js
import { db, SEED_TIMESTAMP, replaceTableByUniqueKey, wipeEntireDatabaseClean } from './db';
import { compressBase64IfLarge } from './imageUtils';
import { hashCustomerPassword, isCustomerPasswordHash } from './customerPassword';
import { isStaleSyncEpoch, normalizeSyncEpoch } from './syncEpoch';

function rowTimestamp(row) {
  return row?.updatedAt || row?.createdAtIso || row?.createdAt || SEED_TIMESTAMP;
}

export async function syncDeviceWithCloud({ replaceCloud = false } = {}) {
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
        const galleryChanged = JSON.stringify(cleanGallery) !== JSON.stringify(p.images || []);
        let cleanedAt = p.updatedAt;
        if (cleanMain !== p.image || galleryChanged) {
          cleanedAt = new Date().toISOString();
          await db.products.update(p.id, {
            image: cleanMain,
            images: cleanGallery,
            updatedAt: cleanedAt,
            syncStatus: 'PENDING_SYNC'
          });
        }
        return { ...p, image: cleanMain, images: cleanGallery, updatedAt: cleanedAt };
      })
    );

    const qrs = await Promise.all(
      rawQrs.map(async (qr) => {
        const cleanQr = await compressBase64IfLarge(qr.customQrImage, 80000);
        let cleanedAt = qr.updatedAt;
        if (cleanQr !== qr.customQrImage) {
          cleanedAt = new Date().toISOString();
          await db.qrs.update(qr.id, { customQrImage: cleanQr, updatedAt: cleanedAt });
        }
        return { ...qr, customQrImage: cleanQr, updatedAt: cleanedAt };
      })
    );

    const safeCustomers = await Promise.all(customers.map(async (customer) => {
      const payload = { ...customer };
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
      if (changed) await db.customers.put(payload);
      return { phone: payload.phone, payload, updated_at: rowTimestamp(payload) };
    }));

    const localEpoch = typeof window === 'undefined'
      ? 0
      : normalizeSyncEpoch(localStorage.getItem('meg_cloud_epoch'));

    const payload = {
      replaceCloud,
      syncEpoch: localEpoch,
      products: products.map((p) => ({ id: p.id, payload: { ...p, syncStatus: 'SYNCED' }, updated_at: rowTimestamp(p) })),
      invoices: invoices.map((i) => ({ invoice_no: i.invoiceNo, payload: { ...i, syncStatus: 'SYNCED' }, updated_at: rowTimestamp(i) })),
      khata: khata.map((k) => ({ customer_phone: k.customerPhone, payload: k, updated_at: rowTimestamp(k) })),
      repairs: repairs.map((r) => ({ token_no: r.tokenNo, payload: { ...r, syncStatus: 'SYNCED' }, updated_at: rowTimestamp(r) })),
      expenses: expenses.map((e) => ({ id: e.id, payload: { ...e, syncStatus: 'SYNCED' }, updated_at: rowTimestamp(e) })),
      rawMaterials: rawMaterials.map((rm) => ({ id: rm.id, payload: rm, updated_at: rowTimestamp(rm) })),
      orders: orders.map((o) => ({ order_no: o.orderNo, payload: o, updated_at: rowTimestamp(o) })),
      repairPayments: repairPayments.map((rp) => ({ id: rp.id, payload: rp, updated_at: rowTimestamp(rp) })),
      qrs: qrs.map((qr) => ({ id: qr.id, payload: qr, updated_at: rowTimestamp(qr) })),
      stockMovements: stockMovements.map((m) => ({ id: m.id, payload: m, updated_at: rowTimestamp(m) })),
      khataTransactions: khataTransactions.map((t) => ({ id: t.id, payload: t, updated_at: rowTimestamp(t) })),
      auditLogs: auditLogs.map((l) => ({ id: l.id, payload: l, updated_at: rowTimestamp(l) })),
      customers: safeCustomers,
      coupons: coupons.map((cp) => ({ code: cp.code, payload: cp, updated_at: rowTimestamp(cp) })),
      reviewRequests: reviewRequests.map((rv) => ({ id: rv.id, payload: rv, updated_at: rowTimestamp(rv) })),
      redeemRequests: redeemRequests.map((rd) => ({ id: rd.id, payload: rd, updated_at: rowTimestamp(rd) })),
      walletTopups: walletTopups.map((wt) => ({ id: wt.id, payload: wt, updated_at: rowTimestamp(wt) }))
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
      throw new Error(`Cloud sync returned HTTP ${response.status}. ${responseText.slice(0, 120)}`);
    }
    if (!response.ok) throw new Error(result.error || 'Cloud sync failed');

    const cloudEpoch = normalizeSyncEpoch(result.syncEpoch);
    const resetApplied = Boolean(result.resetApplied) || isStaleSyncEpoch(localEpoch, cloudEpoch);
    if (resetApplied && typeof window !== 'undefined') {
      await wipeEntireDatabaseClean();
      localStorage.removeItem('meg_customer_phone');
      localStorage.removeItem('meg_public_cart');
      localStorage.removeItem('meg_wishlist');
    }

    // Replace all 17 local tables atomically with the authoritative cloud snapshot
    await db.transaction(
      'rw',
      [
        db.products,
        db.invoices,
        db.khata,
        db.repairs,
        db.expenses,
        db.rawMaterials,
        db.orders,
        db.repairPayments,
        db.qrs,
        db.stockMovements,
        db.khataTransactions,
        db.auditLogs,
        db.customers,
        db.coupons,
        db.reviewRequests,
        db.redeemRequests,
        db.walletTopups
      ],
      async () => {
        await replaceTableByUniqueKey(db.orders, result.orders, 'orderNo');
        await replaceTableByUniqueKey(db.invoices, result.invoices, 'invoiceNo');
        await replaceTableByUniqueKey(db.khata, result.khata, 'customerPhone');
        await replaceTableByUniqueKey(db.repairs, result.repairs, 'tokenNo');
        await replaceTableByUniqueKey(db.customers, result.customers, 'phone');
        await replaceTableByUniqueKey(db.coupons, result.coupons, 'code');

        const idTables = [
          ['products', db.products],
          ['expenses', db.expenses],
          ['rawMaterials', db.rawMaterials],
          ['repairPayments', db.repairPayments],
          ['qrs', db.qrs],
          ['stockMovements', db.stockMovements],
          ['khataTransactions', db.khataTransactions],
          ['auditLogs', db.auditLogs],
          ['reviewRequests', db.reviewRequests],
          ['redeemRequests', db.redeemRequests],
          ['walletTopups', db.walletTopups]
        ];

        for (const [key, localTable] of idTables) {
          if (Array.isArray(result[key])) {
            await localTable.clear();
            if (result[key].length > 0) {
              await localTable.bulkPut(result[key]);
            }
          }
        }
      }
    );

    if (typeof window !== 'undefined' && cloudEpoch >= localEpoch) {
      localStorage.setItem('meg_cloud_epoch', String(cloudEpoch));
    }

    return {
      success: true,
      syncedAt: result.syncedAt || new Date().toISOString(),
      resetApplied,
      message: 'All devices synced with Supabase cloud.'
    };
  } catch (err) {
    return { success: false, message: `Sync error: ${err.message}` };
  }
}
