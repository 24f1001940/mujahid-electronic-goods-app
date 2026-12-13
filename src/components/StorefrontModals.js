// src/components/StorefrontModals.js
'use client';

import React, { useState } from 'react';
import {
  X, ShieldCheck, Star, Wallet, Gift, MapPin,
  ChevronLeft, ChevronRight, User, ShoppingBag, CheckCircle2
} from 'lucide-react';
import { SHOP_CONFIG } from '@/lib/db';

export function getPricingMeta(prod) {
  const price = Number(prod.displayPrice) || 0;
  const mrp = Number(prod.mrp) > price ? Number(prod.mrp) : Math.ceil((price * 1.25) / 10) * 10;
  const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  return { price, mrp, discountPct };
}

export function ProductDetailModal({
  product,
  allProducts,
  onClose,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  getProductName
}) {
  if (!product) return null;
  const gallery = Array.from(new Set([product.image, ...(product.images || [])].filter(Boolean)));
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const { price, mrp, discountPct } = getPricingMeta(product);

  const similarProducts = allProducts
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 4);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <span className="text-xs font-black uppercase tracking-wider text-emerald-500">{product.category}</span>
          <button onClick={onClose} className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Multi-Image Gallery */}
            <div className="space-y-3">
              <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <img src={gallery[activeImgIdx] || product.image} alt={product.name} className="w-full h-full object-contain" />
                {discountPct > 0 && (
                  <span className="absolute top-3 left-3 bg-rose-600 text-white text-xs font-black px-2.5 py-1 rounded-full shadow">
                    {discountPct}% OFF
                  </span>
                )}
                {gallery.length > 1 && (
                  <>
                    <button
                      onClick={() => setActiveImgIdx((i) => (i - 1 + gallery.length) % gallery.length)}
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setActiveImgIdx((i) => (i + 1) % gallery.length)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {gallery.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {gallery.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImgIdx(idx)}
                      className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                        idx === activeImgIdx ? 'border-emerald-500' : 'border-transparent opacity-60'
                      }`}
                    >
                      <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Details (No Stock Shown to Customers) */}
            <div className="flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-snug">
                  {getProductName(product)}
                </h2>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-3xl font-black text-emerald-500">₹{price.toLocaleString('en-IN')}</span>
                    <span className="text-sm text-slate-400 line-through">₹{mrp.toLocaleString('en-IN')}</span>
                    {discountPct > 0 && (
                      <span className="text-xs font-black text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-md">
                        Save ₹{(mrp - price).toLocaleString('en-IN')} ({discountPct}% OFF)
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">Inclusive of shop quality testing</p>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/10 text-cyan-400 font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" /> {product.warranty || 'Standard Warranty'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Genuine Product
                  </span>
                </div>

                <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {product.description ||
                    `Original ${product.name} available at ${SHOP_CONFIG.name}, ${SHOP_CONFIG.address}. Tested before dispatch with reliable local warranty and repair support.`}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  onClick={() => { onAddToCart(product); onClose(); }}
                  className="bg-slate-200 dark:bg-slate-700 hover:bg-emerald-500/20 font-bold py-3 rounded-xl text-xs sm:text-sm cursor-pointer"
                >
                  + Add to Cart
                </button>
                <button
                  onClick={() => { onClose(); onBuyNow(product); }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow cursor-pointer"
                >
                  Buy Now →
                </button>
              </div>
            </div>
          </div>

          {similarProducts.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-black text-sm uppercase tracking-wider text-slate-400">Similar Products</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {similarProducts.map((sim) => {
                  const simMeta = getPricingMeta(sim);
                  return (
                    <button
                      key={sim.id}
                      onClick={() => { setActiveImgIdx(0); onSelectProduct(sim); }}
                      className="text-left p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 transition cursor-pointer"
                    >
                      <img src={sim.image} alt={sim.name} className="w-full h-24 object-cover rounded-xl mb-2" />
                      <p className="text-xs font-bold line-clamp-2">{getProductName(sim)}</p>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="text-xs font-black text-emerald-500">₹{simMeta.price}</span>
                        <span className="text-[10px] text-slate-400 line-through">₹{simMeta.mrp}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CustomerAuthWalletModal({
  customer,
  customerOrders = [],
  onClose,
  onLogin,
  onSignup,
  onUpdateProfile,
  onLogout,
  onSubmitGoogleReview,
  onRequestRedeem
}) {
  const [mode, setMode] = useState('login');
  const [profileTab, setProfileTab] = useState('profile'); // 'profile' | 'orders' | 'wallet'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Profile Edit State
  const [editName, setEditName] = useState(customer?.name || '');
  const [editEmail, setEditEmail] = useState(customer?.email || '');
  const [editAddress, setEditAddress] = useState(customer?.address || '');

  // Wallet & Review State
  const [reviewerName, setReviewerName] = useState(customer?.name || '');
  const [redeemUpi, setRedeemUpi] = useState('');

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4 my-auto">
        <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 className="font-black text-lg flex items-center gap-2">
            <User className="w-5 h-5 text-emerald-500" />
            {customer ? `My Profile — ${customer.name}` : mode === 'login' ? 'Customer Login' : 'Create Customer Account'}
          </h3>
          <button onClick={onClose} className="p-1 text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        {!customer ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (mode === 'login') onLogin({ phone, password });
              else onSignup({ name, phone, email, password });
            }}
            className="space-y-3"
          >
            {mode === 'signup' && (
              <input type="text" required placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs outline-none" />
            )}
            <input type="tel" required placeholder="10-Digit Mobile Number" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs outline-none" />
            {mode === 'signup' && (
              <input type="email" placeholder="Email (Optional)" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs outline-none" />
            )}
            <input type="password" required placeholder="Password / PIN" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs outline-none" />
            <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl text-xs cursor-pointer">
              {mode === 'login' ? 'Login to Profile & Wallet' : 'Sign Up & Get Account'}
            </button>
            <button type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')} className="w-full text-xs text-emerald-500 font-bold py-1 cursor-pointer">
              {mode === 'login' ? 'New customer? Create an account' : 'Already have an account? Login'}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Customer Profile Tabs */}
            <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl text-xs font-bold">
              <button onClick={() => setProfileTab('profile')} className={`py-2 rounded-xl cursor-pointer ${profileTab === 'profile' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}>
                👤 Profile
              </button>
              <button onClick={() => setProfileTab('orders')} className={`py-2 rounded-xl cursor-pointer ${profileTab === 'orders' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}>
                🛍️ Orders ({customerOrders.length})
              </button>
              <button onClick={() => setProfileTab('wallet')} className={`py-2 rounded-xl cursor-pointer ${profileTab === 'wallet' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}>
                💰 Wallet (₹{customer.walletBalance || 0})
              </button>
            </div>

            {/* TAB 1: PROFILE INFO */}
            {profileTab === 'profile' && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase font-bold">Full Name</label>
                    <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 outline-none" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase font-bold">Mobile Number (Verified)</label>
                    <input value={customer.phone} disabled className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-400 outline-none" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase font-bold">Email</label>
                    <input value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="your@email.com" className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 outline-none" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase font-bold">Saved Delivery Address</label>
                    <textarea rows={2} value={editAddress} onChange={(e) => setEditAddress(e.target.value)} placeholder="House No, Street, Area, City..." className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 outline-none" />
                  </div>
                  <button
                    onClick={() => onUpdateProfile({ name: editName, email: editEmail, address: editAddress })}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl cursor-pointer"
                  >
                    Save Profile Changes
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: MY ORDERS HISTORY */}
            {profileTab === 'orders' && (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {customerOrders.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">You haven&apos;t placed any orders yet.</p>
                ) : customerOrders.map((ord) => (
                  <div key={ord.id || ord.orderNo} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-emerald-500">{ord.orderNo}</span>
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 font-bold text-[10px]">{ord.status}</span>
                    </div>
                    <p className="text-slate-400 text-[11px]">{ord.items?.map(i => `${i.qty}x ${i.name}`).join(', ')}</p>
                    <div className="flex justify-between items-center pt-1 border-t border-slate-200 dark:border-slate-700">
                      <span className="text-[11px] text-slate-400">Payment: <b>{ord.paymentMethod || 'Online'}</b></span>
                      <span className="font-black text-sm">₹{ord.total}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: WALLET & ₹50 GOOGLE REVIEW */}
            {profileTab === 'wallet' && (
              <div className="space-y-3.5">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-800 text-white flex justify-between items-center">
                  <div>
                    <p className="text-xs text-emerald-100">Available Wallet Balance</p>
                    <p className="text-3xl font-black mt-0.5">₹{customer.walletBalance || 0}</p>
                  </div>
                  <Gift className="w-10 h-10 text-emerald-200 opacity-80" />
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-black text-amber-400">
                    <Star className="w-4 h-4 fill-amber-400" /> Earn ₹50 — Google Maps Review
                  </div>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Mujahid+Electronic+Goods+Kanhaiya+Market+Hazrat+Nizamuddin+Delhi"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full bg-blue-600/20 text-blue-400 border border-blue-500/30 font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5" /> Open Google Maps to Write Review
                  </a>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Your Google Reviewer Name" value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs outline-none" />
                    <button onClick={() => onSubmitGoogleReview(reviewerName)} className="bg-emerald-600 text-white font-bold px-3 py-2 rounded-xl text-xs cursor-pointer">
                      Submit
                    </button>
                  </div>
                </div>

                {(customer.walletBalance || 0) >= 50 && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
                    <p className="text-xs font-bold">Redeem Wallet to UPI</p>
                    <div className="flex gap-2">
                      <input type="text" placeholder="Enter your UPI ID (e.g. name@ybl)" value={redeemUpi} onChange={(e) => setRedeemUpi(e.target.value)} className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs outline-none" />
                      <button onClick={() => onRequestRedeem(redeemUpi)} className="bg-amber-500 text-slate-950 font-bold px-3 py-2 rounded-xl text-xs cursor-pointer">
                        Redeem ₹{customer.walletBalance}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button onClick={onLogout} className="w-full bg-slate-200 dark:bg-slate-800 text-xs font-bold py-2.5 rounded-xl cursor-pointer">
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}