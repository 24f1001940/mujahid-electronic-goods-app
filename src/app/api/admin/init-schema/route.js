import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { checkSupabaseSchema } from '@/lib/server/supabase';
import {
  ensureMegSchema,
  isPostgresConfigured,
  resetAndSeedMegDatabase,
  seedCloudStarterData
} from '@/lib/server/schemaManager';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function POST(request) {
  const cookieStore = await cookies();
  if (!verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, message: 'Unauthorized admin session.' }, { status: 401, headers: NO_STORE });
  }

  if (!isPostgresConfigured()) {
    return NextResponse.json(
      { success: false, message: 'POSTGRES_URL is not configured on the server; run supabase/schema.sql in Supabase SQL Editor.' },
      { status: 503, headers: NO_STORE }
    );
  }

  let mode = 'ensure';
  let seedDefaults = true;
  try {
    const body = await request.json().catch(() => ({}));
    if (body?.mode === 'reset_all') mode = 'reset_all';
    if (body?.seedDefaults === false) seedDefaults = false;
  } catch {}

  try {
    if (mode === 'reset_all') {
      const outcome = await resetAndSeedMegDatabase({ seedDefaults });
      const status = await checkSupabaseSchema();
      return NextResponse.json({ success: true, mode, ...outcome, schema: status }, { headers: NO_STORE });
    }

    await ensureMegSchema();
    const before = await checkSupabaseSchema();
    if (seedDefaults && before.tables?.meg_products?.ok && before.tables.meg_products.count === 0) {
      await seedCloudStarterData();
    }
    const status = await checkSupabaseSchema();
    return NextResponse.json({ success: true, mode, schema: status }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Schema initialization failed.' },
      { status: 500, headers: NO_STORE }
    );
  }
}
