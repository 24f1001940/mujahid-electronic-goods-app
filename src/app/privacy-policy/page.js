import Link from 'next/link';

export const metadata = { title: 'Privacy Policy | Mujahid Electronic Goods' };

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 text-slate-200">
      <div className="rounded-2xl border border-blue-800/50 bg-[#0d1d3b] p-7 space-y-4">
        <h1 className="text-2xl font-black text-white">Privacy Policy</h1>
        <p className="text-xs text-sky-400">Effective Date: 22 December 2026 • Mujahid Electronic Goods</p>
        <p className="text-sm leading-relaxed">
          Mujahid Electronic Goods collects only the information necessary to process your orders and provide support, including your name, phone number, email address, and delivery address.
        </p>
        <p className="text-sm leading-relaxed">
          Online payments (UPI, Credit Card, Debit Card, ATM Card) are processed securely through encrypted payment gateways (Razorpay / UPI). We do not store card numbers, CVV codes, or UPI PINs on our servers.
        </p>
        <p className="text-sm leading-relaxed">
          We never sell or rent your personal information to third parties. For privacy requests, message us on WhatsApp: <a href="https://wa.me/918802572514" target="_blank" rel="noreferrer" className="font-bold text-emerald-400 underline">Contact 1</a> or <a href="https://wa.me/918595431454" target="_blank" rel="noreferrer" className="font-bold text-emerald-400 underline">Contact 2</a>.
        </p>
        <Link href="/" className="inline-block pt-2 text-xs font-bold text-sky-400 hover:underline">← Back to Home</Link>
      </div>
    </main>
  );
}
