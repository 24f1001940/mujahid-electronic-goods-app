import { connection, NextResponse } from 'next/server';
import { PUBLIC_INITIAL_PRODUCTS } from '@/lib/publicProducts';
import { getAdminSupabase, isSharedDatabaseConfigured } from '@/lib/server/supabase';
import { ensureMegSchema, getCloudSyncState, isMissingTableError, isPostgresConfigured } from '@/lib/server/schemaManager';
import { fetchFirestoreProductsPublicWithStatus } from '@/lib/server/firebaseSync';

function publicImage(value) {
  if (typeof value !== 'string' || value.length > 300_000) return '/product-placeholder.svg';
  if (value === '/product-placeholder.svg') return value;
  if (/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  if (/^\/images\/[a-z0-9/_-]+\.(?:png|jpe?g|webp|svg)$/i.test(value)) return value;
  return '/product-placeholder.svg';
}

function toPublicProduct(row) {
  const payload = row?.payload;
  if (!payload || typeof payload !== 'object' || payload.isActive === false || payload.isDeleted === true) return null;
  const id = Number(row.id ?? payload.id);
  const displayPrice = Number(payload.displayPrice);
  if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(displayPrice) || displayPrice < 0) return null;

  return {
    id,
    slug: typeof payload.slug === 'string' ? payload.slug : String(id),
    name: String(payload.name || 'Product').slice(0, 140),
    hi: typeof payload.hi === 'string' ? payload.hi.slice(0, 140) : '',
    ur: typeof payload.ur === 'string' ? payload.ur.slice(0, 140) : '',
    category: typeof payload.category === 'string' ? payload.category.slice(0, 80) : 'Other',
    keywords: typeof payload.keywords === 'string' ? payload.keywords.slice(0, 300) : '',
    displayPrice,
    mrp: Number(payload.mrp) > displayPrice ? Number(payload.mrp) : undefined,
    warranty: typeof payload.warranty === 'string' ? payload.warranty.slice(0, 120) : 'Ask the shop',
    available: Number(payload.stock) > 0,
    image: publicImage(payload.image)
  };
}

export async function GET() {
  await connection();
  const headers = { 'Cache-Control': 'no-store' };
  // Prefer Firebase Firestore as single source of truth so deleted items disappear immediately for customers!
  const fsRes = await fetchFirestoreProductsPublicWithStatus();
  if (fsRes.ok) {
    const publicOnly = fsRes.products.map(({ costPrice: _c, minPrice: _m, ...pub }) => pub);
    return NextResponse.json({ products: publicOnly, source: 'firebase-live', syncEpoch: 0 }, { headers });
  }
  if (!isSharedDatabaseConfigured()) {
    return NextResponse.json({ products: PUBLIC_INITIAL_PRODUCTS, source: 'starter-catalog', syncEpoch: 0 }, { headers });
  }

  try {
    const syncState = await getCloudSyncState();
    if (syncState.resetting) {
      return NextResponse.json({ error: 'The catalog is resetting. Retry shortly.' }, { status: 503, headers });
    }
    const supabase = getAdminSupabase();
    let { data, error } = await supabase
      .from('meg_products')
      .select('id, payload')
      .order('id', { ascending: true });
    if (error && isMissingTableError(error) && isPostgresConfigured()) {
      await ensureMegSchema();
      const retry = await supabase
        .from('meg_products')
        .select('id, payload')
        .order('id', { ascending: true });
      data = retry.data;
      error = retry.error;
    }
    if (error) throw error;
    const products = (data || []).map(toPublicProduct).filter(Boolean);
    const currentSyncState = await getCloudSyncState();
    if (currentSyncState.resetting || currentSyncState.epoch !== syncState.epoch) {
      return NextResponse.json({ error: 'The catalog is resetting. Retry shortly.' }, { status: 503, headers });
    }
    return NextResponse.json({ products, source: 'shared-catalog', syncEpoch: syncState.epoch }, { headers });
  } catch {
    return NextResponse.json(
      { error: 'The shared catalog is temporarily unavailable.' },
      { status: 503, headers }
    );
  }
}
