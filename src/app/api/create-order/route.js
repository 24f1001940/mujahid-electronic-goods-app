import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req) {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: 'Razorpay credentials are not configured on server.' },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawAmount = Number(body?.amount);
    const currency = String(body?.currency || 'INR').toUpperCase();
    const receipt = String(body?.receipt || `MEG-${Date.now()}`).slice(0, 40);

    if (!Number.isFinite(rawAmount) || Math.round(rawAmount) < 100) {
      return NextResponse.json(
        { error: 'Invalid amount. Minimum order amount is 100 paise (INR 1.00).' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const order = await razorpay.orders.create({
      amount: Math.round(rawAmount),
      currency,
      receipt
    });

    return NextResponse.json(
      {
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        key_id: keyId
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err) {
    const msg = String(err?.error?.description || err?.message || 'Could not create Razorpay order');
    const isAuth =
      err?.statusCode === 401 || msg.toLowerCase().includes('authentication failed');
    console.error('POST /api/create-order error:', msg);
    return NextResponse.json(
      { error: isAuth ? 'Razorpay authentication failed.' : msg },
      { status: isAuth ? 401 : 500, headers: CORS_HEADERS }
    );
  }
}
