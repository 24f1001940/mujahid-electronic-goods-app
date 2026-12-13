import { NextResponse } from 'next/server';
import { getAdminSupabase, isSharedDatabaseConfigured } from '@/lib/server/supabase';

const attempts = new Map();
const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 12;
const NO_STORE = { 'Cache-Control': 'no-store' };

function limited(request) {
  const key = (request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown').split(',')[0].trim();
  const now = Date.now();
  if (attempts.size > 1_000) {
    for (const [address, entry] of attempts) {
      if (now - entry.start > WINDOW_MS) attempts.delete(address);
    }
  }
  const current = attempts.get(key);
  if (!current || now - current.start > WINDOW_MS) {
    attempts.set(key, { start: now, count: 1 });
    return false;
  }
  current.count += 1;
  return current.count > MAX_ATTEMPTS;
}

function normalizePhone(value) {
  return String(value || '').replace(/\D/g, '').slice(-10);
}

function failure(message, status) {
  return NextResponse.json({ success: false, message }, { status, headers: NO_STORE });
}

export async function POST(request) {
  if (limited(request)) return failure('Too many tracking attempts. Please try again later.', 429);
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > 4_096) return failure('Tracking request is too large.', 413);

  let body;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > 4_096) return failure('Tracking request is too large.', 413);
    body = JSON.parse(text);
  } catch {
    return failure('Invalid tracking request.', 400);
  }

  const reference = typeof body?.reference === 'string' ? body.reference.trim().toUpperCase() : '';
  const phone = normalizePhone(body?.phone);
  if (!reference || reference.length > 100 || phone.length !== 10) {
    return failure('Enter a valid reference and the 10-digit mobile number used at the shop.', 400);
  }
  if (!isSharedDatabaseConfigured()) {
    return failure('Online tracking is not configured yet. Please contact the shop directly.', 503);
  }

  const isInvoice = reference.startsWith('MEG-');
  const isOrder = reference.startsWith('ORD-');
  const table = isInvoice ? 'meg_invoices' : isOrder ? 'meg_orders' : 'meg_repairs';
  const key = isInvoice ? 'invoice_no' : isOrder ? 'order_no' : 'token_no';

  try {
    const { data, error } = await getAdminSupabase()
      .from(table)
      .select('payload')
      .eq(key, reference)
      .maybeSingle();
    if (error) throw error;
    const record = data?.payload;
    if (!record || record.isDeleted || normalizePhone(record.customerPhone) !== phone) {
      return failure('No matching record was found. Check the reference and mobile number.', 404);
    }

    if (isOrder) {
      const items = Array.isArray(record.items)
        ? record.items.slice(0, 50).map((item) => ({
            name: String(item?.name || 'Ordered item').slice(0, 140),
            qty: Number(item?.qty) || 1
          }))
        : [];
      return NextResponse.json({
        success: true,
        type: 'order',
        reference: String(record.orderNo || reference),
        status: String(record.status || 'NEW').slice(0, 40),
        total: Number(record.total) || 0,
        createdAt: String(record.createdAt || ''),
        items
      }, { headers: NO_STORE });
    }

    if (isInvoice) {
      const items = Array.isArray(record.items)
        ? record.items.slice(0, 50).map((item) => ({
            name: String(item?.name || 'Purchased item').slice(0, 140),
            warranty: String(item?.warranty || 'Ask the shop').slice(0, 120)
          }))
        : [];
      return NextResponse.json({
        success: true,
        type: 'bill',
        reference: String(record.invoiceNo || reference),
        createdAt: String(record.createdAt || ''),
        items
      }, { headers: NO_STORE });
    }

    return NextResponse.json({
      success: true,
      type: 'repair',
      reference: String(record.tokenNo || reference),
      status: String(record.status || 'Received').slice(0, 60),
      itemName: String(record.itemName || 'Repair item').slice(0, 140),
      createdAt: String(record.createdAt || '')
    }, { headers: NO_STORE });
  } catch {
    return failure('Tracking is temporarily unavailable. Please try again later.', 503);
  }
}
