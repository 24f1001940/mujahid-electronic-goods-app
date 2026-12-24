// src/app/layout.js
import './globals.css';
import Link from 'next/link';

export const metadata = {
  title: 'Mujahid Electronic Goods',
  description: 'Official storefront for Mujahid Electronic Goods, Shop No. 2, 165, Kanhaiya Market, Hazrat Nizamuddin, New Delhi - 110013. Contact us on WhatsApp.',
  manifest: '/manifest.json',
  icons: {
    icon: '/shop-logo.jpg',
    shortcut: '/shop-logo.jpg',
    apple: '/shop-logo.jpg'
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col antialiased" suppressHydrationWarning>
        <div className="flex-1">{children}</div>

        {/* Global Footer — WhatsApp-only customer support */}
        <footer className="mt-10 border-t border-blue-900/60 bg-[#040914] px-5 py-8 text-slate-300">
          <div className="mx-auto flex max-w-6xl flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-md space-y-2">
              <div className="flex items-center gap-3">
                <img src="/shop-logo.jpg" alt="Mujahid Electronic Goods" className="h-10 w-10 rounded-xl bg-white p-0.5" />
                <span className="text-lg font-black text-white">Mujahid Electronic Goods</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                Shop No. 2, 165, Kanhaiya Market, Hazrat Nizamuddin, New Delhi - 110013
              </p>
              <a
                href="https://wa.me/918802572514?text=Assalamu%20Alaikum%2C%20I%20have%20an%20inquiry%20about%20Mujahid%20Electronic%20Goods."
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-600/30 transition"
              >
                💬 Contact on WhatsApp
              </a>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-sky-300">
              <Link href="/pay" className="hover:underline">Pay Online (Razorpay)</Link>
              <Link href="/contact" className="hover:underline">Contact Us</Link>
              <Link href="/privacy-policy" className="hover:underline">Privacy Policy</Link>
              <Link href="/terms" className="hover:underline">Terms &amp; Conditions</Link>
              <Link href="/refund-policy" className="hover:underline">Refund &amp; Cancellation</Link>
              <Link href="/shipping-policy" className="hover:underline">Shipping Policy</Link>
            </div>
          </div>
          <p className="mx-auto mt-6 max-w-6xl border-t border-blue-900/40 pt-4 text-[11px] text-slate-500">
            © 2026 Mujahid Electronic Goods. Online payments powered by UPI &amp; Razorpay (Credit Card, Debit Card, ATM Card, UPI).
          </p>
        </footer>
      </body>
    </html>
  );
}
