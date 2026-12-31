import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { fetchFirestoreProductsPublic, upsertFirestoreProduct } from '@/lib/server/firebaseSync';
import { getAdminSupabase, isSharedDatabaseConfigured } from '@/lib/server/supabase';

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
    subCategory: String(p.subCategory || p.brand || ''),
    is99Store: Boolean(p.is99Store),
    videoUrl: String(p.videoUrl || ''),
    displayPrice,
    mrp: toSafeInt(p.mrp, displayPrice),
    minPrice: toSafeInt(p.minPrice, displayPrice),
    costPrice: toSafeInt(p.costPrice, 0),
    stock: toSafeInt(p.stock, 0),
    updatedAt: p.updatedAt || new Date().toISOString()
  };
  const ok = await upsertFirestoreProduct(normalized);
  return NextResponse.json({ success: ok, id: safeId, product: normalized }, { status: ok ? 200 : 500 });
}

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'mujahid-electronic-goods';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

export async function DELETE(request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: 'Admin authentication required.' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const rawId = String(searchParams.get('id') || '').trim();
  if (!rawId) {
    return NextResponse.json({ success: false, message: 'Missing product id.' }, { status: 400 });
  }
  const safeId = toSafeIntId(rawId);
  // Delete from BOTH Firebase Firestore AND Supabase meg_products so deleted items NEVER resurrect!
  const tasks = [
    fetch(`${FIRESTORE_BASE}/products/prod_${encodeURIComponent(rawId)}`, { method: 'DELETE' }).catch(() => null),
    fetch(`${FIRESTORE_BASE}/products/prod_${encodeURIComponent(safeId)}`, { method: 'DELETE' }).catch(() => null)
  ];
  if (isSharedDatabaseConfigured()) {
    try {
      const supabase = getAdminSupabase();
      tasks.push(supabase.from('meg_products').delete().eq('id', safeId).catch?.(() => null));
      if (String(rawId) !== String(safeId) && /^\d+$/.test(rawId)) {
        tasks.push(supabase.from('meg_products').delete().eq('id', Number(rawId)).catch?.(() => null));
      }
    } catch {}
  }
  await Promise.all(tasks);
  return NextResponse.json({ success: true, deletedId: safeId }, { status: 200 });
}
