import { NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  createAdminSession,
  verifyAdminCredentials
} from '@/lib/auth';

const loginAttempts = new Map();
const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const MAX_LOGIN_BODY_BYTES = 4_096;

function loginRateLimitKey(request) {
  return (request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown')
    .split(',')[0]
    .trim();
}

function isRateLimited(key) {
  const now = Date.now();
  const record = loginAttempts.get(key);
  if (!record || now - record.startedAt >= ATTEMPT_WINDOW_MS) {
    loginAttempts.set(key, { startedAt: now, count: 0 });
  }
  const current = loginAttempts.get(key);
  current.count += 1;
  return current.count > MAX_LOGIN_ATTEMPTS;
}

export async function POST(request) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_LOGIN_BODY_BYTES) {
    return NextResponse.json({ success: false, message: 'Request is too large.' }, { status: 413 });
  }
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return NextResponse.json({ success: false, message: 'Request origin is not allowed.' }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ success: false, message: 'Request origin is invalid.' }, { status: 403 });
    }
  }
  const rateLimitKey = loginRateLimitKey(request);
  if (isRateLimited(rateLimitKey)) {
    return NextResponse.json(
      { success: false, message: 'Too many sign-in attempts. Please wait and try again.' },
      { status: 429, headers: { 'Retry-After': '600', 'Cache-Control': 'no-store' } }
    );
  }

  let body;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > MAX_LOGIN_BODY_BYTES) {
      return NextResponse.json({ success: false, message: 'Request is too large.' }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request body.' }, { status: 400 });
  }

  const email = typeof body?.email === 'string' && body.email.length <= 254 ? body.email : '';
  const password = typeof body?.password === 'string' && body.password.length <= 256 ? body.password : '';

  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || !process.env.AUTH_SECRET) {
    return NextResponse.json(
      { success: false, message: 'Admin authentication is not configured on the server.' },
      { status: 503 }
    );
  }

  if (!verifyAdminCredentials(email, password)) {
    return NextResponse.json({ success: false, message: 'Incorrect admin credentials.' }, { status: 401 });
  }
  loginAttempts.delete(rateLimitKey);

  const session = createAdminSession();
  const response = NextResponse.json({ success: true });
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
