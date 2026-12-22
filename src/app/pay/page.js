'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import Link from 'next/link';

export default function PayPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('10');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const qAmt = params.get('amount');
    const qName = params.get('name');
    const qPhone = params.get('phone');
    if (qAmt && Number(qAmt) >= 1) setAmount(qAmt);
    if (qName) setName(qName);
    if (qPhone) setPhone(qPhone);
  }, []);

  async function handlePay() {
    const amountPaise = Math.round(Number(amount) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      setStatus({ ok: false, text: 'Minimum order amount is ₹1 (100 paise).' });
      return;
    }
    setLoading(true);
    setStatus({ ok: true, text: 'Creating secure Razorpay order...' });
    try {
      const res = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: `MEG-${Date.now()}`
        })
      });
      const data = await res.json();
      if (!res.ok || !data.order_id) {
        throw new Error(data.error || 'Could not create order');
      }

      const rzp = new window.Razorpay({
        key: data.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: data.amount,
        currency: data.currency,
        name: 'Mujahid Electronic Goods',
        description: 'Online Order Payment',
        order_id: data.order_id,
        prefill: { name: name || 'Customer', contact: phone || '' },
        theme: { color: '#1d4ed8' },
        retry: { enabled: true, max_count: 3 },
        config: {
          display: {
            blocks: {
              upi_block: {
                name: 'Pay via UPI (GPay / PhonePe / Paytm / BHIM)',
                instruments: [{ method: 'upi' }]
              },
              card_block: {
                name: 'Credit / Debit / ATM Card',
                instruments: [{ method: 'card' }]
              },
              other_block: {
                name: 'Netbanking & Wallets',
                instruments: [{ method: 'netbanking' }, { method: 'wallet' }]
              }
            },
            sequence: ['block.upi_block', 'block.card_block', 'block.other_block'],
            preferences: { show_default_blocks: true }
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
            setStatus({ ok: false, text: 'Payment cancelled by user.' });
          }
        },
        handler: async (response) => {
          try {
            const vRes = await fetch('/api/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              })
            });
            const vData = await vRes.json();
            if (vRes.ok && vData.verified) {
              setStatus({
                ok: true,
                text: `✓ Payment Verified! Payment ID: ${response.razorpay_payment_id} | Order ID: ${response.razorpay_order_id}`
              });
            } else {
              setStatus({ ok: false, text: vData.error || 'Signature verification failed.' });
            }
          } catch (e) {
            setStatus({ ok: false, text: 'Verification error: ' + e.message });
          } finally {
            setLoading(false);
          }
        }
      });
      rzp.on('payment.failed', (resp) => {
        setLoading(false);
        setStatus({ ok: false, text: resp?.error?.description || 'Payment failed.' });
      });
      rzp.open();
    } catch (e) {
      setLoading(false);
      setStatus({ ok: false, text: e.message });
    }
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <div className="rounded-2xl border border-blue-800/50 bg-[#0d1d3b] p-6 shadow-xl">
        <div className="mb-5 flex items-center gap-3">
          <img src="/shop-logo.jpg" alt="Mujahid Electronic Goods" className="h-12 w-12 rounded-xl bg-white p-1" />
          <div>
            <h1 className="text-xl font-extrabold text-white">Online Order Payment</h1>
            <p className="text-xs font-semibold text-sky-400">UPI • Credit Card • Debit Card • ATM Card</p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Customer Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="w-full rounded-xl border border-blue-800/60 bg-[#081226] px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Mobile Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="w-full rounded-xl border border-blue-800/60 bg-[#081226] px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Amount (₹ INR)</label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-blue-800/60 bg-[#081226] px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
            />
          </div>

          <button
            disabled={loading}
            onClick={handlePay}
            className="mt-2 w-full rounded-xl bg-blue-600 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:bg-blue-500 disabled:opacity-60"
          >
            {loading ? 'Processing...' : `Pay ₹${amount || 0} with Razorpay`}
          </button>

          {status && (
            <div
              className={`rounded-xl border p-3 text-xs font-semibold ${
                status.ok
                  ? 'border-sky-400/60 bg-sky-500/15 text-sky-100'
                  : 'border-red-500/60 bg-red-500/15 text-red-200'
              }`}
            >
              {status.text}
            </div>
          )}
        </div>

        <Link href="/" className="mt-5 inline-block text-xs font-bold text-sky-400 hover:underline">
          ← Back to Storefront
        </Link>
      </div>
    </main>
  );
}
