import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { deleteFirestoreMetaDoc, fetchFirestoreStoreMeta, upsertFirestoreMetaDoc } from '@/lib/server/firebaseSync';

export async function GET() {
  const meta = await fetchFirestoreStoreMeta();
  return NextResponse.json(
    { success: true, combos: meta.combos, banners: meta.banners, posQrs: meta.posQrs },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: 'Admin required.' }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const { type, item } = body || {};
  if (!item?.title && !item?.label) {
    return NextResponse.json({ success: false, message: 'Title is required.' }, { status: 400 });
  }
  const id = Number(item.id) && Number(item.id) <= 2000000000
    ? Math.round(Number(item.id))
    : Math.floor(Math.random() * 800000) + 100;

  if (type === 'COMBO') {
    const comboPrice = Math.max(0, Math.round(Number(item.comboPrice) || 0));
    const mrp = Math.max(comboPrice, Math.round(Number(item.mrp) || comboPrice));
    const payload = {
      id,
      name: `[COMBO] ${String(item.title).trim()}`,
      recordType: 'COMBO',
      isActive: false, // Ignored by legacy category readers
      comboActive: item.comboActive !== false,
      title: String(item.title).trim(),
      description: String(item.description || '').trim(),
      badge: String(item.badge || 'COMBO OFFER').trim(),
      itemsSummary: String(item.itemsSummary || '').trim(),
      comboPrice,
      mrp,
      imageBase64: String(item.imageBase64 || ''),
      updatedAt: new Date().toISOString()
    };
    const ok = await upsertFirestoreMetaDoc(`combo_${id}`, payload);
    return NextResponse.json({ success: ok, item: payload }, { status: ok ? 200 : 500 });
  }

  if (type === 'BANNER') {
    const payload = {
      id,
      name: `[BANNER] ${String(item.title).trim()}`,
      recordType: 'BANNER',
      isActive: false, // Ignored by legacy category readers
      bannerActive: item.bannerActive !== false,
      title: String(item.title).trim(),
      subtitle: String(item.subtitle || '').trim(),
      badge: String(item.badge || 'FEATURED').trim(),
      imageBase64: String(item.imageBase64 || ''),
      targetQuery: String(item.targetQuery || '').trim(),
      sortOrder: Math.round(Number(item.sortOrder) || id),
      updatedAt: new Date().toISOString()
    };
    const ok = await upsertFirestoreMetaDoc(`banner_${id}`, payload);
    return NextResponse.json({ success: ok, item: payload }, { status: ok ? 200 : 500 });
  }

  if (type === 'QR') {
    const qrId = Number(item.id) === 2 ? 2 : 1;
    const label = String(item.label || item.title || (qrId === 2 ? 'Other QR' : 'Shopkeeper QR')).trim();
    const payload = {
      id: qrId,
      name: `[QR] ${label}`,
      recordType: 'QR',
      isActive: false, // Ignored by legacy category readers
      label,
      title: label,
      upiId: String(item.upiId || '').trim(),
      imageBase64: String(item.imageBase64 || ''),
      updatedAt: new Date().toISOString()
    };
    const ok = await upsertFirestoreMetaDoc(`qr_${qrId}`, payload);
    return NextResponse.json({ success: ok, item: payload }, { status: ok ? 200 : 500 });
  }

  return NextResponse.json({ success: false, message: 'Invalid type.' }, { status: 400 });
}

export async function DELETE(request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: 'Admin required.' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const type = String(searchParams.get('type') || '').toUpperCase();
  const id = String(searchParams.get('id') || '').replace(/[^0-9]/g, '');
  if (!id || (type !== 'COMBO' && type !== 'BANNER' && type !== 'QR')) {
    return NextResponse.json({ success: false, message: 'Invalid type or id.' }, { status: 400 });
  }
  const prefix = type === 'COMBO' ? 'combo' : type === 'BANNER' ? 'banner' : 'qr';
  const ok = await deleteFirestoreMetaDoc(`${prefix}_${id}`);
  return NextResponse.json({ success: ok }, { status: ok ? 200 : 500 });
}
