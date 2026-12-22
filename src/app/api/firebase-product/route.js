import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { fetchFirestoreProductsPublic, upsertFirestoreProduct } from '@/lib/server/firebaseSync';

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
  const product = body?.product;
  if (!product?.name) {
    return NextResponse.json({ success: false, message: 'Valid product is required.' }, { status: 400 });
  }
  const ok = await upsertFirestoreProduct({
    ...product,
    id: Number(product.id) || Date.now(),
    updatedAt: product.updatedAt || new Date().toISOString()
  });
  return NextResponse.json({ success: ok }, { status: ok ? 200 : 500 });
}
