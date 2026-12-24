'use client';

import React, { useState } from 'react';
import { Upload, Trash2, Edit2, Plus, ChevronRight, Sparkles, ArrowLeft, ShoppingCart, Flame, Layers, Image as ImageIcon } from 'lucide-react';
import SafeImage from '@/components/SafeImage';
import { compressImageFile } from '@/lib/imageUtils';

export function deriveSubCategories(categoryObj, allProducts) {
  const fromAdmin = Array.isArray(categoryObj?.subCategories) ? categoryObj.subCategories : [];
  const catName = String(categoryObj?.name || '').toLowerCase();
  const fromProds = (allProducts || [])
    .filter((p) => p && String(p.category || '').toLowerCase() === catName)
    .map((p) => String(p.subCategory || p.brand || '').trim())
    .filter((b) => b && b.toLowerCase() !== 'mujahid');
  const seen = new Set();
  const out = [];
  for (const s of [...fromAdmin, ...fromProds]) {
    const k = s.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      out.push(s);
    }
  }
  return out;
}

export function CategoryHubView({ categories, products, onSelectCategorySub, onBack }) {
  const activeCats = (categories || []).filter((c) => c && c.isActive !== false && c.name);
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
            aria-label="Back to store"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">Browse Categories</h2>
            <p className="text-xs text-slate-400">Pick a category or sub-brand to explore items</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelectCategorySub('ALL', '')}
          className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer hover:bg-blue-500"
        >
          View All Products
        </button>
      </div>

      {activeCats.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-center space-y-2">
          <Layers className="w-10 h-10 text-blue-500 mx-auto" />
          <p className="font-bold text-sm">No categories added yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeCats.map((cat) => {
            const subs = deriveSubCategories(cat, products);
            const count = (products || []).filter((p) => String(p.category || '').toLowerCase() === cat.name.toLowerCase()).length;
            const fallbackImg = (products || []).find((p) => String(p.category || '').toLowerCase() === cat.name.toLowerCase() && p.image)?.image || '/shop-logo.jpg';
            const imgSrc = cat.imageBase64 || fallbackImg;
            return (
              <div
                key={cat.id}
                className="rounded-3xl overflow-hidden bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-md hover:border-blue-500/60 transition flex flex-col"
              >
                <div
                  onClick={() => onSelectCategorySub(cat.name, '')}
                  className="relative h-48 bg-white cursor-pointer overflow-hidden group"
                >
                  <SafeImage
                    src={imgSrc}
                    alt={cat.name}
                    className="w-full h-full object-contain p-3 group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent p-4 flex items-end justify-between">
                    <div>
                      <h3 className="text-lg font-black text-white leading-tight">{cat.name}</h3>
                      <p className="text-[11px] font-semibold text-sky-300">{count} item{count === 1 ? '' : 's'}</p>
                    </div>
                    <span className="p-2 rounded-full bg-blue-600 text-white">
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectCategorySub(cat.name, '')}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-600/15 text-blue-400 border border-blue-500/30 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                    >
                      All {cat.name}
                    </button>
                    {subs.map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => onSelectCategorySub(cat.name, sub)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:border-cyan-400 hover:text-cyan-400 transition cursor-pointer"
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function HomeBannerCarousel({ banners, onExplore }) {
  const active = (banners || []).filter((b) => b && b.bannerActive !== false);
  const [idx, setIdx] = useState(0);
  const fallback = [
    {
      id: -1,
      title: 'Combo & Carton Deals',
      subtitle: 'Special bundle savings added by owner',
      badge: 'COMBO OFFER',
      imageBase64: '/shop-logo.jpg',
      targetQuery: '__COMBOS__'
    },
    {
      id: -2,
      title: '₹99 Store Unlocked at ₹5,000+',
      subtitle: 'Pick exclusive ₹99 items on bigger orders',
      badge: '₹99 STORE',
      imageBase64: '/shop-logo.jpg',
      targetQuery: '__99STORE__'
    }
  ];
  const slides = active.length > 0 ? active : fallback;
  const safeIdx = idx % slides.length;
  const current = slides[safeIdx];

  return (
    <div className="space-y-2">
      <div
        onClick={() => onExplore(current.targetQuery, current.title)}
        className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#0a1f54] via-[#1541a8] to-[#0284c7] p-5 sm:p-7 text-white border border-cyan-400/30 shadow-xl cursor-pointer flex items-center justify-between gap-4"
      >
        <div className="space-y-2 max-w-lg">
          <span className="inline-block px-2.5 py-0.5 rounded-md bg-cyan-400/20 text-cyan-300 text-[10px] font-black tracking-wider">
            {current.badge || 'FEATURED'}
          </span>
          <h2 className="text-xl sm:text-3xl font-black leading-tight">{current.title}</h2>
          <p className="text-xs sm:text-sm text-blue-100">{current.subtitle}</p>
          <span className="inline-flex items-center gap-1 mt-1 px-3.5 py-1.5 rounded-xl bg-white text-blue-950 font-black text-xs">
            Explore Now →
          </span>
        </div>
        <div className="w-24 h-24 sm:w-36 sm:h-36 rounded-2xl bg-white p-2 shrink-0 shadow-lg flex items-center justify-center overflow-hidden">
          <SafeImage src={current.imageBase64 || '/shop-logo.jpg'} alt={current.title} className="w-full h-full object-contain" />
        </div>
      </div>

      {slides.length > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {slides.map((s, i) => (
            <button
              key={s.id || i}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${i === safeIdx ? 'w-6 bg-blue-500' : 'w-1.5 bg-slate-500/60'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ComboOffersSection({ combos, onAddCombo }) {
  const active = (combos || []).filter((c) => c && c.comboActive !== false);
  if (active.length === 0) return null;
  return (
    <div id="combos-section" className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-base sm:text-lg font-black flex items-center gap-2 text-white">
          <Sparkles className="w-5 h-5 text-amber-400" /> Combo &amp; Carton Offers
        </h3>
        <span className="text-xs font-bold text-amber-400">{active.length} Deals</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {active.map((combo) => {
          const pct = combo.mrp > combo.comboPrice ? Math.round(((combo.mrp - combo.comboPrice) / combo.mrp) * 100) : 0;
          return (
            <div key={combo.id} className="rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 to-[#0e2352] border border-amber-400/35 shadow-lg flex flex-col justify-between">
              <div className="flex gap-3 p-4">
                <div className="w-24 h-24 rounded-xl bg-white p-1.5 shrink-0 overflow-hidden">
                  <SafeImage src={combo.imageBase64 || '/shop-logo.jpg'} alt={combo.title} className="w-full h-full object-contain" />
                </div>
                <div className="space-y-1 flex-1 min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black uppercase">
                    {combo.badge || 'COMBO'} {pct > 0 ? `• ${pct}% OFF` : ''}
                  </span>
                  <h4 className="font-black text-sm text-white line-clamp-2">{combo.title}</h4>
                  {combo.itemsSummary && <p className="text-[11px] text-sky-300 font-semibold line-clamp-2">{combo.itemsSummary}</p>}
                  {combo.description && <p className="text-[11px] text-slate-400 line-clamp-2">{combo.description}</p>}
                </div>
              </div>
              <div className="px-4 pb-4 flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-black text-amber-400">₹{combo.comboPrice}</span>
                  {combo.mrp > combo.comboPrice && (
                    <span className="text-xs text-slate-400 line-through">₹{combo.mrp}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onAddCombo(combo)}
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" /> Add Combo
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Store99Section({ products, regularSubtotal, onAdd99Item, onOpenProduct }) {
  const items99 = (products || []).filter((p) => p && p.is99Store && p.available !== false);
  if (items99.length === 0) return null;
  const threshold = 5000;
  const unlocked = regularSubtotal >= threshold;
  const remaining = Math.max(0, threshold - regularSubtotal);
  const pct = Math.min(100, Math.round((regularSubtotal / threshold) * 100));

  return (
    <div id="store99-section" className="rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-[#1b1240] via-[#0e1f4d] to-[#0a1633] border border-amber-400/40 space-y-3 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-xl bg-amber-400 text-slate-950 font-black"><Flame className="w-4 h-4" /></span>
          <div>
            <h3 className="font-black text-base sm:text-lg text-white">₹99 Store</h3>
            <p className="text-[11px] text-amber-200">
              {unlocked ? '🎉 Unlocked! Add any item below for just ₹99!' : `Add ₹${remaining.toLocaleString('en-IN')} more in cart to unlock ₹99 deals!`}
            </p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-[11px] font-black ${unlocked ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'}`}>
          {unlocked ? 'UNLOCKED ✓' : `₹${regularSubtotal} / ₹5,000`}
        </span>
      </div>

      {!unlocked && (
        <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-500" style={{ width: `${Math.max(4, pct)}%` }} />
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {items99.map((p) => (
          <div key={p.id} className="rounded-2xl bg-slate-900/80 border border-slate-700 p-2.5 flex flex-col justify-between gap-2">
            <div className="cursor-pointer" onClick={() => onOpenProduct(p)}>
              <div className="relative h-28 bg-white rounded-xl overflow-hidden mb-2">
                <SafeImage src={p.image} alt={p.name} className="w-full h-full object-contain p-1.5" />
                <span className="absolute top-1.5 left-1.5 bg-amber-400 text-slate-950 font-black text-[10px] px-1.5 py-0.5 rounded">₹99</span>
              </div>
              <p className="text-xs font-bold text-white line-clamp-2">{p.name}</p>
            </div>
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-baseline gap-1">
                <span className="text-sm font-black text-amber-400">₹99</span>
                <span className="text-[10px] text-slate-400 line-through">₹{p.displayPrice}</span>
              </div>
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => onAdd99Item(p)}
                className="px-2.5 py-1.5 rounded-lg text-[10px] font-black cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed bg-amber-400 text-slate-950 hover:bg-amber-300"
              >
                {unlocked ? '+ Add ₹99' : 'Locked'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCombosBannersManager({ combos, banners, products = [], onRefresh, showToast }) {
  const [comboForm, setComboForm] = useState({ id: null, title: '', badge: 'COMBO OFFER', itemsSummary: '', description: '', comboPrice: '', mrp: '', imageBase64: '', comboActive: true });
  const [comboPicked, setComboPicked] = useState({}); // { [prodId]: qty }
  const [comboProdSearch, setComboProdSearch] = useState('');

  const [bannerForm, setBannerForm] = useState({ id: null, title: '', subtitle: '', badge: 'FEATURED', targetQuery: '', sortOrder: 1, imageBase64: '', bannerActive: true });
  const [bannerProdSearch, setBannerProdSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const visibleProducts = (products || []).filter((p) => p && p.name);
  const filteredComboProds = visibleProducts.filter((p) =>
    !comboProdSearch.trim() || p.name.toLowerCase().includes(comboProdSearch.trim().toLowerCase()) || String(p.brand || '').toLowerCase().includes(comboProdSearch.trim().toLowerCase())
  );
  const filteredBannerProds = visibleProducts.filter((p) =>
    !bannerProdSearch.trim() || p.name.toLowerCase().includes(bannerProdSearch.trim().toLowerCase()) || String(p.brand || '').toLowerCase().includes(bannerProdSearch.trim().toLowerCase())
  );

  const toggleComboProduct = (prod, delta = 0) => {
    setComboPicked((prev) => {
      const next = { ...prev };
      const cur = Number(next[prod.id]) || 0;
      const updated = delta === 0 ? (cur > 0 ? 0 : 1) : cur + delta;
      if (updated <= 0) delete next[prod.id];
      else next[prod.id] = updated;

      const selectedList = visibleProducts
        .filter((p) => (next[p.id] || 0) > 0)
        .map((p) => ({ prod: p, qty: next[p.id] }));
      const summary = selectedList.map(({ prod: p, qty }) => `${qty}x ${p.name}`).join(', ');
      const mrpSum = selectedList.reduce((s, { prod: p, qty }) => s + (Number(p.displayPrice) || 0) * qty, 0);
      const firstImg = selectedList.find(({ prod: p }) => p.image)?.prod?.image || '';
      setComboForm((f) => ({
        ...f,
        itemsSummary: summary,
        mrp: mrpSum > 0 ? String(mrpSum) : f.mrp,
        comboPrice: f.comboPrice || (mrpSum > 0 ? String(Math.round(mrpSum * 0.9)) : ''),
        imageBase64: f.imageBase64 || firstImg
      }));
      return next;
    });
  };

  const pickProductForBanner = (prod) => {
    setBannerForm((f) => ({
      ...f,
      title: prod.name,
      subtitle: `Special Price ₹${prod.displayPrice}${prod.mrp > prod.displayPrice ? ` (MRP ₹${prod.mrp})` : ''} · Tap to explore`,
      targetQuery: prod.name,
      imageBase64: prod.image || f.imageBase64
    }));
    showToast?.(`Filled banner from "${prod.name}"`, 'info');
  };

  const saveMeta = async (type, item) => {
    setSaving(true);
    try {
      const res = await fetch('/api/firebase-store-meta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, item })
      });
      if (!res.ok) throw new Error('Save failed');
      await onRefresh();
      showToast?.(`${type === 'COMBO' ? 'Combo offer' : 'Carousel banner'} saved & synced live!`, 'success');
    } catch (e) {
      showToast?.(e.message || 'Could not save', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteMeta = async (type, id) => {
    if (!confirm(`Delete this ${type.toLowerCase()}?`)) return;
    await fetch(`/api/firebase-store-meta?type=${type}&id=${id}`, { method: 'DELETE' });
    await onRefresh();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* COMBO OFFERS CRUD */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-amber-400/35 space-y-4">
        <h3 className="font-black text-base flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-400" /> Combo &amp; Carton Offers ({combos.length})
        </h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!comboForm.title.trim() || !comboForm.comboPrice) return alert('Enter title & combo price');
            await saveMeta('COMBO', comboForm);
            setComboForm({ id: null, title: '', badge: 'COMBO OFFER', itemsSummary: '', description: '', comboPrice: '', mrp: '', imageBase64: '', comboActive: true });
            setComboPicked({});
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs"
        >
          {/* Product Picker with Images for Combo Offers */}
          <div className="sm:col-span-2 lg:col-span-3 p-3 rounded-xl bg-slate-900/60 border border-slate-700 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-amber-300">Tap Products to Include in Combo ({Object.keys(comboPicked).length} selected)</span>
              <input
                value={comboProdSearch}
                onChange={(e) => setComboProdSearch(e.target.value)}
                placeholder="Search products..."
                className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-[11px] outline-none"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {filteredComboProds.slice(0, 30).map((p) => {
                const qty = comboPicked[p.id] || 0;
                return (
                  <div
                    key={p.id}
                    className={`w-28 shrink-0 p-2 rounded-xl border transition space-y-1 ${
                      qty > 0 ? 'bg-amber-500/15 border-amber-400' : 'bg-slate-800 border-slate-700 hover:border-blue-400'
                    }`}
                  >
                    <div onClick={() => toggleComboProduct(p, 0)} className="cursor-pointer space-y-1">
                      <SafeImage src={p.image || '/shop-logo.jpg'} alt={p.name} className="w-full h-16 rounded-lg bg-white object-contain p-0.5" />
                      <p className="text-[10px] font-bold line-clamp-1">{p.name}</p>
                      <p className="text-[10px] text-sky-400 font-black">₹{p.displayPrice}</p>
                    </div>
                    {qty > 0 ? (
                      <div className="flex items-center justify-between bg-slate-900 rounded-lg px-1 py-0.5 text-[10px] font-black">
                        <button type="button" onClick={() => toggleComboProduct(p, -1)} className="px-1.5 text-rose-400 cursor-pointer">−</button>
                        <span className="text-amber-300">{qty}x</span>
                        <button type="button" onClick={() => toggleComboProduct(p, 1)} className="px-1.5 text-emerald-400 cursor-pointer">+</button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => toggleComboProduct(p, 0)} className="w-full py-0.5 rounded bg-blue-600/80 text-white text-[10px] font-bold cursor-pointer">
                        + Select
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {comboForm.imageBase64 && (
              <div className="flex items-center gap-2 text-[10px] text-emerald-300">
                <SafeImage src={comboForm.imageBase64} alt="Combo preview" className="w-9 h-9 rounded bg-white object-contain" />
                <span>Selected combo image ready (or upload a custom photo below)</span>
              </div>
            )}
          </div>
          <input value={comboForm.title} onChange={(e) => setComboForm({ ...comboForm, title: e.target.value })} placeholder="Combo Title (e.g. Ahuja Carton 10 Pcs)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700" />
          <input value={comboForm.badge} onChange={(e) => setComboForm({ ...comboForm, badge: e.target.value })} placeholder="Badge (e.g. CARTON DEAL)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700" />
          <input value={comboForm.itemsSummary} onChange={(e) => setComboForm({ ...comboForm, itemsSummary: e.target.value })} placeholder="Included Items (e.g. 10x Mic + Bag)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700" />
          <input type="number" value={comboForm.comboPrice} onChange={(e) => setComboForm({ ...comboForm, comboPrice: e.target.value })} placeholder="Combo Price ₹ *" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 font-bold" />
          <input type="number" value={comboForm.mrp} onChange={(e) => setComboForm({ ...comboForm, mrp: e.target.value })} placeholder="Original MRP ₹" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700" />
          <label className="cursor-pointer px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-blue-400 font-bold flex items-center justify-center gap-1.5 border border-dashed border-blue-400/50">
            <Upload className="w-3.5 h-3.5" /> {comboForm.imageBase64 ? '✓ Photo Ready' : 'Upload Combo Photo'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  const dataUrl = await compressImageFile(file, 640, 0.72);
                  setComboForm((f) => ({ ...f, imageBase64: dataUrl }));
                } catch (err) {
                  showToast?.(err.message, 'error');
                }
              }}
            />
          </label>
          <input value={comboForm.description} onChange={(e) => setComboForm({ ...comboForm, description: e.target.value })} placeholder="Short description (optional)" className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700" />
          <button disabled={saving} type="submit" className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-2 rounded-xl cursor-pointer flex items-center justify-center gap-1">
            <Plus className="w-4 h-4" /> {comboForm.id ? 'Update Combo' : 'Add Combo Offer'}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {combos.map((c) => (
            <div key={c.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex items-center justify-between gap-3 text-xs border border-slate-600/40">
              <div className="flex items-center gap-2.5 min-w-0">
                <SafeImage src={c.imageBase64 || '/shop-logo.jpg'} alt={c.title} className="w-12 h-12 rounded-lg bg-white object-contain shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold truncate">{c.title}</p>
                  <p className="text-amber-400 font-black">₹{c.comboPrice} <span className="text-slate-400 line-through font-normal">₹{c.mrp}</span></p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setComboForm({ ...c })} className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 cursor-pointer"><Edit2 className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => deleteMeta('COMBO', c.id)} className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CAROUSEL BANNERS CRUD */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-blue-500/35 space-y-4">
        <h3 className="font-black text-base flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-sky-400" /> Home Carousel Banners ({banners.length})
        </h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!bannerForm.title.trim()) return alert('Enter banner title');
            await saveMeta('BANNER', bannerForm);
            setBannerForm({ id: null, title: '', subtitle: '', badge: 'FEATURED', targetQuery: '', sortOrder: banners.length + 1, imageBase64: '', bannerActive: true });
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs"
        >
          {/* Product Picker with Images for Carousel Banners */}
          <div className="sm:col-span-2 lg:col-span-3 p-3 rounded-xl bg-slate-900/60 border border-slate-700 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sky-300">Tap a Product to Auto-Fill Banner Title, Target &amp; Photo</span>
              <input
                value={bannerProdSearch}
                onChange={(e) => setBannerProdSearch(e.target.value)}
                placeholder="Search products..."
                className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-[11px] outline-none"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {filteredBannerProds.slice(0, 30).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => pickProductForBanner(p)}
                  className={`w-28 shrink-0 p-2 rounded-xl border text-left transition cursor-pointer space-y-1 ${
                    bannerForm.targetQuery === p.name ? 'bg-blue-600/20 border-cyan-400' : 'bg-slate-800 border-slate-700 hover:border-blue-400'
                  }`}
                >
                  <SafeImage src={p.image || '/shop-logo.jpg'} alt={p.name} className="w-full h-16 rounded-lg bg-white object-contain p-0.5" />
                  <p className="text-[10px] font-bold line-clamp-1">{p.name}</p>
                  <p className="text-[10px] text-sky-400 font-black">₹{p.displayPrice}</p>
                </button>
              ))}
            </div>
            {bannerForm.imageBase64 && (
              <div className="flex items-center gap-2 text-[10px] text-emerald-300">
                <SafeImage src={bannerForm.imageBase64} alt="Banner preview" className="w-9 h-9 rounded bg-white object-contain" />
                <span>Selected banner image ready (or upload a custom photo below)</span>
              </div>
            )}
          </div>
          <input value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} placeholder="Banner Title *" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700" />
          <input value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} placeholder="Subtitle" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700" />
          <input value={bannerForm.badge} onChange={(e) => setBannerForm({ ...bannerForm, badge: e.target.value })} placeholder="Badge (FEATURED / NEW DROP)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700" />
          <input value={bannerForm.targetQuery} onChange={(e) => setBannerForm({ ...bannerForm, targetQuery: e.target.value })} placeholder="Target (e.g. Ahuja, __COMBOS__, __99STORE__)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700" />
          <input type="number" value={bannerForm.sortOrder} onChange={(e) => setBannerForm({ ...bannerForm, sortOrder: Number(e.target.value) || 1 })} placeholder="Order (1, 2, 3...)" className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700" />
          <label className="cursor-pointer px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-blue-400 font-bold flex items-center justify-center gap-1.5 border border-dashed border-blue-400/50">
            <Upload className="w-3.5 h-3.5" /> {bannerForm.imageBase64 ? '✓ Banner Image Ready' : 'Upload Banner Image'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  const dataUrl = await compressImageFile(file, 720, 0.72);
                  setBannerForm((f) => ({ ...f, imageBase64: dataUrl }));
                } catch (err) {
                  showToast?.(err.message, 'error');
                }
              }}
            />
          </label>
          <button disabled={saving} type="submit" className="sm:col-span-2 lg:col-span-3 bg-blue-600 hover:bg-blue-500 text-white font-black py-2 rounded-xl cursor-pointer">
            {bannerForm.id ? 'Update Carousel Banner' : '+ Add Carousel Banner'}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {banners.map((b) => (
            <div key={b.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex items-center justify-between gap-3 text-xs border border-slate-600/40">
              <div className="flex items-center gap-2.5 min-w-0">
                <SafeImage src={b.imageBase64 || '/shop-logo.jpg'} alt={b.title} className="w-12 h-12 rounded-lg bg-white object-contain shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold truncate">#{b.sortOrder} · {b.title}</p>
                  <p className="text-[11px] text-slate-400 truncate">{b.badge} → {b.targetQuery || 'All'}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setBannerForm({ ...b })} className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 cursor-pointer"><Edit2 className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => deleteMeta('BANNER', b.id)} className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
