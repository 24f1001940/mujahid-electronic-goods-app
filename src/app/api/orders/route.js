import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getAdminSupabase, isSharedDatabaseConfigured } from '@/lib/server/supabase';

const NO_STORE = { 'Cache-Control': 'no-store' };
const recentRequests = new Map();
const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 10;
const MAX_BODY_BYTES = 16_384;
const MAX_ITEMS = 25;

function fail(message, status, extra = {}) {
  return NextResponse.json({ success: false, message, ...extra }, { status, headers: NO_STORE });
}

function normalizedPhone(value) {
  return String(value || '').replace(/\D/g, '').slice(-10);
}

function isRateLimited(request) {
  const key = (request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown').split(',')[0].trim();
  const now = Date.now();
  if (recentRequests.size > 1_000) {
    for (const [address, entry] of recentRequests) {
      if (now - entry.startedAt >= RATE_WINDOW_MS) recentRequests.delete(address);
    }
  }
  const record = recentRequests.get(key);
  if (!record || now - record.startedAt >= RATE_WINDOW_MS) {
    recentRequests.set(key, { startedAt: now, count: 1 });
    return false;
  }
  record.count += 1;
  return record.count > MAX_REQUESTS_PER_WINDOW;
}

export async function POST(request) {
  if (isRateLimited(request)) return fail('Too many order requests. Please wait and try again.', 429);
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) return fail('Order request is too large.', 413);

  let body;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) return fail('Order request is too large.', 413);
    body = JSON.parse(text);
  } catch {
    return fail('Invalid order request.', 400);
  }

  const name = typeof body?.customerName === 'string' ? body.customerName.trim() : '';
  const phone = normalizedPhone(body?.customerPhone);
  const note = typeof body?.address === 'string' ? body.address.trim() : '';
  const idempotencyKey = typeof body?.idempotencyKey === 'string' ? body.idempotencyKey : '';
  const items = Array.isArray(body?.items) ? body.items : [];
  if (!name || name.length > 100 || phone.length !== 10 || note.length > 300) {
    return fail('Enter a name, valid mobile number, and a shorter delivery note.', 400);
  }
  if (!/^[a-f0-9-]{32,64}$/i.test(idempotencyKey)) {
    return fail('The order request is invalid. Please try again.', 400);
  }
  if (items.length < 1 || items.length > MAX_ITEMS || !items.every((item) =>
    Number.isSafeInteger(Number(item?.id)) && Number(item.id) > 0 &&
    Number.isSafeInteger(Number(item?.qty)) && Number(item.qty) > 0 && Number(item.qty) <= 99
  )) {
    return fail('The order items or quantities are invalid.', 400);
  }
  if (!isSharedDatabaseConfigured()) {
    return fail('Online order saving is not configured. No order was saved; you can still contact the shop on WhatsApp.', 503);
  }

  const orderNo = `ORD-${createHash('sha256').update(idempotencyKey).digest('hex').slice(0, 32).toUpperCase()}`;
  const requestFingerprint = createHash('sha256')
    .update(JSON.stringify({ name, phone, note, items: items.map((item) => ({ id: Number(item.id), qty: Number(item.qty) })) }))
    .digest('hex');
  try {
    const supabase = getAdminSupabase();
    const { data: existing, error: existingError } = await supabase
      .from('meg_orders')
      .select('payload')
      .eq('order_no', orderNo)
      .maybeSingle();
    if (existingError) throw existingError;
    if (existing?.payload) {
      if (existing.payload.requestFingerprint !== requestFingerprint) {
        return fail('This retry key was already used for a different request.', 409);
      }
      return NextResponse.json({
        success: true,
        orderNo,
        total: existing.payload.total,
        status: existing.payload.status,
        items: existing.payload.items || [],
        duplicate: true
      }, { headers: NO_STORE });
    }

    const productIds = [...new Set(items.map((item) => Number(item.id)))];
    const { data: rows, error: productError } = await supabase
      .from('meg_products')
      .select('id, payload')
      .in('id', productIds);
    if (productError) throw productError;
    const productById = new Map((rows || []).map((row) => [Number(row.id), row.payload]));
    const orderItems = [];
    let total = 0;
    for (const item of items) {
      const product = productById.get(Number(item.id));
      const stock = Number(product?.stock);
      const price = Number(product?.displayPrice);
      if (!product || product.isActive === false || !Number.isSafeInteger(stock) || stock < Number(item.qty)) {
        return fail('One or more items are no longer available in the requested quantity.', 409);
      }
      if (!Number.isSafeInteger(price) || price < 0) {
        return fail('A product price could not be verified. Please contact the shop.', 503);
      }
      const lineTotal = price * Number(item.qty);
      if (!Number.isSafeInteger(lineTotal) || !Number.isSafeInteger(total + lineTotal)) {
        return fail('The order total is outside the supported range.', 400);
      }
      total += lineTotal;
      orderItems.push({
        id: Number(item.id),
        name: String(product.name || 'Product').slice(0, 140),
        qty: Number(item.qty),
        displayPrice: price,
        warranty: String(product.warranty || 'Ask the shop').slice(0, 120)
      });
    }

    const now = new Date().toISOString();
    const payload = {
      orderNo,
      customerName: name,
      customerPhone: phone,
      address: note,
      items: orderItems,
      total,
      status: 'NEW',
      paymentStatus: 'UNPAID',
      syncStatus: 'SYNCED',
      requestFingerprint,
      createdAt: now,
      updatedAt: now,
      source: 'PUBLIC_WEB'
    };
    const { error: insertError } = await supabase
      .from('meg_orders')
      .insert({ order_no: orderNo, payload, updated_at: now });
    if (insertError) {
      if (insertError.code === '23505') {
        const { data: duplicate } = await supabase.from('meg_orders').select('payload').eq('order_no', orderNo).maybeSingle();
        if (duplicate?.payload) {
          if (duplicate.payload.requestFingerprint !== requestFingerprint) {
            return fail('This retry key was already used for a different request.', 409);
          }
          return NextResponse.json({ success: true, orderNo, total: duplicate.payload.total, status: duplicate.payload.status, items: duplicate.payload.items || [], duplicate: true }, { headers: NO_STORE });
        }
      }
      throw insertError;
    }

    return NextResponse.json({ success: true, orderNo, total, status: payload.status, items: orderItems }, { status: 201, headers: NO_STORE });
  } catch {
    return fail('The order could not be saved. No order was confirmed; please retry or contact the shop.', 503);
  }
}
