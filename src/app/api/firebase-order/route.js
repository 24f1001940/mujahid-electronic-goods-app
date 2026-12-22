import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { fetchFirestoreOrders, upsertFirestoreOrder } from '@/lib/server/firebaseSync';

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'mujahid-electronic-goods';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

export async function GET() {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: 'Admin required.' }, { status: 401 });
  }
  const orders = await fetchFirestoreOrders();
  return NextResponse.json({ success: true, orders }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: 'Admin required.' }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  if (!body?.order?.orderNo) {
    return NextResponse.json({ success: false, message: 'Missing order.' }, { status: 400 });
  }
  const ok = await upsertFirestoreOrder(body.order);
  return NextResponse.json({ success: ok }, { status: ok ? 200 : 500 });
}

export async function DELETE(request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: 'Admin required.' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const orderNo = String(searchParams.get('orderNo') || '').trim();
  if (!orderNo) {
    return NextResponse.json({ success: false, message: 'Missing orderNo.' }, { status: 400 });
  }
  const safeId = orderNo.replace(/[^A-Za-z0-9_-]/g, '_');
  const res = await fetch(`${FIRESTORE_BASE}/orders/${encodeURIComponent(safeId)}`, { method: 'DELETE' });
  return NextResponse.json({ success: res.ok }, { status: res.ok ? 200 : 500 });
}
