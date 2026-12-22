import { NextResponse } from 'next/server';
import crypto from 'crypto';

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
    const body = await req.json().catch(() => ({}));
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: 'Missing required fields: razorpay_order_id, razorpay_payment_id, razorpay_signature'
        },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keySecret) {
      return NextResponse.json(
        { success: false, verified: false, error: 'RAZORPAY_KEY_SECRET missing on server.' },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    const expectedHex = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuf = Buffer.from(String(razorpay_signature), 'utf8');
    const expBuf = Buffer.from(expectedHex, 'utf8');
    const isMatch = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

    if (!isMatch) {
      return NextResponse.json(
        { success: false, verified: false, error: 'Signature mismatch. Payment NOT verified.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        verified: true,
        order_id: razorpay_order_id,
        payment_id: razorpay_payment_id,
        message: 'Payment signature verified successfully.'
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err) {
    console.error('POST /api/verify-payment error:', err?.message || err);
    return NextResponse.json(
      { success: false, verified: false, error: 'Internal verification error.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
