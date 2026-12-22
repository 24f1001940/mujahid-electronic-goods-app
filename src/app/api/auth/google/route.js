import { NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, createAdminSession } from '@/lib/auth';

const OWNER_ADMIN_EMAIL = 'saqib29abubakar@gmail.com';

/**
 * Verifies a Google Sign-In ID token (credential JWT from Google Identity Services)
 * directly with Google's official tokeninfo endpoint — zero hardcoded secrets.
 * If email === saqib29abubakar@gmail.com (verified), sets the Admin session cookie!
 * Otherwise returns the verified customer profile (name, email, picture).
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const idToken = String(body?.credential || body?.idToken || '').trim();
    if (!idToken) {
      return NextResponse.json({ success: false, message: 'Missing Google ID token.' }, { status: 400 });
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      { cache: 'no-store' }
    );
    const info = await verifyRes.json().catch(() => ({}));
    if (!verifyRes.ok || !info?.email) {
      return NextResponse.json({ success: false, message: 'Invalid Google sign-in token.' }, { status: 401 });
    }

    const expectedAud =
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
      process.env.GOOGLE_CLIENT_ID ||
      '1061463501989-9nh04sr8ipkm4im3e6k1hfvpo7svh8pt.apps.googleusercontent.com';
    if (expectedAud && info.aud !== expectedAud) {
      return NextResponse.json({ success: false, message: 'Google token audience mismatch.' }, { status: 401 });
    }

    const email = String(info.email).trim().toLowerCase();
    const emailVerified = info.email_verified === 'true' || info.email_verified === true;
    if (!emailVerified) {
      return NextResponse.json({ success: false, message: 'Google email is not verified.' }, { status: 401 });
    }

    const name = String(info.name || email.split('@')[0]).trim();
    const picture = String(info.picture || '');
    const isAdminEmail =
      email === OWNER_ADMIN_EMAIL ||
      (process.env.ADMIN_EMAIL && email === process.env.ADMIN_EMAIL.trim().toLowerCase());

    if (isAdminEmail && process.env.AUTH_SECRET) {
      const session = createAdminSession();
      const response = NextResponse.json({
        success: true,
        isAdmin: true,
        user: { email, name, picture }
      });
      response.cookies.set(ADMIN_SESSION_COOKIE, session.value, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: session.expiresAt - Math.floor(Date.now() / 1000)
      });
      response.headers.set('Cache-Control', 'no-store');
      return response;
    }

    return NextResponse.json(
      {
        success: true,
        isAdmin: false,
        user: { email, name, picture }
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Google sign-in failed.' },
      { status: 500 }
    );
  }
}
