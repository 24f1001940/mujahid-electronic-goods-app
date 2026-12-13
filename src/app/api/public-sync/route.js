// src/app/api/public-sync/route.js
import { NextResponse } from 'next/server';
import { getAdminSupabase, isSharedDatabaseConfigured } from '@/lib/server/supabase';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(request) {
  if (!isSharedDatabaseConfigured()) {
    return NextResponse.json({ success: false, offline: true, error: 'Database not configured' }, { status: 200, headers: NO_STORE });
  }

  try {
    const { searchParams } = new URL(request.url);
    const phone = (searchParams.get('phone') || '').replace(/\D/g, '').slice(-10);
    const query = (searchParams.get('query') || '').trim().toLowerCase();
    const supabase = getAdminSupabase();

    const [prodRes, couponRes, qrRes] = await Promise.all([
      supabase.from('meg_products').select('payload'),
      supabase.from('meg_coupons').select('payload'),
      supabase.from('meg_qrs').select('payload')
    ]);

    if (prodRes.error) throw new Error(prodRes.error.message);

    // Strip private costPrice/minPrice and pass soft-delete flags cleanly
    const products = (prodRes.data || []).map((r) => {
      const { costPrice, minPrice, ...publicProd } = r.payload || {};
      return publicProd;
    });
    const coupons = (couponRes.data || []).map((r) => r.payload).filter((c) => c && c.active !== false);
    const qrs = (qrRes.data || []).map((r) => r.payload).filter((q) => q && !q.isDeleted);

    let customer = null;
    let orders = [];
    let repairs = [];
    let invoices = [];
    let walletTopups = [];

    const lookupTerm = query || phone;
    if (lookupTerm.length >= 3) {
      const [custRes, ordRes, repRes, invRes, topupRes] = await Promise.all([
        phone.length >= 10
          ? supabase.from('meg_customers').select('payload').eq('phone', phone).maybeSingle()
          : Promise.resolve({ data: null }),
        supabase.from('meg_orders').select('payload'),
        supabase.from('meg_repairs').select('payload'),
        supabase.from('meg_invoices').select('payload'),
        supabase.from('meg_wallet_topups').select('payload')
      ]);

      customer = custRes.data?.payload || null;

      orders = (ordRes.data || [])
        .map((r) => r.payload)
        .filter((o) => o && !o.isDeleted && (
          o.customerPhone?.includes(lookupTerm) ||
          o.orderNo?.toLowerCase().includes(lookupTerm)
        ));

      repairs = (repRes.data || [])
        .map((r) => r.payload)
        .filter((r) => r && !r.isDeleted && (
          r.customerPhone?.includes(lookupTerm) ||
          r.tokenNo?.toLowerCase().includes(lookupTerm)
        ));

      invoices = (invRes.data || [])
        .map((r) => r.payload)
        .filter((i) => i && !i.isDeleted && (
          i.customerPhone?.includes(lookupTerm) ||
          i.invoiceNo?.toLowerCase().includes(lookupTerm)
        ));

      walletTopups = (topupRes.data || [])
        .map((r) => r.payload)
        .filter((t) => t && !t.isDeleted && t.customerPhone?.includes(lookupTerm));
    }

    return NextResponse.json(
      { success: true, products, coupons, qrs, customer, orders, repairs, invoices, walletTopups },
      { headers: NO_STORE }
    );
  } catch (err) {
    return NextResponse.json({ success: false, offline: true, error: err.message }, { status: 200, headers: NO_STORE });
  }
}

export async function POST(request) {
  if (!isSharedDatabaseConfigured()) {
    return NextResponse.json({ success: false, offline: true, error: 'Database not configured' }, { status: 200, headers: NO_STORE });
  }

  try {
    const body = await request.json();
    const { action, data } = body;
    const supabase = getAdminSupabase();
    const now = new Date().toISOString();

    let upsertError = null;

    if (action === 'customer_upsert' && data?.phone) {
      const { error } = await supabase.from('meg_customers').upsert({ phone: data.phone, payload: { ...data, updatedAt: now }, updated_at: now });
      upsertError = error;
    } else if (action === 'order_create' && data?.orderNo) {
      const { error } = await supabase.from('meg_orders').upsert({ order_no: data.orderNo, payload: { ...data, updatedAt: now }, updated_at: now });
      upsertError = error;
    } else if (action === 'wallet_topup_create' && data?.id) {
      const { error } = await supabase.from('meg_wallet_topups').upsert({ id: data.id, payload: { ...data, updatedAt: now }, updated_at: now });
      upsertError = error;
    } else if (action === 'review_request_create' && data?.id) {
      const { error } = await supabase.from('meg_review_requests').upsert({ id: data.id, payload: { ...data, updatedAt: now }, updated_at: now });
      upsertError = error;
    } else if (action === 'redeem_request_create' && data?.id) {
      const { error } = await supabase.from('meg_redeem_requests').upsert({ id: data.id, payload: { ...data, updatedAt: now }, updated_at: now });
      upsertError = error;
    }

    if (upsertError) {
      return NextResponse.json({ success: false, error: upsertError.message }, { status: 500, headers: NO_STORE });
    }

    return NextResponse.json({ success: true }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json({ success: false, offline: true, error: err.message }, { status: 500, headers: NO_STORE });
  }
}