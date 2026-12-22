import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { fetchFirestoreProductsPublic, upsertFirestoreProduct } from '@/lib/server/firebaseSync';

function toSafeIntId(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return Math.floor(Math.random() * 800000000) + 100000;
  return n <= 2000000000 ? Math.round(n) : (Math.abs(Math.round(n) % 900000000) + 100000);
}

function toSafeInt(raw, fallback = 0) {
  const n = Number(raw);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

export async function GET() {
  const products = await fetchFirestoreProductsPublic();
  return NextResponse.json({ success: true, products }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: 'Admin authentication required.' }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const p = body?.product;
  if (!p?.name) {
    return NextResponse.json({ success: false, message: 'Valid product is required.' }, { status: 400 });
  }
  const safeId = toSafeIntId(p.id);
  const displayPrice = toSafeInt(p.displayPrice, 0);
  const normalized = {
    ...p,
    id: safeId,
    slug: String(p.slug || p.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80),
    brand: String(p.brand || 'Mujahid'),
    displayPrice,
    mrp: toSafeInt(p.mrp, displayPrice),
    minPrice: toSafeInt(p.minPrice, displayPrice),
    costPrice: toSafeInt(p.costPrice, 0),
    stock: toSafeInt(p.stock, 0),
    updatedAt: p.updatedAt || new Date().toISOString()
  };
  const ok = await upsertFirestoreProduct(normalized);
  return NextResponse.json({ success: ok, id: safeId }, { status: ok ? 200 : 500 });
}
