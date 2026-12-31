import Link from 'next/link';

export const metadata = { title: 'Refund & Cancellation Policy | Mujahid Electronic Goods' };

export default function RefundPolicyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 text-slate-200">
      <div className="rounded-2xl border border-blue-800/50 bg-[#0d1d3b] p-7 space-y-4">
        <h1 className="text-2xl font-black text-white">Refund &amp; Cancellation Policy</h1>
        <p className="text-sm leading-relaxed">
          <strong>Cancellation:</strong> Orders can be cancelled before dispatch by messaging us on WhatsApp (<a href="https://wa.me/918802572514" target="_blank" rel="noreferrer" className="font-bold text-emerald-400 underline">Contact 1</a> or <a href="https://wa.me/918595431454" target="_blank" rel="noreferrer" className="font-bold text-emerald-400 underline">Contact 2</a>) with your Order ID.
        </p>
        <p className="text-sm leading-relaxed">
          <strong>Returns &amp; Replacements:</strong> Damaged-in-transit or defective items must be reported within 48 hours of delivery with an unboxing video for replacement or refund approval.
        </p>
        <p className="text-sm leading-relaxed">
          <strong>Refund Timeline:</strong> Approved refunds are processed back to the original payment method (UPI / Card / Bank Account) within 5–7 business days.
        </p>
        <Link href="/" className="inline-block pt-2 text-xs font-bold text-sky-400 hover:underline">← Back to Home</Link>
      </div>
    </main>
  );
}
