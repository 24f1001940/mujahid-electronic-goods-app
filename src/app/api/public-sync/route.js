// src/app/api/public-sync/route.js
import { NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/server/supabase';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = (searchParams.get('phone') || '').replace(/\D/g, '').slice(-10);
    const supabase = getAdminSupabase();

    const [prodRes, couponRes, qrRes] = await Promise.all([
      supabase.from('meg_products').select('payload'),
      supabase.from('meg_coupons').select('payload'),
      supabase.from('meg_qrs').select('payload')
    ]);

    // Strip private costPrice/minPrice before sending to public storefront
    const products = (prodRes.data || []).map((r) => {
      const { costPrice, minPrice, ...publicProd } = r.payload || {};
      return publicProd;
    });
    const coupons = (couponRes.data || []).map((r) => r.payload).filter((c) => c && c.active !== false);
    const qrs = (qrRes.data || []).map((r) => r.payload);

    let customer = null;
    let orders = [];
    let repairs = [];
    let invoices = [];
    let walletTopups = [];

    if (phone.length >= 6) {
      const [custRes, ordRes, repRes, invRes, topupRes] = await Promise.all([
        supabase.from('meg_customers').select('payload').eq('phone', phone).maybeSingle(),
        supabase.from('meg_orders').select('payload'),
        supabase.from('meg_repairs').select('payload'),
        supabase.from('meg_invoices').select('payload'),
        supabase.from('meg_wallet_topups').select('payload')
      ]);

      customer = custRes.data?.payload || null;
      orders = (ordRes.data || []).map((r) => r.payload).filter((o) => o?.customerPhone?.includes(phone));
      repairs = (repRes.data || []).map((r) => r.payload).filter((r) => r?.customerPhone?.includes(phone));
      invoices = (invRes.data || []).map((r) => r.payload).filter((i) => i?.customerPhone?.includes(phone));
      walletTopups = (topupRes.data || []).map((r) => r.payload).filter((t) => t?.customerPhone?.includes(phone));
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
  try {
    const body = await request.json();
    const { action, data } = body;
    const supabase = getAdminSupabase();
    const now = new Date().toISOString();

    if (action === 'customer_upsert' && data?.phone) {
      await supabase.from('meg_customers').upsert({ phone: data.phone, payload: data, updated_at: now });
    } else if (action === 'order_create' && data?.orderNo) {
      await supabase.from('meg_orders').upsert({ order_no: data.orderNo, payload: data, updated_at: now });
    } else if (action === 'wallet_topup_create' && data?.id) {
      await supabase.from('meg_wallet_topups').upsert({ id: data.id, payload: data, updated_at: now });
    } else if (action === 'review_request_create' && data?.id) {
      await supabase.from('meg_review_requests').upsert({ id: data.id, payload: data, updated_at: now });
    } else if (action === 'redeem_request_create' && data?.id) {
      await supabase.from('meg_redeem_requests').upsert({ id: data.id, payload: data, updated_at: now });
    }

    return NextResponse.json({ success: true }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json({ success: false, offline: true, error: err.message }, { status: 200, headers: NO_STORE });
  }
}