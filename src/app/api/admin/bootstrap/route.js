import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { getAdminBootstrapData } from '@/lib/server/defaultData';

export async function GET() {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json(
      { success: false, message: 'Admin authentication required.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(getAdminBootstrapData(), {
    headers: { 'Cache-Control': 'private, no-store' }
  });
}
