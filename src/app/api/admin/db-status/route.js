import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { checkSupabaseSchema } from '@/lib/server/supabase';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET() {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401, headers: NO_STORE });
  }
  const status = await checkSupabaseSchema();
  return NextResponse.json({ success: true, ...status }, { headers: NO_STORE });
}
