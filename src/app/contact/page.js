import Link from 'next/link';

export const metadata = { title: 'Contact Us | Mujahid Electronic Goods' };

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 text-slate-200">
      <div className="rounded-2xl border border-blue-800/50 bg-[#0d1d3b] p-7 space-y-4">
        <div className="flex items-center gap-3">
          <img src="/shop-logo.jpg" alt="Mujahid Electronic Goods" className="h-14 w-14 rounded-xl bg-white p-1" />
          <div>
            <h1 className="text-2xl font-black text-white">Contact Us</h1>
            <p className="text-xs text-sky-400">Mujahid Electronic Goods</p>
          </div>
        </div>
        <div className="space-y-2 text-sm">
          <p><strong>Address:</strong> Shop No. 2, 165, Kanhaiya Market, Hazrat Nizamuddin, New Delhi - 110013</p>
          <p><strong>Support:</strong> WhatsApp Chat Only (tap below to message us)</p>
          <p><strong>Products:</strong> Original Ahuja &amp; Dawat PA Systems, Trimmers, Wall Clocks, Watches &amp; Audio Gear</p>
          <p><strong>Online Payments:</strong> UPI, Credit Card, Debit Card &amp; ATM Card via Razorpay</p>
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          <a
            href="https://wa.me/918802572514"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            💬 Contact 1 (WhatsApp)
          </a>
          <a
            href="https://wa.me/918595431454"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            💬 Contact 2 (WhatsApp)
          </a>
          <Link href="/" className="rounded-xl border border-blue-700 px-4 py-2 text-xs font-bold text-sky-300 hover:bg-blue-900/40">
            ← Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
