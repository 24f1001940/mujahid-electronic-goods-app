import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { fetchFirestoreCollection } from '@/lib/server/firebaseSync';

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'mujahid-electronic-goods';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

export async function GET() {
  const cats = await fetchFirestoreCollection('categories');
  return NextResponse.json(
    { success: true, categories: cats.filter((c) => c && c.isActive !== false) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: 'Admin required.' }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const cat = body?.category;
  if (!cat?.name) {
    return NextResponse.json({ success: false, message: 'Category name is required.' }, { status: 400 });
  }
  const id = Number(cat.id) && Number(cat.id) <= 2000000000
    ? Math.round(Number(cat.id))
    : Math.floor(Math.random() * 800000) + 10;
  const payload = {
    id,
    name: String(cat.name).trim(),
    iconKey: String(cat.iconKey || 'watch'),
    sortOrder: Number(cat.sortOrder) || id,
    isActive: cat.isActive !== false
  };
  const res = await fetch(`${FIRESTORE_BASE}/categories/cat_${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        payload: { stringValue: JSON.stringify(payload) },
        updatedAt: { stringValue: new Date().toISOString() }
      }
    })
  });
  return NextResponse.json({ success: res.ok, category: payload }, { status: res.ok ? 200 : 500 });
}

export async function DELETE(request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: 'Admin required.' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = String(searchParams.get('id') || '').replace(/[^0-9]/g, '');
  if (!id) {
    return NextResponse.json({ success: false, message: 'Missing id.' }, { status: 400 });
  }
  const res = await fetch(`${FIRESTORE_BASE}/categories/cat_${id}`, { method: 'DELETE' });
  return NextResponse.json({ success: res.ok }, { status: res.ok ? 200 : 500 });
}
