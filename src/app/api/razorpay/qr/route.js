import { NextResponse } from 'next/server';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store'
};

function getRazorpayAuthHeader() {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  if (!keyId || !keySecret) return null;
  return {
    keyId,
    header: 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64')
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * POST /api/razorpay/qr
 * Creates a live single-use Razorpay Payment Link for POS billing.
 * The returned short_url is rendered as a scannable QR code on POS (web + Android).
 * Scanning opens Razorpay's official UPI (GPay / PhonePe / Paytm / BHIM) + Cards + Netbanking page.
 */
export async function POST(req) {
  try {
    const auth = getRazorpayAuthHeader();
    if (!auth) {
      return NextResponse.json(
        { error: 'Razorpay credentials are not configured on server.' },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawAmount = Number(body?.amount);
    const amountPaise = Math.round(rawAmount);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return NextResponse.json(
        { error: 'Minimum QR payment amount is ₹1 (100 paise).' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const customerName = String(body?.customerName || '').trim().slice(0, 80);
    const customerPhone = String(body?.customerPhone || '').replace(/\D/g, '').slice(-10);
    const description = String(body?.description || 'Mujahid Electronic Goods - POS Bill').slice(0, 120);
    const referenceId = String(body?.receipt || `POS-${Date.now()}`).slice(0, 40);

    const payload = {
      amount: amountPaise,
      currency: 'INR',
      accept_partial: false,
      description,
      reference_id: referenceId,
      notify: { sms: false, email: false },
      reminder_enable: false
    };
    if (customerName || customerPhone.length === 10) {
      payload.customer = {
        ...(customerName ? { name: customerName } : {}),
        ...(customerPhone.length === 10 ? { contact: `+91${customerPhone}` } : {})
      };
    }

    const res = await fetch('https://api.razorpay.com/v1/payment_links', {
      method: 'POST',
      headers: {
        Authorization: auth.header,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.description || 'Could not create Razorpay live QR payment link.';
      return NextResponse.json({ error: msg }, { status: res.status === 401 ? 401 : 500, headers: CORS_HEADERS });
    }

    return NextResponse.json(
      {
        qr_id: data.id,
        short_url: data.short_url,
        status: data.status,
        amount: data.amount,
        currency: data.currency,
        reference_id: data.reference_id,
        provider: 'razorpay_payment_link'
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err) {
    console.error('POST /api/razorpay/qr error:', err?.message || err);
    return NextResponse.json(
      { error: err?.message || 'Internal error creating Razorpay QR.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

/**
 * GET /api/razorpay/qr?id=plink_xxx
 * Polls Razorpay Payment Link status. Returns paid: true + payment_id once customer pays.
 */
export async function GET(req) {
  try {
    const auth = getRazorpayAuthHeader();
    if (!auth) {
      return NextResponse.json(
        { error: 'Razorpay credentials are not configured on server.' },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = String(searchParams.get('id') || '').trim();
    if (!id || !/^plink_[A-Za-z0-9]+$/.test(id)) {
      return NextResponse.json({ error: 'Invalid or missing Razorpay QR ID.' }, { status: 400, headers: CORS_HEADERS });
    }

    const res = await fetch(`https://api.razorpay.com/v1/payment_links/${encodeURIComponent(id)}`, {
      method: 'GET',
      headers: { Authorization: auth.header },
      cache: 'no-store'
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.error?.description || 'Failed to check payment status.' },
        { status: res.status === 401 ? 401 : 500, headers: CORS_HEADERS }
      );
    }

    const paid = data.status === 'paid' || (Number(data.amount_paid) >= Number(data.amount) && Number(data.amount) > 0);
    const payments = Array.isArray(data.payments) ? data.payments : [];
    const latestPayment = payments[payments.length - 1] || null;

    return NextResponse.json(
      {
        qr_id: data.id,
        status: data.status,
        paid,
        amount: data.amount,
        amount_paid: data.amount_paid || 0,
        payment_id: latestPayment?.payment_id || '',
        method: latestPayment?.method || 'upi'
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err) {
    console.error('GET /api/razorpay/qr error:', err?.message || err);
    return NextResponse.json(
      { error: err?.message || 'Internal error checking Razorpay QR status.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

/**
 * DELETE /api/razorpay/qr?id=plink_xxx
 * Cancels an unpaid Razorpay QR payment link so it cannot be accidentally paid later.
 */
export async function DELETE(req) {
  try {
    const auth = getRazorpayAuthHeader();
    if (!auth) {
      return NextResponse.json({ error: 'Razorpay credentials missing.' }, { status: 401, headers: CORS_HEADERS });
    }
    const { searchParams } = new URL(req.url);
    const id = String(searchParams.get('id') || '').trim();
    if (!id || !/^plink_[A-Za-z0-9]+$/.test(id)) {
      return NextResponse.json({ error: 'Invalid QR ID.' }, { status: 400, headers: CORS_HEADERS });
    }
    const res = await fetch(`https://api.razorpay.com/v1/payment_links/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      headers: { Authorization: auth.header }
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(
      { cancelled: res.ok, status: data.status || (res.ok ? 'cancelled' : 'error') },
      { status: res.ok ? 200 : 400, headers: CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json({ error: err?.message || 'Cancel error.' }, { status: 500, headers: CORS_HEADERS });
  }
}
