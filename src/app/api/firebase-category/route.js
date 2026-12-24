import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { deleteFirestoreMetaDoc, fetchFirestoreStoreMeta, upsertFirestoreMetaDoc } from '@/lib/server/firebaseSync';

export async function GET() {
  const meta = await fetchFirestoreStoreMeta();
  return NextResponse.json(
    { success: true, categories: meta.categories },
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
  const subCategories = Array.isArray(cat.subCategories)
    ? cat.subCategories.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim())
    : String(cat.subCategories || '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
  const payload = {
    id,
    recordType: 'CATEGORY',
    name: String(cat.name).trim(),
    iconKey: String(cat.iconKey || 'watch'),
    imageBase64: String(cat.imageBase64 || ''),
    subCategories: Array.from(new Set(subCategories)),
    sortOrder: Number(cat.sortOrder) || id,
    isActive: cat.isActive !== false,
    updatedAt: new Date().toISOString()
  };
  const ok = await upsertFirestoreMetaDoc(`cat_${id}`, payload);
  return NextResponse.json({ success: ok, category: payload }, { status: ok ? 200 : 500 });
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
  const ok = await deleteFirestoreMetaDoc(`cat_${id}`);
  return NextResponse.json({ success: ok }, { status: ok ? 200 : 500 });
}
