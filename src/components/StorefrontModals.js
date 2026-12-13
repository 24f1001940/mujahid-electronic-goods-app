// src/components/StorefrontModals.js
'use client';

import React from 'react';
import {
  X, ShieldCheck, Truck, ShoppingBag, Tag, Coins, Star,
  ExternalLink, CheckCircle2, User, Phone, MapPin, Gift
} from 'lucide-react';
import { SHOP_CONFIG, STORE_COUPONS } from '@/lib/db';

export function getPricingMeta(prod) {
  const sell = Number(prod.displayPrice) || 0;
  const rawMrp = Number(prod.mrp) || 0;
  const mrp = rawMrp > sell ? rawMrp : Math.round((sell * 1.25) / 10) * 10;
  const offPercent = mrp > sell ? Math.round(((mrp - sell) / mrp) * 100) : 0;
  return { sell, mrp, offPercent };
}

export default function StorefrontModals({
  // Product Detail Modal
  selectedProductModal,
  setSelectedProductModal,
  selectedModalImageIdx,
  setSelectedModalImageIdx,
  similarProducts,
  getProductName,
  addToPublicCart,
  handlePublicBuyNow,

  // Customer Auth Modal
  showCustomerAuthModal,
  setShowCustomerAuthModal,
  customerAuthMode,
  setCustomerAuthMode,
  custAuthForm,
  setCustAuthForm,
  handleCustomerAuthSubmit,

  // Wallet & Review Modal
  showWalletModal,
  setShowWalletModal,
  activeCustomer,
  reviewLinkInput,
  setReviewLinkInput,
  handleSubmitReviewForCoins,
  redeemUpiInput,
  setRedeemUpiInput,
  redeemAmountInput,
  setRedeemAmountInput,
  handleWhatsAppRedeemCoins,
  customerWalletHistory,

  // Public Cart & Parcel Checkout Modal
  showPublicCartModal,
  setShowPublicCartModal,
  publicCart,
  setPublicCart,
  appliedCoupon,
  setAppliedCoupon,
  couponInput,
  setCouponInput,
  useWalletInCart,
  setUseWalletInCart,
  publicCheckout,
  setPublicCheckout,
  sendPublicCartToWhatsApp
}) {
  const mapsQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(SHOP_CONFIG.mapsUrl)}`;

  // Cart Calculations
  const cartSubtotal = publicCart.reduce((sum, i) => sum + i.qty * Number(i.displayPrice || 0), 0);
  const couponDiscount =
    appliedCoupon && cartSubtotal >= appliedCoupon.minOrder ? appliedCoupon.discount : 0;
  const maxWalletUsable = activeCustomer ? Number(activeCustomer.walletCoins) || 0 : 0;
  const walletDiscount = useWalletInCart
    ? Math.min(maxWalletUsable, Math.max(0, cartSubtotal - couponDiscount))
    : 0;
  const finalCartPayable = Math.max(0, cartSubtotal - couponDiscount - walletDiscount);

  const checkoutQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=${encodeURIComponent(
    `upi://pay?pa=${SHOP_CONFIG.primaryUpi}&pn=${encodeURIComponent(SHOP_CONFIG.name)}&am=${finalCartPayable}&cu=INR`
  )}`;

  const handleApplyCouponCode = () => {
    const code = couponInput.trim().toUpperCase();
    const found = STORE_COUPONS.find((c) => c.code === code);
    if (!found) return alert('Invalid coupon code! Try SAVE50, DAWAT100, or BULK200.');
    if (cartSubtotal < found.minOrder) {
      return alert(`Minimum order of ₹${found.minOrder} required for ${found.code}.`);
    }
    setAppliedCoupon(found);
  };

  return (
    <>
      {/* ==================== 1. PRODUCT DETAIL MODAL (MULTI-IMAGE + SIMILAR PRODUCTS) ==================== */}
      {selectedProductModal && (() => {
        const allImages = [
          selectedProductModal.image,
          ...(Array.isArray(selectedProductModal.extraImages) ? selectedProductModal.extraImages : [])
        ].filter(Boolean);
        const currentImg = allImages[selectedModalImageIdx] || allImages[0];
        const { sell, mrp, offPercent } = getPricingMeta(selectedProductModal);

        return (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl p-4 sm:p-6 space-y-6">
              <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-500">
                  {selectedProductModal.category}
                </span>
                <button
                  onClick={() => setSelectedProductModal(null)}
                  className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left: Main Image + Thumbnails */}
                <div className="space-y-3">
                  <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <img src={currentImg} alt={selectedProductModal.name} className="w-full h-full object-cover" />
                    {offPercent > 0 && (
                      <span className="absolute top-3 left-3 bg-emerald-600 text-white text-xs font-black px-3 py-1 rounded-full shadow">
                        {offPercent}% OFF
                      </span>
                    )}
                  </div>
                  {allImages.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {allImages.map((imgUrl, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedModalImageIdx(idx)}
                          className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                            idx === selectedModalImageIdx ? 'border-emerald-500' : 'border-transparent opacity-70'
                          }`}
                        >
                          <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right: Product Info, Pricing, Actions */}
                <div className="flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <h2 className="text-xl sm:text-2xl font-black leading-tight">
                      {getProductName(selectedProductModal)}
                    </h2>
                    <div className="flex items-baseline gap-3">
                      <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                        ₹{sell.toLocaleString('en-IN')}
                      </span>
                      <span className="text-base line-through text-slate-400">
                        ₹{mrp.toLocaleString('en-IN')}
                      </span>
                      {offPercent > 0 && (
                        <span className="text-xs font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-lg">
                          Save ₹{(mrp - sell).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                        {selectedProductModal.warranty || 'Standard Warranty'}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-cyan-400" />
                        All-India Parcel & Shop Pickup
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      {selectedProductModal.description ||
                        'Genuine quality product from Mujahid Electronic Goods, Kanhaiya Market, Hazrat Nizamuddin, Delhi-13. Tested before dispatch.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <button
                      onClick={() => {
                        addToPublicCart(selectedProductModal);
                        setSelectedProductModal(null);
                        setShowPublicCartModal(true);
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow cursor-pointer"
                    >
                      + Add to Cart
                    </button>
                    <button
                      onClick={() => handlePublicBuyNow(selectedProductModal)}
                      className="bg-slate-900 dark:bg-slate-700 hover:opacity-90 text-white font-bold py-3 rounded-xl text-xs sm:text-sm cursor-pointer"
                    >
                      💬 WhatsApp Buy
                    </button>
                  </div>
                </div>
              </div>

              {/* Similar Products Section */}
              {similarProducts.length > 0 && (
                <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
                  <h3 className="font-black text-sm uppercase tracking-wider text-slate-500">
                    Similar Products You May Like
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {similarProducts.map((sim) => {
                      const sp = getPricingMeta(sim);
                      return (
                        <div
                          key={sim.id}
                          onClick={() => {
                            setSelectedProductModal(sim);
                            setSelectedModalImageIdx(0);
                          }}
                          className="cursor-pointer bg-slate-50 dark:bg-slate-800/80 rounded-2xl p-2.5 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 transition"
                        >
                          <img src={sim.image} alt={sim.name} className="w-full h-24 object-cover rounded-xl" />
                          <p className="font-bold text-xs mt-2 line-clamp-2">{getProductName(sim)}</p>
                          <div className="flex items-baseline gap-1.5 mt-1">
                            <span className="font-black text-sm text-emerald-500">₹{sp.sell}</span>
                            <span className="text-[10px] line-through text-slate-400">₹{sp.mrp}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ==================== 2. CUSTOMER LOGIN / SIGN-UP MODAL ==================== */}
      {showCustomerAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCustomerAuthSubmit}
            className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-sm w-full border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-black text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-emerald-500" />
                {customerAuthMode === 'login' ? 'Customer Login' : 'Create Customer Account'}
              </h3>
              <button type="button" onClick={() => setShowCustomerAuthModal(false)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setCustomerAuthMode('login')}
                className={`py-2 rounded-lg cursor-pointer ${customerAuthMode === 'login' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setCustomerAuthMode('signup')}
                className={`py-2 rounded-lg cursor-pointer ${customerAuthMode === 'signup' ? 'bg-emerald-600 text-white' : 'text-slate-400'}`}
              >
                Sign Up
              </button>
            </div>

            {customerAuthMode === 'signup' && (
              <input
                type="text"
                placeholder="Full Name"
                value={custAuthForm.name}
                onChange={(e) => setCustAuthForm({ ...custAuthForm, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs outline-none"
                required
              />
            )}

            <input
              type="tel"
              placeholder="10-Digit Mobile Number"
              value={custAuthForm.phone}
              onChange={(e) => setCustAuthForm({ ...custAuthForm, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs outline-none"
              required
            />

            <input
              type="password"
              placeholder="4-Digit PIN (e.g. 1234)"
              value={custAuthForm.pin}
              onChange={(e) => setCustAuthForm({ ...custAuthForm, pin: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs outline-none"
              required
            />

            {customerAuthMode === 'signup' && (
              <input
                type="text"
                placeholder="Delivery Address (Optional)"
                value={custAuthForm.address}
                onChange={(e) => setCustAuthForm({ ...custAuthForm, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs outline-none"
              />
            )}

            <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs shadow cursor-pointer">
              {customerAuthMode === 'login' ? 'Login to Store & Wallet' : 'Sign Up & Activate Wallet'}
            </button>
          </form>
        </div>
      )}

      {/* ==================== 3. WALLET COINS & GOOGLE MAPS REVIEW QR MODAL ==================== */}
      {showWalletModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl space-y-5">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-black text-lg flex items-center gap-2">
                <Coins className="w-5 h-5 text-amber-400" /> Rewards Wallet & Review Cash
              </h3>
              <button onClick={() => setShowWalletModal(false)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Balance Card */}
            <div className="rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 p-5 text-slate-950 flex justify-between items-center shadow-lg">
              <div>
                <p className="text-xs font-bold uppercase opacity-80">Available Wallet Balance</p>
                <p className="text-3xl font-black mt-0.5">
                  ₹{activeCustomer ? Number(activeCustomer.walletCoins || 0) : 0}
                </p>
                <p className="text-[11px] font-semibold mt-1">
                  {activeCustomer ? `${activeCustomer.name} (${activeCustomer.phone})` : 'Login to earn & use coins'}
                </p>
              </div>
              <Gift className="w-10 h-10 opacity-80" />
            </div>

            {/* Step 1: Google Maps Review QR -> Earn ₹50 */}
            <form onSubmit={handleSubmitReviewForCoins} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase bg-emerald-500/15 text-emerald-500 px-2 py-0.5 rounded-full">
                    Earn ₹50 Wallet Coins
                  </span>
                  <h4 className="font-bold text-sm">Rate Us on Google Maps & Get ₹50!</h4>
                  <p className="text-xs text-slate-400">
                    Scan the QR or open Google Maps, post a good review, and paste your review link below. Once verified by our shop, ₹50 goes to your wallet!
                  </p>
                  <a
                    href={SHOP_CONFIG.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 hover:underline pt-1"
                  >
                    Open Shop on Google Maps <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <img src={mapsQrUrl} alt="Google Maps QR" className="w-24 h-24 rounded-xl bg-white p-1 border shrink-0" />
              </div>

              <input
                type="text"
                placeholder="Paste your Google Maps review link or reviewer name..."
                value={reviewLinkInput}
                onChange={(e) => setReviewLinkInput(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs outline-none"
              />
              <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
                ⭐ Submit Review for ₹50 Verification
              </button>
            </form>

            {/* Step 2: Redeem Coins to Bank/UPI via WhatsApp */}
            <form onSubmit={handleWhatsAppRedeemCoins} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <h4 className="font-bold text-sm">💸 Redeem Wallet Money to Your UPI / Account</h4>
              <p className="text-xs text-slate-400">
                Send a WhatsApp redeem request. We will transfer the amount to your UPI and update your wallet.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Your UPI ID / PhonePe No."
                  value={redeemUpiInput}
                  onChange={(e) => setRedeemUpiInput(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs outline-none"
                />
                <input
                  type="number"
                  placeholder="Amount (₹)"
                  value={redeemAmountInput}
                  onChange={(e) => setRedeemAmountInput(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs outline-none"
                />
              </div>
              <button type="submit" className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 rounded-xl text-xs cursor-pointer">
                💬 Request Payout on WhatsApp
              </button>
            </form>

            {/* Customer Request History */}
            {customerWalletHistory.length > 0 && (
              <div className="space-y-1.5">
                <h5 className="text-xs font-bold text-slate-400 uppercase">Your Recent Wallet Activity</h5>
                {customerWalletHistory.slice(0, 4).map((h) => (
                  <div key={h.requestNo} className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 flex justify-between items-center text-xs">
                    <span>
                      <b>{h.type === 'REVIEW_REWARD' ? 'Google Review' : 'Cash Redeem'}</b> ({h.requestNo})
                    </span>
                    <span className="font-bold text-emerald-500">₹{h.coins} • {h.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== 4. PUBLIC CART, COUPONS, WALLET & PARCEL CHECKOUT MODAL ==================== */}
      {showPublicCartModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 max-w-lg w-full max-h-[92vh] overflow-y-auto border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-black text-lg flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-emerald-500" /> Your Cart & Parcel Checkout
              </h3>
              <button onClick={() => setShowPublicCartModal(false)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Items */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {publicCart.map((item) => (
                <div key={item.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between items-center text-xs">
                  <div className="min-w-0 pr-2">
                    <p className="font-bold truncate">{item.name}</p>
                    <p className="text-slate-400">₹{item.displayPrice} × {item.qty}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-black text-emerald-500">₹{item.qty * item.displayPrice}</span>
                    <button
                      onClick={() => setPublicCart((prev) => prev.filter((i) => i.id !== item.id))}
                      className="text-red-400 font-bold cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupons Section */}
            <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
              <p className="text-xs font-bold text-emerald-500 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5" /> Apply Discount Coupon
              </p>
              <div className="flex gap-1.5 flex-wrap">
                {STORE_COUPONS.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setCouponInput(c.code);
                      if (cartSubtotal >= c.minOrder) setAppliedCoupon(c);
                      else alert(`Add ₹${c.minOrder - cartSubtotal} more to use ${c.code}`);
                    }}
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer ${
                      appliedCoupon?.code === c.code
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-slate-800 border-emerald-500/30 text-emerald-500'
                    }`}
                  >
                    {c.code} (-₹{c.discount})
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter code (SAVE50 / DAWAT100)"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 text-xs outline-none uppercase"
                />
                <button
                  type="button"
                  onClick={handleApplyCouponCode}
                  className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Wallet Coins Toggle */}
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-amber-400 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" /> Wallet Balance: ₹{maxWalletUsable}
                </p>
                <p className="text-[10px] text-slate-400">
                  {activeCustomer ? 'Use coins for instant discount' : 'Login or review on Google Maps to earn ₹50'}
                </p>
              </div>
              {activeCustomer && maxWalletUsable > 0 ? (
                <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useWalletInCart}
                    onChange={(e) => setUseWalletInCart(e.target.checked)}
                    className="w-4 h-4 accent-amber-500"
                  />
                  Use
                </label>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowPublicCartModal(false);
                    setShowWalletModal(true);
                  }}
                  className="bg-amber-500 text-slate-950 font-bold px-2.5 py-1.5 rounded-lg text-[11px] cursor-pointer"
                >
                  Earn ₹50
                </button>
              )}
            </div>

            {/* Parcel Delivery Details & Shop UPI QR */}
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Full Name *"
                  value={publicCheckout.name}
                  onChange={(e) => setPublicCheckout({ ...publicCheckout, name: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                />
                <input
                  type="tel"
                  placeholder="Mobile Number *"
                  value={publicCheckout.phone}
                  onChange={(e) => setPublicCheckout({ ...publicCheckout, phone: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="Complete Parcel Address, House No., Landmark *"
                value={publicCheckout.address}
                onChange={(e) => setPublicCheckout({ ...publicCheckout, address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={publicCheckout.deliveryType}
                  onChange={(e) => setPublicCheckout({ ...publicCheckout, deliveryType: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold outline-none"
                >
                  <option value="PARCEL">📦 Home Parcel Delivery</option>
                  <option value="PICKUP">🏪 Shop Pickup (Nizamuddin)</option>
                </select>
                <input
                  type="text"
                  placeholder="Pincode (e.g. 110013)"
                  value={publicCheckout.pincode}
                  onChange={(e) => setPublicCheckout({ ...publicCheckout, pincode: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 outline-none"
                />
              </div>

              {/* Shop Payment QR + Mobile Number */}
              <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-bold text-emerald-500">Pay via Shop UPI QR or Mobile</p>
                  <p className="text-[11px] font-bold">UPI: {SHOP_CONFIG.primaryUpi}</p>
                  <p className="text-[11px] text-slate-400">Mob: +91 9625035483 / +91 8802572514</p>
                  <input
                    type="text"
                    placeholder="UPI Ref / UTR No. (if paid now)"
                    value={publicCheckout.utrNumber}
                    onChange={(e) => setPublicCheckout({ ...publicCheckout, utrNumber: e.target.value })}
                    className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 text-[11px] outline-none"
                  />
                </div>
                <img src={checkoutQrUrl} alt="Shop UPI QR" className="w-20 h-20 rounded-xl bg-white p-1 border shrink-0" />
              </div>
            </div>

            {/* Bill Breakdown & Place Order */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Items Subtotal</span>
                <span>₹{cartSubtotal}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-500 font-bold">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>-₹{couponDiscount}</span>
                </div>
              )}
              {walletDiscount > 0 && (
                <div className="flex justify-between text-amber-400 font-bold">
                  <span>Wallet Coins Used</span>
                  <span>-₹{walletDiscount}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-black text-emerald-500 pt-1">
                <span>Total Payable:</span>
                <span>₹{finalCartPayable}</span>
              </div>
              <button
                onClick={() => sendPublicCartToWhatsApp({ couponDiscount, walletDiscount, finalCartPayable })}
                className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow cursor-pointer"
              >
                📦 Place Order & Confirm on WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}