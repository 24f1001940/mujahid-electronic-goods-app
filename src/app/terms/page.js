import Link from 'next/link';

export const metadata = { title: 'Terms & Conditions | Mujahid Electronic Goods' };

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 text-slate-200">
      <div className="rounded-2xl border border-blue-800/50 bg-[#0d1d3b] p-7 space-y-4">
        <h1 className="text-2xl font-black text-white">Terms &amp; Conditions</h1>
        <p className="text-xs text-sky-400">Mujahid Electronic Goods • Hazrat Nizamuddin, New Delhi - 110013</p>
        <p className="text-sm leading-relaxed">
          By browsing or placing an order on Mujahid Electronic Goods (website or Android app), you agree to provide accurate contact and delivery details and complete payment via approved online methods (UPI, Credit Card, Debit Card, or ATM Card).
        </p>
        <p className="text-sm leading-relaxed">
          All product prices are listed in Indian Rupees (INR). Product warranty coverage is specified per item. Availability and pricing may be updated without prior notice.
        </p>
        <p className="text-sm leading-relaxed">
          All disputes are subject to the jurisdiction of courts in New Delhi, India.
        </p>
        <Link href="/" className="inline-block pt-2 text-xs font-bold text-sky-400 hover:underline">← Back to Home</Link>
      </div>
    </main>
  );
}
