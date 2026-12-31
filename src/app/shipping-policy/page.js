import Link from 'next/link';

export const metadata = { title: 'Shipping & Delivery Policy | Mujahid Electronic Goods' };

export default function ShippingPolicyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 text-slate-200">
      <div className="rounded-2xl border border-blue-800/50 bg-[#0d1d3b] p-7 space-y-4">
        <h1 className="text-2xl font-black text-white">Shipping &amp; Delivery Policy</h1>
        <p className="text-sm leading-relaxed">
          Confirmed online orders are tested and packed at Mujahid Electronic Goods and dispatched within 1–2 business days.
        </p>
        <p className="text-sm leading-relaxed">
          Estimated delivery timelines are 2–4 business days within Delhi NCR and 4–8 business days across India depending on courier serviceability.
        </p>
        <p className="text-sm leading-relaxed">
          For dispatch updates, message us on WhatsApp (<a href="https://wa.me/918802572514" target="_blank" rel="noreferrer" className="font-bold text-emerald-400 underline">Contact 1</a> or <a href="https://wa.me/918595431454" target="_blank" rel="noreferrer" className="font-bold text-emerald-400 underline">Contact 2</a>) with your Order ID.
        </p>
        <Link href="/" className="inline-block pt-2 text-xs font-bold text-sky-400 hover:underline">← Back to Home</Link>
      </div>
    </main>
  );
}
