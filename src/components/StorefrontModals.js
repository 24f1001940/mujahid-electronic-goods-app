// src/components/StorefrontModals.js
'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  X, ShieldCheck, Star, Wallet, Gift, MapPin,
  ChevronLeft, ChevronRight, User, CheckCircle2, Heart, Plus, Minus, PlayCircle
} from 'lucide-react';
import { SHOP_CONFIG } from '@/lib/db';
import SafeImage from '@/components/SafeImage';
import GoogleSignInButton from '@/components/GoogleSignInButton';
import DeliveryTruckTracker from '@/components/DeliveryTruckTracker';

function getYouTubeEmbedUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  const m = s.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i);
  return m ? `https://www.youtube.com/embed/${m[1]}?rel=0` : '';
}

function ProductVideoBlock({ videoUrl, title }) {
  const clean = String(videoUrl || '').trim();
  if (!clean) return null;
  const yt = getYouTubeEmbedUrl(clean);
  if (yt) {
    return (
      <div className="rounded-2xl overflow-hidden border border-blue-500/35 bg-black">
        <div className="px-3 py-2 bg-slate-900/90 flex items-center gap-2 text-xs font-bold text-sky-400">
          <PlayCircle className="w-4 h-4" /> Product Short Video
        </div>
        <div className="aspect-video w-full">
          <iframe
            src={yt}
            title={title || 'Product Video'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl overflow-hidden border border-blue-500/35 bg-black">
      <div className="px-3 py-2 bg-slate-900/90 flex items-center gap-2 text-xs font-bold text-sky-400">
        <PlayCircle className="w-4 h-4" /> Product Short Video
      </div>
      <video src={clean} controls playsInline preload="metadata" className="w-full max-h-72 bg-black" />
    </div>
  );
}

export function getCleanWarranty(raw) {
  const w = String(raw || '').trim();
  if (!w) return '';
  const low = w.toLowerCase();
  if (low === 'checking warranty' || low === 'standard' || low === 'standard warranty' || low === 'ask the shop') {
    return '';
  }
  return w;
}

export function getPricingMeta(prod) {
  const price = Number(prod?.displayPrice) || 0;
  const mrp = Number(prod?.mrp) > price ? Number(prod.mrp) : Math.ceil((price * 1.25) / 10) * 10;
  const discountPct = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  return { price, mrp, discountPct };
}

export function ProductDetailModal({
  product,
  allProducts,
  cartQty = 0,
  isWishlisted = false,
  onToggleWishlist,
  onClose,
  onSelectProduct,
  onAddToCart,
  onUpdateCartQty,
  onBuyNow,
  getProductName
}) {
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const variants = Array.isArray(product?.colorVariants)
    ? product.colorVariants.filter((v) => typeof v === 'string' && v.trim())
    : [];
  const [selectedColor, setSelectedColor] = useState(variants[0] || '');

  useEffect(() => {
    if (!product) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const gallery = Array.from(new Set([product.image, ...(product.images || [])].filter(Boolean)));
  const safeImgIdx = activeImgIdx < gallery.length ? activeImgIdx : 0;
  const { price, mrp, discountPct } = getPricingMeta(product);
  const isOutOfStock = product.available === false || (typeof product.stock === 'number' && product.stock <= 0);

  const similarProducts = allProducts
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <span className="text-xs font-black uppercase tracking-wider text-blue-500">{product.category}</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleWishlist?.(product.id)}
              className={`p-1.5 rounded-xl border cursor-pointer transition ${
                isWishlisted
                  ? 'bg-rose-500/20 border-rose-500 text-rose-500'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400'
              }`}
              title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
              aria-label={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500' : ''}`} />
            </button>
            <button
              onClick={onClose}
              aria-label="Close product details"
              className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-5 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Multi-Image Gallery */}
            <div className="space-y-3">
              <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <SafeImage src={gallery[safeImgIdx] || product.image} alt={product.name} className="w-full h-full object-contain p-2" />
                {discountPct > 0 && (
                  <span className="absolute top-3 left-3 bg-rose-600 text-white text-xs font-black px-2.5 py-1 rounded-full shadow">
                    {discountPct}% OFF
                  </span>
                )}
                {isOutOfStock && (
                  <span className="absolute bottom-3 left-3 bg-rose-700/95 text-white text-xs font-black px-2.5 py-1 rounded-full shadow">
                    Currently Out of Stock
                  </span>
                )}
                {gallery.length > 1 && (
                  <>
                    <button
                      onClick={() => setActiveImgIdx((i) => (i - 1 + gallery.length) % gallery.length)}
                      aria-label="Previous product image"
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setActiveImgIdx((i) => (i + 1) % gallery.length)}
                      aria-label="Next product image"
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
                        idx === safeImgIdx ? 'border-blue-500' : 'border-transparent opacity-60'
                      }`}
                    >
                      <SafeImage src={imgUrl} alt={`${product.name} preview ${idx + 1}`} className="w-full h-full object-contain p-1" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Details */}
            <div className="flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-snug">
                  {getProductName(product)}
                </h2>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-3xl font-black text-blue-500">₹{price.toLocaleString('en-IN')}</span>
                    {mrp > price && (
                      <span className="text-sm text-slate-400 line-through">₹{mrp.toLocaleString('en-IN')}</span>
                    )}
                    {discountPct > 0 && (
                      <span className="text-xs font-black text-blue-400 bg-blue-500/15 px-2 py-0.5 rounded-md">
                        Save ₹{(mrp - price).toLocaleString('en-IN')} ({discountPct}% OFF)
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">Inclusive of shop quality testing</p>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  {getCleanWarranty(product.warranty) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 font-bold">
                      <ShieldCheck className="w-3.5 h-3.5" /> {getCleanWarranty(product.warranty)}
                    </span>
                  )}
                  {product.is99Store && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/40 font-black">
                      🔥 ₹99 Store Deal (Orders ₹5,000+)
                    </span>
                  )}
                </div>

                {product.videoUrl && <ProductVideoBlock videoUrl={product.videoUrl} title={product.name} />}

                {variants.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Color: <span className="text-blue-400">{selectedColor || variants[0]}</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {variants.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          className={`px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
                            (selectedColor || variants[0]) === color
                              ? 'bg-blue-600 text-white border-blue-500 shadow'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-300 border-slate-600 hover:border-blue-400'
                          }`}
                        >
                          {color}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {product.description ||
                    `Original ${product.name} available at ${SHOP_CONFIG.name}, ${SHOP_CONFIG.address}. Tested before dispatch with reliable local warranty and repair support.`}
                </div>
              </div>

              {/* Cart + / - Stepper & Buy Now */}
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                {isOutOfStock ? (
                  <a
                    href={`https://wa.me/${SHOP_CONFIG.primaryWhatsApp}?text=${encodeURIComponent(`Assalamu Alaikum, please let me know when "${product.name}" is back in stock.`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="col-span-2 bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-xl text-xs sm:text-sm text-center"
                  >
                    Ask Shop Availability on WhatsApp
                  </a>
                ) : (
                  <>
                    {cartQty > 0 ? (
                      <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800 border-2 border-blue-500 rounded-xl px-2 py-1.5">
                        <button
                          onClick={() => onUpdateCartQty(product.id, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 rounded-lg bg-red-500/15 text-red-500 font-black cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="font-black text-sm text-blue-500">{cartQty} in Cart</span>
                        <button
                          onClick={() => onUpdateCartQty(product.id, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 rounded-lg bg-blue-500/15 text-blue-500 font-black cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => onAddToCart(product)}
                        className="bg-slate-200 dark:bg-slate-700 hover:bg-blue-500/20 font-bold py-3 rounded-xl text-xs sm:text-sm cursor-pointer"
                      >
                        + Add to Cart
                      </button>
                    )}

                    <button
                      onClick={() => { onClose(); onBuyNow(product); }}
                      className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow cursor-pointer"
                    >
                      Buy Now →
                    </button>
                  </>
                )}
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
                      className="text-left p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition cursor-pointer"
                    >
                      <SafeImage src={sim.image} alt={sim.name} className="w-full h-24 object-contain rounded-xl mb-2 bg-white" />
                      <p className="text-xs font-bold line-clamp-2">{getProductName(sim)}</p>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="text-xs font-black text-blue-500">₹{simMeta.price}</span>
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
  customerTopups = [],
  customerReviews = [],
  customerRedeems = [],
  wishlistProducts = [],
  shopUpiId = '8802572514@paytm',
  onClose,
  onLogin,
  onSignup,
  onGoogleSuccess,
  onUpdateProfile,
  onLogout,
  onSubmitGoogleReview,
  onRequestWalletTopup,
  onRequestRedeem,
  onSelectProduct,
  onToggleWishlist
}) {
  const [mode, setMode] = useState('login');
  const [profileTab, setProfileTab] = useState('profile'); // 'profile' | 'orders' | 'wishlist' | 'wallet'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editName, setEditName] = useState(customer?.name || '');
  const [editEmail, setEditEmail] = useState(customer?.email || '');
  const [editAddress, setEditAddress] = useState(customer?.address || '');
  const [editLat, setEditLat] = useState(customer?.latitude || 0);
  const [editLng, setEditLng] = useState(customer?.longitude || 0);
  const [editMapUrl, setEditMapUrl] = useState(customer?.mapUrl || '');
  const [editNewPwd, setEditNewPwd] = useState('');
  const [gpsStatus, setGpsStatus] = useState('');

  const [topupAmount, setTopupAmount] = useState('100');
  const [topupUtr, setTopupUtr] = useState('');
  const [reviewerName, setReviewerName] = useState(customer?.name || '');
  const [redeemUpi, setRedeemUpi] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const orderSteps = ['NEW', 'CONFIRMED', 'READY', 'DELIVERED'];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Customer Account & Wallet"
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
        <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 className="font-black text-lg flex items-center gap-2">
            <User className="w-5 h-5 text-blue-500" />
            {customer ? `My Account — ${customer.name}` : mode === 'login' ? 'Customer Login' : 'Create Customer Account'}
          </h3>
          <button onClick={onClose} aria-label="Close account modal" className="p-1 text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        {!customer ? (
          <div className="space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAuthError('');
              const cleanPhone = phone.replace(/\D/g, '').slice(-10);
              if (cleanPhone.length !== 10) {
                setAuthError('Please enter a valid 10-digit mobile number.');
                return;
              }
              setSubmitting(true);
              try {
                const res = mode === 'login'
                  ? await onLogin({ phone: cleanPhone, password })
                  : await onSignup({ name, phone: cleanPhone, email, password });
                if (res && res.success === false && res.error) {
                  setAuthError(res.error);
                }
              } finally {
                setSubmitting(false);
              }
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
            {authError && <p className="text-xs font-semibold text-rose-500">{authError}</p>}
            <button type="submit" disabled={submitting} className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs cursor-pointer">
              {submitting ? 'Please wait...' : mode === 'login' ? 'Login to Profile & Wallet' : 'Sign Up & Get Account'}
            </button>
            <button
              type="button"
              onClick={() => { setAuthError(''); setMode(mode === 'login' ? 'signup' : 'login'); }}
              className="w-full text-xs text-blue-500 font-bold py-1 cursor-pointer"
            >
              {mode === 'login' ? 'New customer? Create an account' : 'Already have an account? Login'}
            </button>
          </form>
            <div className="flex items-center gap-2 pt-1">
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
              <span className="text-[10px] font-bold text-slate-400">OR</span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
            </div>
            {/* Rendered OUTSIDE <form> so Google popup is never intercepted by form submit */}
            <GoogleSignInButton
              onSuccess={(data) => onGoogleSuccess?.(data)}
              onError={(msg) => setAuthError(msg)}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {/* 4 Customer Profile Tabs */}
            <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl text-[11px] font-bold">
              <button onClick={() => setProfileTab('profile')} className={`py-2 rounded-xl cursor-pointer ${profileTab === 'profile' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
                👤 Profile
              </button>
              <button onClick={() => setProfileTab('orders')} className={`py-2 rounded-xl cursor-pointer ${profileTab === 'orders' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
                📦 Orders ({customerOrders.length})
              </button>
              <button onClick={() => setProfileTab('wishlist')} className={`py-2 rounded-xl cursor-pointer ${profileTab === 'wishlist' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
                ❤️ Saved ({wishlistProducts.length})
              </button>
              <button onClick={() => setProfileTab('wallet')} className={`py-2 rounded-xl cursor-pointer ${profileTab === 'wallet' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
                💰 ₹{customer.walletBalance || 0}
              </button>
            </div>

            {/* TAB 1: PROFILE INFO */}
            {profileTab === 'profile' && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-bold">Full Name</label>
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 outline-none" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-bold">Mobile Number</label>
                  <input value={customer.phone} disabled className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-400 outline-none" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-bold">Email</label>
                  <input value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="your@email.com" className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 outline-none" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-bold">Saved Delivery Address</label>
                  <textarea rows={2} value={editAddress} onChange={(e) => setEditAddress(e.target.value)} placeholder="House No, Street, Area, City..." className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 outline-none" />
                  <button
                    type="button"
                    onClick={() => {
                      if (!navigator?.geolocation) return setGpsStatus('GPS not supported in this browser.');
                      setGpsStatus('Fetching GPS...');
                      navigator.geolocation.getCurrentPosition(
                        async (pos) => {
                          const { latitude, longitude } = pos.coords;
                          setEditLat(latitude);
                          setEditLng(longitude);
                          setEditMapUrl(`https://www.google.com/maps?q=${latitude},${longitude}`);
                          try {
                            const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
                            const d = await r.json();
                            if (d?.display_name) setEditAddress(d.display_name);
                            setGpsStatus('✓ GPS location fetched!');
                          } catch {
                            setEditAddress(`Lat ${latitude.toFixed(5)}, Lng ${longitude.toFixed(5)}`);
                            setGpsStatus('✓ Coordinates saved!');
                          }
                        },
                        () => setGpsStatus('Permission denied or GPS off.'),
                        { enableHighAccuracy: true, timeout: 10000 }
                      );
                    }}
                    className="mt-1.5 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-blue-500/40 bg-blue-500/10 text-blue-400 font-bold cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" /> Use Current GPS Location
                  </button>
                  {gpsStatus && <p className="text-[10px] text-cyan-400 font-semibold mt-1">{gpsStatus}</p>}
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-bold">New Password (Optional)</label>
                  <input type="password" value={editNewPwd} onChange={(e) => setEditNewPwd(e.target.value)} placeholder="Leave blank to keep current password" className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 outline-none" />
                </div>
                <button
                  onClick={() => {
                    onUpdateProfile({
                      name: editName,
                      email: editEmail,
                      address: editAddress,
                      latitude: editLat,
                      longitude: editLng,
                      mapUrl: editMapUrl,
                      newPassword: editNewPwd
                    });
                    setEditNewPwd('');
                  }}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl cursor-pointer"
                >
                  Save Profile Changes
                </button>
              </div>
            )}

            {/* TAB 2: MY ORDERS WITH LIVE STATUS TRACKER */}
            {profileTab === 'orders' && (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {customerOrders.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">No orders placed yet.</p>
                ) : customerOrders.map((ord) => (
                    <div key={ord.id || ord.orderNo} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-black text-blue-500">{ord.orderNo}</span>
                        <span className="font-black text-sm">₹{ord.total}</span>
                      </div>
                      <p className="text-slate-400 text-[11px]">{ord.items?.map(i => `${i.qty}x ${i.name}`).join(', ')}</p>
                      <DeliveryTruckTracker status={ord.status || 'NEW'} />
                    </div>
                ))}
              </div>
            )}

            {/* TAB 3: WISHLIST */}
            {profileTab === 'wishlist' && (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {wishlistProducts.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">No items saved in your wishlist yet.</p>
                ) : wishlistProducts.map((p) => (
                  <div key={p.id} className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => { onClose(); onSelectProduct(p); }}>
                      <SafeImage src={p.image} alt={p.name} className="w-12 h-12 rounded-xl object-contain bg-white" />
                      <div>
                        <p className="font-bold line-clamp-1">{p.name}</p>
                        <p className="text-blue-500 font-black">₹{p.displayPrice}</p>
                      </div>
                    </div>
                    <button onClick={() => onToggleWishlist(p.id)} aria-label="Remove from wishlist" className="text-rose-500 font-bold px-2 py-1 cursor-pointer">✕</button>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 4: WALLET (ADD MONEY + ₹50 REVIEW + REDEEM + REQUEST STATUS) */}
            {profileTab === 'wallet' && (
              <div className="space-y-3.5">
                <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-700 to-sky-800 text-white flex justify-between items-center">
                  <div>
                    <p className="text-xs text-blue-100">Available Wallet Balance</p>
                    <p className="text-3xl font-black mt-0.5">₹{customer.walletBalance || 0}</p>
                  </div>
                  <Gift className="w-10 h-10 text-blue-200 opacity-80" />
                </div>

                {/* ADD MONEY TO WALLET (WITH ADMIN APPROVAL) */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                  <p className="font-black text-cyan-400 flex items-center gap-1.5">
                    <Wallet className="w-4 h-4" /> Add Money to Wallet (Admin Verified)
                  </p>
                  <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
                    <Image
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(`upi://pay?pa=${shopUpiId}&pn=${encodeURIComponent(SHOP_CONFIG.name)}&am=${Number(topupAmount) || 100}&cu=INR`)}`}
                      alt="Topup QR"
                      width={64}
                      height={64}
                      unoptimized
                      className="w-16 h-16 rounded bg-white p-1 shrink-0"
                    />
                    <div className="flex-1 space-y-1.5">
                      <input type="number" min="10" placeholder="Amount ₹" value={topupAmount} onChange={(e) => setTopupAmount(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold outline-none" />
                      <input type="text" placeholder="Enter 12-digit UPI UTR No." value={topupUtr} onChange={(e) => setTopupUtr(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 outline-none" />
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      onRequestWalletTopup({ amount: Number(topupAmount), utr: topupUtr });
                      setTopupUtr('');
                    }}
                    className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 rounded-xl cursor-pointer"
                  >
                    + Submit Add-Money Request
                  </button>
                </div>

                {/* EARN ₹50 GOOGLE REVIEW */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-black text-amber-400">
                    <Star className="w-4 h-4 fill-amber-400" /> Earn ₹50 — Google Maps Review
                  </div>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Mujahid+Electronic+Goods+Kanhaiya+Market+Hazrat+Nizamuddin+Delhi"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full bg-blue-600/20 text-blue-400 border border-blue-500/30 font-bold py-2 rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5" /> Open Google Maps to Write Review
                  </a>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Your Google Reviewer Name" value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-700 outline-none" />
                    <button onClick={() => onSubmitGoogleReview(reviewerName)} className="bg-blue-600 text-white font-bold px-3 py-2 rounded-xl cursor-pointer">
                      Submit
                    </button>
                  </div>
                </div>

                {/* REDEEM WALLET TO UPI */}
                {(customer.walletBalance || 0) >= 50 && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                    <p className="font-bold">Redeem Wallet to UPI</p>
                    <div className="flex gap-2">
                      <input type="text" placeholder="Your UPI ID (name@ybl)" value={redeemUpi} onChange={(e) => setRedeemUpi(e.target.value)} className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-700 outline-none" />
                      <button onClick={() => onRequestRedeem(redeemUpi)} className="bg-amber-500 text-slate-950 font-bold px-3 py-2 rounded-xl cursor-pointer">
                        Redeem ₹{customer.walletBalance}
                      </button>
                    </div>
                  </div>
                )}

                {/* RECENT WALLET REQUESTS STATUS */}
                {(customerTopups.length > 0 || customerReviews.length > 0 || customerRedeems.length > 0) && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                    <p className="font-bold text-slate-400 uppercase text-[10px]">Wallet Request History</p>
                    {customerTopups.map((t) => (
                      <div key={`t-${t.id}`} className="flex justify-between items-center">
                        <span>Add ₹{t.amount} (UTR: {t.utr})</span>
                        <span className={`font-black ${t.status === 'APPROVED' ? 'text-blue-400' : t.status === 'REJECTED' ? 'text-rose-400' : 'text-amber-400'}`}>{t.status}</span>
                      </div>
                    ))}
                    {customerReviews.map((rv) => (
                      <div key={`r-${rv.id}`} className="flex justify-between items-center">
                        <span>Google Review ({rv.reviewerName}) +₹{rv.rewardAmount || 50}</span>
                        <span className={`font-black ${rv.status === 'APPROVED' ? 'text-blue-400' : rv.status === 'REJECTED' ? 'text-rose-400' : 'text-amber-400'}`}>{rv.status}</span>
                      </div>
                    ))}
                    {customerRedeems.map((rd) => (
                      <div key={`d-${rd.id}`} className="flex justify-between items-center">
                        <span>Redeem ₹{rd.amount} → {rd.upiId}</span>
                        <span className={`font-black ${rd.status === 'PAID' ? 'text-blue-400' : rd.status === 'REJECTED' ? 'text-rose-400' : 'text-amber-400'}`}>{rd.status}</span>
                      </div>
                    ))}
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
