// src/lib/cloudSync.js
import { db } from './db';
import { compressBase64IfLarge } from './imageUtils';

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
      redeemRequests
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
      db.redeemRequests.toArray()
    ]);

    // Auto-compress any oversized product images so Vercel HTTP 413 never happens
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

    const payload = {
      products: products.map((p) => ({
        id: p.id,
        payload: { ...p, syncStatus: 'SYNCED' },
        updated_at: p.updatedAt || new Date().toISOString()
      })),
      invoices: invoices.map((i) => ({
        invoice_no: i.invoiceNo,
        payload: { ...i, syncStatus: 'SYNCED' },
        updated_at: i.updatedAt || i.createdAtIso || new Date().toISOString()
      })),
      khata: khata.map((k) => ({
        customer_phone: k.customerPhone,
        payload: k,
        updated_at: k.updatedAt || new Date().toISOString()
      })),
      repairs: repairs.map((r) => ({
        token_no: r.tokenNo,
        payload: { ...r, syncStatus: 'SYNCED' },
        updated_at: r.updatedAt || new Date().toISOString()
      })),
      expenses: expenses.map((e) => ({
        id: e.id,
        payload: { ...e, syncStatus: 'SYNCED' },
        updated_at: e.updatedAt || e.createdAtIso || new Date().toISOString()
      })),
      rawMaterials: rawMaterials.map((rm) => ({
        id: rm.id,
        payload: rm,
        updated_at: rm.updatedAt || new Date().toISOString()
      })),
      orders: orders.map((order) => ({
        order_no: order.orderNo,
        payload: order,
        updated_at: order.updatedAt || order.createdAt || new Date().toISOString()
      })),
      repairPayments: repairPayments.map((payment) => ({
        id: payment.id,
        payload: payment,
        updated_at: payment.createdAt || new Date().toISOString()
      })),
      qrs: qrs.map((qr) => ({
        id: qr.id,
        payload: qr,
        updated_at: qr.updatedAt || new Date().toISOString()
      })),
      stockMovements: stockMovements.map((movement) => ({
        id: movement.id,
        payload: movement,
        updated_at: movement.createdAt || new Date().toISOString()
      })),
      khataTransactions: khataTransactions.map((transaction) => ({
        id: transaction.id,
        payload: transaction,
        updated_at: transaction.createdAt || new Date().toISOString()
      })),
      auditLogs: auditLogs.map((log) => ({
        id: log.id,
        payload: log,
        updated_at: log.createdAt || new Date().toISOString()
      })),
      customers: customers.map((c) => ({
        phone: c.phone,
        payload: c,
        updated_at: c.updatedAt || c.createdAt || new Date().toISOString()
      })),
      coupons: coupons.map((cp) => ({
        code: cp.code,
        payload: cp,
        updated_at: cp.updatedAt || new Date().toISOString()
      })),
      reviewRequests: reviewRequests.map((rv) => ({
        id: rv.id,
        payload: rv,
        updated_at: rv.updatedAt || rv.createdAt || new Date().toISOString()
      })),
      redeemRequests: redeemRequests.map((rd) => ({
        id: rd.id,
        payload: rd,
        updated_at: rd.updatedAt || rd.createdAt || new Date().toISOString()
      })),
      walletTopups: walletTopups.map((wt) => ({
        id: wt.id,
        payload: wt,
        updated_at: wt.updatedAt || wt.createdAt || new Date().toISOString()
      }))
      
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
      throw new Error(`Cloud sync returned HTTP ${response.status} instead of JSON. ${responseText.slice(0, 120)}`);
    }
    if (!response.ok) throw new Error(result.error || 'Cloud sync failed');

    const localTables = {
      products: db.products,
      invoices: db.invoices,
      khata: db.khata,
      repairs: db.repairs,
      expenses: db.expenses,
      rawMaterials: db.rawMaterials,
      orders: db.orders,
      repairPayments: db.repairPayments,
      qrs: db.qrs,
      stockMovements: db.stockMovements,
      khataTransactions: db.khataTransactions,
      auditLogs: db.auditLogs,
      customers: db.customers,
      coupons: db.coupons,
      reviewRequests: db.reviewRequests,
      redeemRequests: db.redeemRequests,
      walletTopups: db.walletTopups
    };
    for (const [key, localTable] of Object.entries(localTables)) {
      if (result[key]?.length > 0) await localTable.bulkPut(result[key]);
    }

    await Promise.all([
      db.products.where('syncStatus').equals('PENDING_SYNC').modify({ syncStatus: 'SYNCED' }),
      db.invoices.where('syncStatus').equals('PENDING_SYNC').modify({ syncStatus: 'SYNCED' }),
      db.repairs.where('syncStatus').equals('PENDING_SYNC').modify({ syncStatus: 'SYNCED' }),
      db.expenses.where('syncStatus').equals('PENDING_SYNC').modify({ syncStatus: 'SYNCED' }),
      db.stockMovements.where('syncStatus').equals('PENDING_SYNC').modify({ syncStatus: 'SYNCED' }),
      db.khataTransactions.where('syncStatus').equals('PENDING_SYNC').modify({ syncStatus: 'SYNCED' }),
      db.auditLogs.where('syncStatus').equals('PENDING_SYNC').modify({ syncStatus: 'SYNCED' }),
      db.orders.where('syncStatus').equals('PENDING_SYNC').modify({ syncStatus: 'SYNCED' }),
      db.repairPayments.where('syncStatus').equals('PENDING_SYNC').modify({ syncStatus: 'SYNCED' }),
      db.redeemRequests.where('syncStatus').equals('PENDING_SYNC').modify({ syncStatus: 'SYNCED' }),
      db.walletTopups.where('syncStatus').equals('PENDING_SYNC').modify({ syncStatus: 'SYNCED' })
    ]);

    return {
      success: true,
      syncedAt: result.syncedAt || new Date().toISOString(),
      message: 'Cloud sync completed successfully.'
    };
  } catch (err) {
    return { success: false, message: `Sync deferred (Offline): ${err.message}` };
  }
}