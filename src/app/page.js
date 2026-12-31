// src/app/page.js
'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Image from 'next/image';
import {
  Search, Mic, Sun, Moon, Lock, Unlock, Eye, EyeOff, ShoppingCart,
  Trash2, Upload, Wrench, Package, QrCode, Layers, MapPin,
  BookOpen, TrendingUp, Database, History, Store, Info, Compass,
  Wallet, Cloud, Smartphone, ShoppingBag, X, LayoutDashboard,
  Tag, Star, User, Heart, Plus, Minus, ArrowRight, ArrowLeft, AlertTriangle, RefreshCw, CreditCard
} from 'lucide-react';
import {
  db,
  initDatabase,
  SHOP_CONFIG,
  generateId,
  getIstDateKey,
  migrateLegacyCustomerPasswords,
  safeMergeByUniqueKey,
  safeMergePublicData,
  softDeleteRecord,
  clearTestTransactionsOnly,
  wipeEntireDatabaseClean,
  reloadDefaultShopData
} from '@/lib/db';
import { searchProducts } from '@/lib/productSearch';
import { resolveSmartProductImage } from '@/lib/productImageMap';
import { generateInvoicePDF } from '@/lib/pdfGenerator';
import { syncDeviceWithCloud } from '@/lib/cloudSync';
import { calculatePayment } from '@/lib/finance';
import { compressImageFile } from '@/lib/imageUtils';
import { hashCustomerPassword, verifyCustomerPassword } from '@/lib/customerPassword';
import SafeImage from '@/components/SafeImage';
import {
  ProductDetailModal,
  CustomerAuthWalletModal,
  getPricingMeta,
  getCleanWarranty
} from '@/components/StorefrontModals';
import AnalyticsCharts from '@/components/AnalyticsCharts';
import GoogleSignInButton from '@/components/GoogleSignInButton';
import DeliveryTruckTracker from '@/components/DeliveryTruckTracker';
import {
  CategoryHubView,
  HomeBannerCarousel,
  ComboOffersSection,
  Store99Section,
  AdminCombosBannersManager
} from '@/components/StorefrontExtras';

export default function MujahidElectronicApp() {
  // Navigation & Theme State
  const [darkMode, setDarkMode] = useState(true);
  const [lang, setLang] = useState('en');
  const [publicSection, setPublicSection] = useState('store'); // 'store' | 'track' | 'about'
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [priceFilter, setPriceFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('FEATURED');
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Admin & Auth State
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminTab, setAdminTab] = useState('dashboard');
  const [adminNavCollapsed, setAdminNavCollapsed] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isOnline, setIsOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [sendingEmail, setSendingEmail] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [syncStatusInfo, setSyncStatusInfo] = useState({ state: 'idle', message: '', syncedAt: '' });
  const [dbSchemaStatus, setDbSchemaStatus] = useState(null);
  const [repairingSchema, setRepairingSchema] = useState(false);
  const [wipeConfirmationOpen, setWipeConfirmationOpen] = useState(false);
  const [wipeConfirmationText, setWipeConfirmationText] = useState('');
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const [todayStr, setTodayStr] = useState('');
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const autoSyncTimer = useRef(null);
  const syncInFlight = useRef(false);
  const syncRequestedWhileBusy = useRef(false);
  const isAdminRef = useRef(false);
  const isOnlineRef = useRef(isOnline);

  // Customer Account, Wishlist & Wallet State
  const [currentCustomer, setCurrentCustomer] = useState(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [wishlistIds, setWishlistIds] = useState([]);

  // Public Website Cart + Coupon + Wallet + UPI-Only Checkout
  const [publicCart, setPublicCart] = useState([]);
  const [showPublicCartModal, setShowPublicCartModal] = useState(false);
  const [publicCustomerName, setPublicCustomerName] = useState('');
  const [publicCustomerPhone, setPublicCustomerPhone] = useState('');
  const [liveCategories, setLiveCategories] = useState([]);
  const [liveCombos, setLiveCombos] = useState([]);
  const [liveBanners, setLiveBanners] = useState([]);
  const [livePosQrs, setLivePosQrs] = useState([
    { id: 1, label: 'Shopkeeper QR', upiId: '', imageBase64: '', updatedAt: '' },
    { id: 2, label: 'Other QR', upiId: '', imageBase64: '', updatedAt: '' }
  ]);
  const [posPaymentRef, setPosPaymentRef] = useState('');
  const [posPaymentConfirmed, setPosPaymentConfirmed] = useState(false);
  const [posQrSavingId, setPosQrSavingId] = useState(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatImage, setNewCatImage] = useState('');
  const [newCatSubs, setNewCatSubs] = useState('');
  const [editingCatId, setEditingCatId] = useState(null);
  const [publicCustomerAddress, setPublicCustomerAddress] = useState('');
  const [publicCustomerLat, setPublicCustomerLat] = useState(0);
  const [publicCustomerLng, setPublicCustomerLng] = useState(0);
  const [publicCustomerMapUrl, setPublicCustomerMapUrl] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [useWalletInCart, setUseWalletInCart] = useState(false);
  const [checkoutUtr, setCheckoutUtr] = useState('');
  const [orderSuccessData, setOrderSuccessData] = useState(null);

  // Database Collections
  const [products, setProducts] = useState([]);
  const [isCatalogReady, setIsCatalogReady] = useState(false);
  const [qrs, setQrs] = useState([]);
  const [repairs, setRepairs] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [khataList, setKhataList] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [reviewRequests, setReviewRequests] = useState([]);
  const [redeemRequests, setRedeemRequests] = useState([]);
  const [walletTopups, setWalletTopups] = useState([]);
  const [stockMovements, setStockMovements] = useState([]);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [publicTrackQuery, setPublicTrackQuery] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackNotice, setTrackNotice] = useState('');
  const [warrantySearchPhone, setWarrantySearchPhone] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showSecretCost, setShowSecretCost] = useState(true);
  const [editingProduct, setEditingProduct] = useState(null);
  const [newRawMaterial, setNewRawMaterial] = useState({ name: '', stock: '', unitCost: '', qtyPerKit: '1' });

  // Admin POS 2-Step Billing & Checkout States
  const [posStep, setPosStep] = useState('ITEMS'); // 'ITEMS' | 'PAYMENT'
  const [cart, setCart] = useState([]);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [extraDiscount, setExtraDiscount] = useState(0);
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [cashPaidInput, setCashPaidInput] = useState('');
  const [upiPaidInput, setUpiPaidInput] = useState('');
  const [otherPaidInput, setOtherPaidInput] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [selectedQrId, setSelectedQrId] = useState(1);
  const [rzpOrderLoading, setRzpOrderLoading] = useState(false);
  const [rzpPosQr, setRzpPosQr] = useState(null); // { qr_id, short_url, amount }
  const [rzpPosQrLoading, setRzpPosQrLoading] = useState(false);
  const [rzpPosQrStatus, setRzpPosQrStatus] = useState('');
  const [rzpPosQrError, setRzpPosQrError] = useState('');

  // Admin Forms
  const [newProd, setNewProd] = useState({
    name: '', hi: '', ur: '', brand: '', subCategory: '', category: 'Portable PA & Mics', keywords: '',
    displayPrice: '', mrp: '', minPrice: '', costPrice: '', stock: '',
    warranty: '', description: '', colorVariants: '',
    is99Store: false, videoUrl: '',
    isLegacyStock: false, arrivalDate: '', image: '', images: []
  });
  const [newQr, setNewQr] = useState({ name: '', upiId: '', customQrImage: '' });
  const [newRepair, setNewRepair] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    itemName: '',
    estimatedCost: '',
    advancePaid: ''
  });
  const [newExpense, setNewExpense] = useState({ title: '', amount: '', category: 'Shop Kharcha' });
  const [newCoupon, setNewCoupon] = useState({ code: '', type: 'PERCENT', value: '10', minOrder: '300' });

  const refreshAllData = useCallback(async () => {
    const [p, q, r, inv, kh, exp, raw, ord, cp, rv, rd, wt, sm] = await Promise.all([
      db.products.toArray(),
      db.qrs.toArray(),
      db.repairs.reverse().toArray(),
      db.invoices.reverse().toArray(),
      db.khata.reverse().toArray(),
      db.expenses.reverse().toArray(),
      db.rawMaterials.toArray(),
      db.orders.reverse().toArray(),
      db.coupons.toArray(),
      db.reviewRequests.reverse().toArray(),
      db.redeemRequests.reverse().toArray(),
      db.walletTopups.reverse().toArray(),
      db.stockMovements.reverse().toArray()
    ]);
    const activeQrs = q.filter((item) => !item.isDeleted);
    setProducts(
      p.filter((item) => !item.isDeleted).map((item) => {
        const smartImg = resolveSmartProductImage(item);
        return smartImg !== item.image ? { ...item, image: smartImg } : item;
      })
    );
    setQrs(activeQrs);
    setCoupons(cp.filter((item) => !item.isDeleted));
    setKhataList(kh.filter((item) => !item.isDeleted && (Number(item.totalUdhaar) || 0) > 0));
    setRepairs(r.filter((item) => !item.isDeleted));
    setInvoices(inv.filter((item) => !item.isDeleted));
    setExpenses(exp.filter((item) => !item.isDeleted));
    setRawMaterials(raw.filter((item) => !item.isDeleted));
    setOrders(ord.filter((item) => !item.isDeleted));
    setReviewRequests(rv.filter((item) => !item.isDeleted));
    setRedeemRequests(rd.filter((item) => !item.isDeleted));
    setWalletTopups(wt.filter((item) => !item.isDeleted));
    setStockMovements(sm.filter((item) => !item.isDeleted));
    if (activeQrs.length > 0 && !activeQrs.some((qr) => Number(qr.id) === Number(selectedQrId))) {
      setSelectedQrId(activeQrs[0].id);
    }

    const savedPhone = typeof window !== 'undefined' ? localStorage.getItem('meg_customer_phone') : null;
    if (savedPhone) {
      const cust = await db.customers.where('phone').equals(savedPhone).first();
      if (cust && !cust.isDeleted) {
        setCurrentCustomer(cust);
        setPublicCustomerName((prev) => prev || cust.name || '');
        setPublicCustomerPhone((prev) => prev || cust.phone || '');
        setPublicCustomerAddress((prev) => prev || cust.address || '');
      }
    }
  }, [selectedQrId]);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4500);
  }, []);

  const clearClientDataAfterCloudReset = useCallback(() => {
    setCart([]);
    setPublicCart([]);
    setWishlistIds([]);
    setCurrentCustomer(null);
    setUseWalletInCart(false);
    setPublicCustomerName('');
    setPublicCustomerPhone('');
    setPublicCustomerAddress('');
  }, []);

  const fetchDbSchemaStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/db-status', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setDbSchemaStatus(data);
      }
    } catch {}
  }, []);

  const runCloudSync = useCallback(async ({ replaceCloud = false, notify = false } = {}) => {
    if (!isOnlineRef.current) {
      setSyncStatusInfo((prev) => ({ ...prev, state: 'offline', message: 'Offline — changes saved locally' }));
      if (notify) showToast('Offline — changes saved locally.', 'info');
      return { success: false };
    }
    if (syncInFlight.current) return { success: false };
    syncInFlight.current = true;
    setSyncingCloud(true);
    setSyncStatusInfo((prev) => ({ ...prev, state: 'syncing', message: 'Syncing Firebase...' }));
    try {
      // 1. Always sync live Firebase Firestore products & orders FIRST (fast & single source of truth!)
      const pubRes = await fetch('/api/public-sync', { cache: 'no-store' });
      const pubData = await pubRes.json().catch(() => null);
      if (pubData && (pubData.success || pubData.productsSynced)) {
        await safeMergePublicData(pubData);
        if (Array.isArray(pubData.categories)) {
          setLiveCategories(pubData.categories);
        }
        if (Array.isArray(pubData.combos)) {
          setLiveCombos(pubData.combos);
        }
        if (Array.isArray(pubData.banners)) {
          setLiveBanners(pubData.banners);
        }
        if (Array.isArray(pubData.posQrs) && pubData.posQrs.length > 0) {
          setLivePosQrs([1, 2].map((slotId) => {
            const found = pubData.posQrs.find((q) => Number(q.id) === slotId);
            return {
              id: slotId,
              label: found?.label || (slotId === 2 ? 'Other QR' : 'Shopkeeper QR'),
              upiId: found?.upiId || '',
              imageBase64: found?.imageBase64 || '',
              updatedAt: found?.updatedAt || ''
            };
          }));
        }
      }
      if (isAdminRef.current) {
        const ordRes = await fetch('/api/firebase-order', { cache: 'no-store' });
        if (ordRes.ok) {
          const ordData = await ordRes.json().catch(() => null);
          if (ordData?.success && Array.isArray(ordData.orders)) {
            await db.orders.clear();
            if (ordData.orders.length > 0) {
              await db.orders.bulkPut(ordData.orders.map((o, idx) => ({ ...o, id: idx + 1 })));
            }
          }
        }
      }
      await refreshAllData();
      const syncedAt = new Date().toISOString();
      setSyncStatusInfo({ state: 'synced', message: 'Synced with Firebase', syncedAt });
      if (notify) showToast('Synced live with Firebase!', 'success');
      return { success: true, syncedAt };
    } catch (err) {
      setSyncStatusInfo({ state: 'error', message: err?.message || 'Sync failed' });
      if (notify) showToast(err?.message || 'Sync failed', 'error');
      return { success: false };
    } finally {
      syncInFlight.current = false;
      setSyncingCloud(false);
    }
  }, [refreshAllData, showToast]);

  const scheduleAutoSync = useCallback(() => {
    if (!isAdminRef.current || !isOnlineRef.current) return;
    if (syncInFlight.current) {
      syncRequestedWhileBusy.current = true;
      return;
    }
    window.clearTimeout(autoSyncTimer.current);
    autoSyncTimer.current = window.setTimeout(() => {
      runCloudSync();
    }, 800);
  }, [runCloudSync]);

  const runCloudSyncRef = useRef(runCloudSync);
  runCloudSyncRef.current = runCloudSync;

  useEffect(() => {
    const t = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      runCloudSyncRef.current?.();
    }, 45_000);
    return () => window.clearInterval(t);
  }, []);

  // Client Initialization + Persistent Cart + Firebase Public Sync
  useEffect(() => {
    const todayTimer = window.setTimeout(() => setTodayStr(getIstDateKey()), 0);

    const setup = async () => {
      try {
        await initDatabase();
        const passwordMigration = await migrateLegacyCustomerPasswords();
        if (passwordMigration.failed > 0) {
          console.warn(`Could not securely migrate ${passwordMigration.failed} local customer password(s).`);
        }
        await refreshAllData();

        // Restore Customer Wishlist & Cart so they never disappear on reload
        const savedWish = JSON.parse(localStorage.getItem('meg_wishlist') || '[]');
        if (Array.isArray(savedWish)) setWishlistIds(savedWish);

        const savedCart = JSON.parse(localStorage.getItem('meg_public_cart') || '[]');
        if (Array.isArray(savedCart) && savedCart.length > 0) setPublicCart(savedCart);

        // Pull latest live data from Supabase
        const savedPhone = localStorage.getItem('meg_customer_phone') || '';
        const pubRes = await fetch(`/api/public-sync?phone=${encodeURIComponent(savedPhone)}`, { cache: 'no-store' });
        const pubData = await pubRes.json();
        if (pubData.success || pubData.productsSynced || pubData.couponsSynced || pubData.qrsSynced) {
          const resetApplied = await safeMergePublicData(pubData);
          if (resetApplied) clearClientDataAfterCloudReset();
          if (Array.isArray(pubData.categories)) setLiveCategories(pubData.categories);
          if (Array.isArray(pubData.combos)) setLiveCombos(pubData.combos);
          if (Array.isArray(pubData.banners)) setLiveBanners(pubData.banners);
          if (Array.isArray(pubData.posQrs) && pubData.posQrs.length > 0) {
            setLivePosQrs([1, 2].map((slotId) => {
              const found = pubData.posQrs.find((q) => Number(q.id) === slotId);
              return {
                id: slotId,
                label: found?.label || (slotId === 2 ? 'Other QR' : 'Shopkeeper QR'),
                upiId: found?.upiId || '',
                imageBase64: found?.imageBase64 || '',
                updatedAt: found?.updatedAt || ''
              };
            }));
          }
          await refreshAllData();
        }
      } catch (error) {
        console.error('Shop data load handled:', error);
      } finally {
        setIsCatalogReady(true);
      }

      try {
        const response = await fetch('/api/auth/session', { cache: 'no-store' });
        const session = await response.json();
        const authed = session.authenticated === true;
        setIsAdmin(authed);
        isAdminRef.current = authed;
        if (authed) {
          fetchDbSchemaStatus();
          runCloudSync();
        }
      } catch {
        setIsAdmin(false);
        isAdminRef.current = false;
      }
    };
    setup();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    const handleOnline = () => {
      isOnlineRef.current = true;
      setIsOnline(true);
      scheduleAutoSync();
    };
    const handleOffline = () => {
      isOnlineRef.current = false;
      setIsOnline(false);
    };
    const handleFocus = () => scheduleAutoSync();
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearTimeout(todayTimer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('focus', handleFocus);
      window.clearTimeout(autoSyncTimer.current);
    };
  }, [refreshAllData, scheduleAutoSync, runCloudSync, fetchDbSchemaStatus, clearClientDataAfterCloudReset]);

  // Auto-save Public Cart to localStorage whenever it changes
  useEffect(() => {
    if (typeof window !== 'undefined' && isCatalogReady) {
      localStorage.setItem('meg_public_cart', JSON.stringify(publicCart));
    }
  }, [publicCart, isCatalogReady]);

  useEffect(() => {
    isAdminRef.current = isAdmin;
    if (!isAdmin) return undefined;
    scheduleAutoSync();
    const interval = window.setInterval(scheduleAutoSync, 15000 + Math.floor(Math.random() * 5000));
    return () => window.clearInterval(interval);
  }, [isAdmin, scheduleAutoSync]);

  useEffect(() => {
    if (!isCatalogReady || isAdmin) return undefined;
    let active = true;
    let refreshInFlight = false;
    const refreshPublicCatalog = async () => {
      if (!active || refreshInFlight || document.visibilityState !== 'visible') return;
      refreshInFlight = true;
      try {
        const response = await fetch('/api/catalog', { cache: 'no-store' });
        if (!response.ok) return;
        const data = await response.json();
        if (!active || !Array.isArray(data.products)) return;
        const resetApplied = await safeMergePublicData({
          productsSynced: true,
          products: data.products,
          syncEpoch: data.syncEpoch
        });
        if (resetApplied) clearClientDataAfterCloudReset();
        await refreshAllData();
      } catch {
        // Keep showing the last saved catalog when the shop or network is offline.
      } finally {
        refreshInFlight = false;
      }
    };
    const interval = window.setInterval(refreshPublicCatalog, 30_000);
    window.addEventListener('focus', refreshPublicCatalog);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshPublicCatalog);
    };
  }, [isAdmin, isCatalogReady, refreshAllData, clearClientDataAfterCloudReset]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } else {
      alert(
        '📲 To Install Mujahid Electronic Goods App:\n\n' +
        '• Windows Laptop (Chrome/Edge): Click Install icon in address bar.\n' +
        '• Android Chrome: Tap ⋮ -> "Add to Home screen / Install app".\n' +
        '• iPhone (Safari): Tap Share -> "Add to Home Screen".'
      );
    }
  };

  const handleCloudSync = async () => {
    setSyncingCloud(true);
    try {
      const pubRes = await fetch('/api/public-sync', { cache: 'no-store' });
      const pubData = await pubRes.json().catch(() => null);
      if (pubData && (pubData.success || pubData.productsSynced)) {
        await safeMergePublicData(pubData);
        await refreshAllData();
      }
    } catch {
      // Fall through to standard cloud sync
    }
    await runCloudSync({ notify: true });
  };

  const replaceCloudWithLocalData = async () => {
    await runCloudSync({ replaceCloud: true, notify: true });
  };

  const selectAdminTab = (tab) => {
    setAdminTab(tab);
    setAdminNavCollapsed(true);
    scheduleAutoSync();
  };

  // ================= CATEGORIES, PRICE FILTER, SORT & FUZZY SEARCH =================
  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map(p => p.category).filter(Boolean)));
    return ['ALL', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    let baseList = isAdmin || selectedCategory === 'ALL'
      ? products
      : products.filter(p => p.category === selectedCategory);

    if (!isAdmin && selectedSubCategory) {
      const subLow = selectedSubCategory.toLowerCase();
      baseList = baseList.filter((p) => {
        const b = String(p.subCategory || p.brand || '').toLowerCase();
        const n = String(p.name || '').toLowerCase();
        const k = String(p.keywords || '').toLowerCase();
        return b.includes(subLow) || n.includes(subLow) || k.includes(subLow);
      });
    }

    if (!isAdmin && priceFilter !== 'ALL') {
      baseList = baseList.filter((p) => {
        const price = Number(p.displayPrice) || 0;
        if (priceFilter === 'UNDER_500') return price < 500;
        if (priceFilter === '500_1500') return price >= 500 && price <= 1500;
        if (priceFilter === 'ABOVE_1500') return price > 1500;
        return true;
      });
    }

    const q = searchQuery.trim();
    if (q) {
      baseList = searchProducts(baseList, q);
    }

    if (!isAdmin) {
      const sorted = [...baseList];
      if (sortBy === 'PRICE_ASC') sorted.sort((a, b) => (a.displayPrice || 0) - (b.displayPrice || 0));
      else if (sortBy === 'PRICE_DESC') sorted.sort((a, b) => (b.displayPrice || 0) - (a.displayPrice || 0));
      else if (sortBy === 'DISCOUNT') sorted.sort((a, b) => getPricingMeta(b).discountPct - getPricingMeta(a).discountPct);
      return sorted;
    }
    return baseList;
  }, [products, searchQuery, selectedCategory, priceFilter, sortBy, isAdmin]);

  const liveSelectedProduct = useMemo(() => {
    if (!selectedProduct) return null;
    return products.find((product) => Number(product.id) === Number(selectedProduct.id)) || selectedProduct;
  }, [products, selectedProduct]);

  // ================= VOICE SEARCH =================
  const handleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return alert('Use Chrome or Edge on Windows/Android for Voice Search!');
    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'hi' ? 'hi-IN' : lang === 'ur' ? 'ur-IN' : 'en-IN';
    setIsListening(true);
    recognition.start();
    recognition.onresult = (event) => {
      setSearchQuery(event.results[0][0].transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
  };

  // ================= WISHLIST & CART + / - STEPPER =================
  const toggleWishlist = (productId) => {
    setWishlistIds((prev) => {
      const next = prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId];
      localStorage.setItem('meg_wishlist', JSON.stringify(next));
      return next;
    });
  };

  const addToPublicCart = (prod) => {
    setPublicCart(prev => {
      const exists = prev.find(i => i.id === prod.id && !i.is99StoreItem && !i.isCombo);
      if (exists) return prev.map(i => (i.id === prod.id && !i.is99StoreItem && !i.isCombo) ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...prod, qty: 1, is99StoreItem: false, isCombo: false }];
    });
  };

  const add99ItemToCart = (prod) => {
    const regSub = publicCart.filter((i) => !i.is99StoreItem).reduce((s, i) => s + i.qty * i.displayPrice, 0);
    if (regSub < 5000) {
      showToast(`Add ₹${5000 - regSub} more in regular items to unlock the ₹99 Store!`, 'info');
      return;
    }
    const cartKey = `99_${prod.id}`;
    setPublicCart((prev) => {
      const exists = prev.find((i) => i.cartKey === cartKey);
      if (exists) return prev.map((i) => i.cartKey === cartKey ? { ...i, qty: i.qty + 1 } : i);
      return [
        ...prev,
        {
          ...prod,
          id: prod.id,
          cartKey,
          name: `${prod.name} (₹99 Store)`,
          displayPrice: 99,
          qty: 1,
          is99StoreItem: true,
          isCombo: false
        }
      ];
    });
    showToast(`Added ${prod.name} for ₹99!`, 'success');
  };

  const addComboToCart = (combo) => {
    const cartKey = `combo_${combo.id}`;
    const comboItemId = 900000 + (Number(combo.id) || 1);
    setPublicCart((prev) => {
      const exists = prev.find((i) => i.cartKey === cartKey);
      if (exists) return prev.map((i) => i.cartKey === cartKey ? { ...i, qty: i.qty + 1 } : i);
      return [
        ...prev,
        {
          id: comboItemId,
          cartKey,
          name: `${combo.title} (${combo.badge || 'Combo'})`,
          displayPrice: Number(combo.comboPrice) || 0,
          mrp: Number(combo.mrp) || Number(combo.comboPrice) || 0,
          image: combo.imageBase64 || '/shop-logo.jpg',
          qty: 1,
          isCombo: true,
          is99StoreItem: false
        }
      ];
    });
    showToast(`Added combo "${combo.title}" to cart!`, 'success');
  };

  const updatePublicCartQty = (productId, delta, cartKey = null) => {
    setPublicCart((prev) =>
      prev
        .map((item) => {
          const hit = cartKey ? item.cartKey === cartKey : (!item.cartKey && item.id === productId);
          return hit ? { ...item, qty: item.qty + delta } : item;
        })
        .filter((item) => item.qty > 0)
    );
  };

  const handlePublicBuyNow = (prod) => {
    addToPublicCart(prod);
    setShowPublicCartModal(true);
  };

  // ================= CUSTOMER AUTH, PROFILE, WALLET TOPUP & REDEEM =================
  const pushPublicAction = async (action, data) => {
    try {
      const res = await fetch('/api/public-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, data })
      });
      const json = await res.json().catch(() => ({}));
      return { ok: res.ok && json.success === true, status: res.status, data: json };
    } catch (err) {
      return { ok: false, status: 0, data: { offline: true, error: err?.message || 'Network unavailable' } };
    }
  };

  const handleCustomerSignup = async ({ name, phone, email, password }) => {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) return { success: false, error: 'Please enter a valid 10-digit mobile number.' };

    const now = new Date().toISOString();
    const newId = generateId();
    const customer = {
      id: newId,
      name: name.trim(),
      phone: cleanPhone,
      email: email.trim(),
      address: '',
      passwordHash: await hashCustomerPassword(password),
      walletBalance: 0,
      createdAt: now,
      updatedAt: now
    };

    const res = await pushPublicAction('customer_signup', { ...customer, password });
    if (!res.ok) {
      if (res.status === 409) {
        return { success: false, error: res.data?.error || 'Account already exists for this mobile number. Please login!' };
      }
      if (!res.data?.offline) {
        return { success: false, error: res.data?.error || 'Signup failed. Please try again.' };
      }
      const existingLocal = await db.customers.where('phone').equals(cleanPhone).first();
      if (existingLocal) {
        return { success: false, error: 'Account already exists locally for this mobile number. Please login!' };
      }
    }

    const saved = res.data?.customer
      ? { ...customer, ...res.data.customer, passwordHash: customer.passwordHash }
      : customer;
    await safeMergeByUniqueKey(db.customers, [saved], 'phone');
    const localCust = await db.customers.where('phone').equals(cleanPhone).first();
    localStorage.setItem('meg_customer_phone', cleanPhone);
    setCurrentCustomer(localCust || saved);
    setPublicCustomerName((localCust || saved).name);
    setPublicCustomerPhone(cleanPhone);
    alert('✅ Account created! Leave a Google Maps review or add money in your Wallet tab.');
    await refreshAllData();
    return { success: true };
  };

  const handleCustomerLogin = async ({ phone, password }) => {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) return { success: false, error: 'Enter a valid 10-digit mobile number.' };

    const res = await pushPublicAction('customer_login', { phone: cleanPhone, password });
    if (res.ok && res.data?.customer) {
      const localCustomer = {
        ...res.data.customer,
        passwordHash: await hashCustomerPassword(password)
      };
      await safeMergeByUniqueKey(db.customers, [localCustomer], 'phone');
      if (res.data.orders?.length) await safeMergeByUniqueKey(db.orders, res.data.orders, 'orderNo');
      if (res.data.walletTopups?.length) await db.walletTopups.bulkPut(res.data.walletTopups);
      if (res.data.reviewRequests?.length) await db.reviewRequests.bulkPut(res.data.reviewRequests);
      if (res.data.redeemRequests?.length) await db.redeemRequests.bulkPut(res.data.redeemRequests);

      const cust = await db.customers.where('phone').equals(cleanPhone).first();
      const activeCust = cust || res.data.customer;
      localStorage.setItem('meg_customer_phone', cleanPhone);
      setCurrentCustomer(activeCust);
      setPublicCustomerName(activeCust.name || '');
      setPublicCustomerPhone(activeCust.phone || '');
      setPublicCustomerAddress(activeCust.address || '');
      setShowCustomerModal(false);
      await refreshAllData();
      return { success: true };
    }

    if (res.status === 401 || res.status === 400) {
      return { success: false, error: res.data?.error || 'Invalid mobile number or password.' };
    }

    // Offline fallback only when server is unreachable
    const localCust = await db.customers.where('phone').equals(cleanPhone).first();
    const passwordMatches = localCust && (
      (await verifyCustomerPassword(password, localCust.passwordHash)) ||
      (typeof localCust.password === 'string' && localCust.password === password)
    );
    if (!passwordMatches) {
      return { success: false, error: res.data?.error || 'Invalid mobile number or password.' };
    }
    if (localCust.password) {
      const migratedLocalCustomer = { ...localCust, passwordHash: await hashCustomerPassword(password) };
      delete migratedLocalCustomer.password;
      await db.customers.put(migratedLocalCustomer);
    }
    localStorage.setItem('meg_customer_phone', cleanPhone);
    setCurrentCustomer(localCust);
    setPublicCustomerName(localCust.name || '');
    setPublicCustomerPhone(localCust.phone || '');
    setPublicCustomerAddress(localCust.address || '');
    setShowCustomerModal(false);
    await refreshAllData();
    return { success: true };
  };

  const handleUpdateCustomerProfile = async ({ name, email, address, latitude = 0, longitude = 0, mapUrl = '', newPassword = '' }) => {
    if (!currentCustomer) return;
    const now = new Date().toISOString();
    const updated = {
      ...currentCustomer,
      name: (name || currentCustomer.name).trim(),
      email: (email ?? currentCustomer.email ?? '').trim(),
      address: (address ?? currentCustomer.address ?? '').trim(),
      latitude: latitude || currentCustomer.latitude || 0,
      longitude: longitude || currentCustomer.longitude || 0,
      mapUrl: mapUrl || currentCustomer.mapUrl || '',
      updatedAt: now
    };
    if (newPassword && newPassword.trim().length >= 4) {
      updated.passwordHash = await hashCustomerPassword(newPassword.trim());
    }
    await db.customers.update(currentCustomer.id, updated);
    const res = await pushPublicAction('customer_upsert', updated);
    const finalCust = res.data?.customer ? { ...updated, ...res.data.customer, id: currentCustomer.id } : updated;
    if (res.ok && res.data?.customer) {
      await db.customers.update(currentCustomer.id, finalCust);
    }
    setCurrentCustomer(finalCust);
    setPublicCustomerName(finalCust.name);
    setPublicCustomerAddress(finalCust.address);
    if (finalCust.mapUrl) setPublicCustomerMapUrl(finalCust.mapUrl);
    showToast?.(newPassword ? 'Profile & password updated!' : res.ok ? 'Profile & location saved!' : 'Saved locally (will sync online).', 'success');
    await refreshAllData();
  };

  const handleFetchCheckoutGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      alert('GPS location is not supported in this browser.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const mapUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
        setPublicCustomerLat(latitude);
        setPublicCustomerLng(longitude);
        setPublicCustomerMapUrl(mapUrl);
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
          const d = await r.json();
          if (d?.display_name) setPublicCustomerAddress(d.display_name);
        } catch {
          setPublicCustomerAddress(`Lat ${latitude.toFixed(5)}, Lng ${longitude.toFixed(5)}`);
        } finally {
          setGpsLoading(false);
        }
      },
      () => {
        setGpsLoading(false);
        alert('Location access denied or unavailable. Please type your address manually.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCustomerLogout = () => {
    localStorage.removeItem('meg_customer_phone');
    setCurrentCustomer(null);
    setUseWalletInCart(false);
    setShowCustomerModal(false);
  };

  const handleRequestWalletTopup = async ({ amount, utr }) => {
    if (!currentCustomer) return;
    if (!amount || amount < 10 || !utr.trim()) {
      return alert('Enter valid amount (min ₹10) and 12-digit UPI UTR!');
    }
    const now = new Date().toISOString();
    const req = {
      id: generateId(),
      customerPhone: currentCustomer.phone,
      customerName: currentCustomer.name,
      amount: Number(amount),
      utr: utr.trim(),
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'PENDING_SYNC'
    };
    await db.walletTopups.add(req);
    const res = await pushPublicAction('wallet_topup_create', req);
    if (res.ok) {
      await db.walletTopups.update(req.id, { syncStatus: 'SYNCED' });
    }
    await refreshAllData();
    alert(
      res.ok
        ? `✅ Add-money request for ₹${amount} submitted! Wallet will update once approved by Admin.`
        : `⚠️ Saved locally (server sync failed: ${res.data?.error || 'offline'}). Please retry or inform the shop.`
    );
  };

  const handleSubmitGoogleReview = async (reviewerName) => {
    if (!currentCustomer) return;
    if (!reviewerName.trim()) return alert('Enter the name you used on Google Maps.');
    const now = new Date().toISOString();
    const req = {
      id: generateId(),
      customerPhone: currentCustomer.phone,
      customerName: currentCustomer.name,
      reviewerName: reviewerName.trim(),
      rewardAmount: 50,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'PENDING_SYNC'
    };
    await db.reviewRequests.add(req);
    const res = await pushPublicAction('review_request_create', req);
    if (res.ok) {
      await db.reviewRequests.update(req.id, { syncStatus: 'SYNCED' });
    }
    await refreshAllData();
    alert(
      res.ok
        ? '✅ Review submitted! Once verified by Mujahid Electronic Goods, ₹50 will be credited to your wallet.'
        : `⚠️ Review saved locally (cloud sync pending: ${res.data?.error || 'offline'}).`
    );
  };

  const handleRequestRedeem = async (upiId) => {
    if (!currentCustomer || (currentCustomer.walletBalance || 0) < 50) return;
    if (!upiId.trim()) return alert('Please enter your UPI ID.');
    const now = new Date().toISOString();
    const req = {
      id: generateId(),
      customerPhone: currentCustomer.phone,
      customerName: currentCustomer.name,
      upiId: upiId.trim(),
      amount: currentCustomer.walletBalance,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'PENDING_SYNC'
    };
    await db.redeemRequests.add(req);
    const res = await pushPublicAction('redeem_request_create', req);
    if (res.ok) {
      await db.redeemRequests.update(req.id, { syncStatus: 'SYNCED' });
    }
    await refreshAllData();
    alert(
      res.ok
        ? `✅ Redeem request for ₹${currentCustomer.walletBalance} to ${upiId.trim()} submitted!`
        : `⚠️ Saved locally (cloud sync pending: ${res.data?.error || 'offline'}).`
    );
  };

  // ================= PUBLIC CART CALCULATIONS & UPI-ONLY ORDER =================
  const regularCartSubtotal = publicCart
    .filter((i) => !i.is99StoreItem)
    .reduce((sum, i) => sum + i.qty * i.displayPrice, 0);
  const store99Unlocked = regularCartSubtotal >= 5000;
  const publicCartSubtotal = publicCart.reduce(
    (sum, i) => sum + i.qty * (i.is99StoreItem ? 99 : i.displayPrice),
    0
  );

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (publicCartSubtotal < (appliedCoupon.minOrder || 0)) return 0;
    if (appliedCoupon.type === 'PERCENT') return Math.round((publicCartSubtotal * appliedCoupon.value) / 100);
    return Math.min(publicCartSubtotal, appliedCoupon.value);
  }, [appliedCoupon, publicCartSubtotal]);

  const walletDiscount = useMemo(() => {
    if (!useWalletInCart || !currentCustomer) return 0;
    const afterCoupon = Math.max(0, publicCartSubtotal - couponDiscount);
    return Math.min(afterCoupon, currentCustomer.walletBalance || 0);
  }, [useWalletInCart, currentCustomer, publicCartSubtotal, couponDiscount]);

  const publicCartFinalTotal = Math.max(0, publicCartSubtotal - couponDiscount - walletDiscount);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.active !== false && !c.isDeleted);
    if (!found) return alert('Invalid or expired coupon code.');
    if (publicCartSubtotal < (found.minOrder || 0)) {
      return alert(`Minimum order of ₹${found.minOrder} required for coupon ${found.code}.`);
    }
    setAppliedCoupon(found);
  };

  const finalizePaidOrder = async ({ paymentMethod, paymentRef, paymentVerified }) => {
    const finalName = (publicCustomerName || currentCustomer?.name || '').trim();
    const rawPhone = (publicCustomerPhone || currentCustomer?.phone || '').trim();
    const cleanPhone = rawPhone.replace(/\D/g, '').slice(-10);
    const finalAddr = (publicCustomerAddress || currentCustomer?.address || '').trim();
    const now = new Date();
    const istKey = getIstDateKey(now).replace(/-/g, '');
    const orderNo = `ORD-${istKey}-${now.getTime().toString().slice(-6)}-${Math.floor(Math.random() * 100).toString().padStart(2, '0')}`;
    const order = {
      orderNo,
      customerName: finalName,
      customerPhone: cleanPhone,
      customerEmail: (currentCustomer?.email || '').trim().toLowerCase(),
      address: finalAddr,
      latitude: publicCustomerLat || currentCustomer?.latitude || 0,
      longitude: publicCustomerLng || currentCustomer?.longitude || 0,
      mapUrl: publicCustomerMapUrl || currentCustomer?.mapUrl || '',
      items: publicCart.map(({ id, name, qty, displayPrice }) => ({ id, name, qty, displayPrice })),
      subtotal: publicCartSubtotal,
      couponCode: appliedCoupon?.code || '',
      couponDiscount,
      discount: couponDiscount,
      walletUsed: walletDiscount,
      total: publicCartFinalTotal,
      payMethod: paymentMethod === 'RAZORPAY' ? 'Razorpay Online' : paymentMethod,
      paymentMethod,
      utrRef: paymentRef,
      paymentUtr: paymentRef,
      paymentVerified: Boolean(paymentVerified),
      status: paymentVerified ? 'CONFIRMED' : 'NEW',
      source: 'WEBSITE',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      syncStatus: 'PENDING_SYNC'
    };

    const res = await pushPublicAction('order_create', order);
    if (!res.ok && !res.data?.offline) {
      return alert(`⚠️ Could not submit order to shop server: ${res.data?.error || 'Please try again or contact the shop.'}`);
    }

    const finalOrder = { ...order, syncStatus: res.ok ? 'SYNCED' : 'PENDING_SYNC' };
    await safeMergeByUniqueKey(db.orders, [finalOrder], 'orderNo');

    if (walletDiscount > 0 && currentCustomer) {
      const updatedCust = {
        ...currentCustomer,
        walletBalance: res.data?.customer?.walletBalance ?? Math.max(0, (currentCustomer.walletBalance || 0) - walletDiscount),
        updatedAt: now.toISOString()
      };
      await db.customers.update(currentCustomer.id, updatedCust);
      setCurrentCustomer(updatedCust);
    }

    setPublicCart([]);
    localStorage.removeItem('meg_public_cart');
    setAppliedCoupon(null);
    setCouponInput('');
    setUseWalletInCart(false);
    setCheckoutUtr('');
    setShowPublicCartModal(false);
    setOrderSuccessData(finalOrder);
    await refreshAllData();
  };

  const loadRazorpaySdk = () =>
    new Promise((resolve, reject) => {
      if (typeof window !== 'undefined' && window.Razorpay) return resolve(true);
      const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(true));
        existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay SDK')));
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.async = true;
      s.onload = () => resolve(true);
      s.onerror = () => reject(new Error('Failed to load Razorpay SDK'));
      document.head.appendChild(s);
    });

  const handlePlaceDirectOrder = async () => {
    if (publicCart.length === 0) return;
    const finalName = (publicCustomerName || currentCustomer?.name || '').trim();
    const rawPhone = (publicCustomerPhone || currentCustomer?.phone || '').trim();
    const cleanPhone = rawPhone.replace(/\D/g, '').slice(-10);
    if (!finalName || cleanPhone.length !== 10) {
      return alert('Please enter your Name and a valid 10-digit Mobile Number to place the order.');
    }
    const has99Items = publicCart.some((i) => i.is99StoreItem);
    if (has99Items && !store99Unlocked) {
      return alert(`₹99 Store items require ₹5,000+ in regular items. Add ₹${5000 - regularCartSubtotal} more or remove ₹99 items.`);
    }
    if (publicCartFinalTotal <= 0) {
      await finalizePaidOrder({ paymentMethod: 'WALLET_FULL', paymentRef: 'WALLET', paymentVerified: true });
      return;
    }

    setRzpOrderLoading(true);
    try {
      await loadRazorpaySdk();
      const res = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Math.round(publicCartFinalTotal * 100),
          currency: 'INR',
          receipt: `MEG-${Date.now().toString().slice(-6)}`
        })
      });
      const data = await res.json();
      if (!res.ok || !data.order_id) {
        throw new Error(data.error || 'Could not create Razorpay order.');
      }
      const rzp = new window.Razorpay({
        key: data.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: data.amount,
        currency: data.currency,
        name: 'Mujahid Electronic Goods',
        description: `Order Payment (₹${publicCartFinalTotal})`,
        order_id: data.order_id,
        prefill: { name: finalName, contact: cleanPhone },
        theme: { color: '#1d4ed8' },
        retry: { enabled: true, max_count: 3 },
        config: {
          display: {
            blocks: {
              upi_block: { name: 'Pay via UPI (GPay / PhonePe / Paytm / BHIM)', instruments: [{ method: 'upi' }] },
              card_block: { name: 'Credit / Debit / ATM Card', instruments: [{ method: 'card' }] },
              other_block: { name: 'Netbanking & Wallets', instruments: [{ method: 'netbanking' }, { method: 'wallet' }] }
            },
            sequence: ['block.upi_block', 'block.card_block', 'block.other_block'],
            preferences: { show_default_blocks: true }
          }
        },
        modal: {
          ondismiss: () => setRzpOrderLoading(false)
        },
        handler: async (response) => {
          try {
            const vRes = await fetch('/api/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              })
            });
            const vData = await vRes.json();
            if (!vRes.ok || !vData.verified) {
              throw new Error(vData.error || 'Payment signature verification failed.');
            }
            await finalizePaidOrder({
              paymentMethod: 'RAZORPAY',
              paymentRef: response.razorpay_payment_id,
              paymentVerified: true
            });
          } catch (err) {
            alert(`⚠️ ${err.message}`);
          } finally {
            setRzpOrderLoading(false);
          }
        }
      });
      rzp.on('payment.failed', (resp) => {
        setRzpOrderLoading(false);
        alert(`Payment failed: ${resp?.error?.description || 'Please retry.'}`);
      });
      rzp.open();
    } catch (err) {
      setRzpOrderLoading(false);
      alert(`⚠️ ${err.message}`);
    }
  };

  // ================= CROSS-DEVICE PUBLIC TRACKING LOOKUP =================
  const handleTrackLookup = async (e) => {
    if (e) e.preventDefault();
    const q = publicTrackQuery.trim();
    if (q.length < 6) {
      setTrackNotice('Enter a 10-digit mobile number or full Order / Repair / Bill number (e.g. ORD-..., REP-..., MEG-...).');
      return;
    }
    setTrackLoading(true);
    setTrackNotice('');
    try {
      const res = await fetch(`/api/public-sync?query=${encodeURIComponent(q)}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success || data.orders || data.repairs || data.invoices) {
        await safeMergePublicData(data);
        await refreshAllData();
        const foundAny = (data.orders?.length || 0) + (data.repairs?.length || 0) + (data.invoices?.length || 0) > 0;
        if (!foundAny) {
          setTrackNotice('No matching online order, repair ticket, or bill found in cloud records for this reference/mobile.');
        }
      } else {
        setTrackNotice(data.error || 'Could not reach cloud tracking right now; showing locally saved records.');
      }
    } catch {
      setTrackNotice('Offline — showing locally saved records only.');
    } finally {
      setTrackLoading(false);
    }
  };

  // ================= COMPRESSED IMAGE & INLINE STOCK HANDLERS =================
  const handleUpdateProductImage = async (productId, event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;
    try {
      const compressedList = await Promise.all(files.slice(0, 4).map((file) => compressImageFile(file)));
      const existing = await db.products.get(productId);
      const mergedGallery = Array.from(new Set([...compressedList, ...(existing?.images || [])])).slice(0, 5);
      await db.products.update(productId, {
        image: compressedList[0],
        images: mergedGallery,
        updatedAt: new Date().toISOString(),
        syncStatus: 'SYNCED'
      });
      const updated = await db.products.get(productId);
      if (updated) {
        fetch('/api/firebase-product', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product: { ...updated, imageBase64: updated.image, extraImagesBase64: (updated.images || []).slice(1) } })
        }).catch(() => {});
      }
      await refreshAllData();
      showToast(`${compressedList.length} product photo${compressedList.length === 1 ? '' : 's'} saved. Syncing to other devices.`, 'success');
    } catch (error) {
      showToast(error.message || 'The product photo could not be saved.', 'error');
    }
  };

  const handleQuickStockAdjust = async (prod, delta) => {
    const prevStock = Number(prod.stock) || 0;
    const nextStock = Math.max(0, prevStock + delta);
    const now = new Date().toISOString();
    await db.transaction('rw', db.products, db.stockMovements, db.auditLogs, async () => {
      await db.products.update(prod.id, { stock: nextStock, updatedAt: now, syncStatus: 'SYNCED' });
      await db.stockMovements.add({
        id: generateId(),
        productId: prod.id,
        productName: prod.name,
        type: delta > 0 ? 'RESTOCK' : 'ADJUSTMENT',
        quantity: nextStock - prevStock,
        previousStock: prevStock,
        newStock: nextStock,
        referenceId: delta > 0 ? 'Quick Restock' : 'Stock Adjustment',
        createdAt: now,
        updatedAt: now,
        syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
      });
      await db.auditLogs.add({
        id: generateId(),
        action: 'ADJUST_STOCK',
        entityType: 'product',
        entityId: prod.id,
        createdAt: now,
        updatedAt: now,
        syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
      });
    });
    fetch('/api/firebase-product', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product: { ...prod, stock: nextStock, updatedAt: now, imageBase64: prod.image, extraImagesBase64: (prod.images || []).slice(1) } })
    }).catch(() => {});
    await refreshAllData();
  };

  const handleSaveProductEdit = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    const now = new Date().toISOString();
    const existing = await db.products.get(editingProduct.id);
    const prevStock = Number(existing?.stock) || 0;
    const nextStock = Math.max(0, Number(editingProduct.stock) || 0);
    const nextDisplayPrice = Math.max(0, Number(editingProduct.displayPrice) || 0);
    const nextMrp = Math.max(nextDisplayPrice, Number(editingProduct.mrp) || 0);

    const updatedFields = {
      name: editingProduct.name.trim() || existing.name,
      hi: String(editingProduct.hi || '').trim() || editingProduct.name.trim() || existing.name,
      ur: String(editingProduct.ur || '').trim() || editingProduct.name.trim() || existing.name,
      brand: String(editingProduct.brand || '').trim() || existing?.brand || 'Mujahid',
      subCategory: String(editingProduct.subCategory || editingProduct.brand || '').trim(),
      category: editingProduct.category.trim() || existing.category,
      keywords: editingProduct.keywords || '',
      displayPrice: nextDisplayPrice,
      mrp: nextMrp,
      minPrice: Math.max(0, Number(editingProduct.minPrice) || 0),
      costPrice: Math.max(0, Number(editingProduct.costPrice) || 0),
      stock: nextStock,
      warranty: editingProduct.warranty.trim(),
      description: editingProduct.description || '',
      is99Store: Boolean(editingProduct.is99Store),
      videoUrl: String(editingProduct.videoUrl || '').trim(),
      updatedAt: now,
      syncStatus: 'SYNCED'
    };
    await db.transaction('rw', db.products, db.stockMovements, async () => {
      await db.products.update(editingProduct.id, updatedFields);
      if (nextStock !== prevStock) {
        await db.stockMovements.add({
          id: generateId(),
          productId: editingProduct.id,
          productName: updatedFields.name,
          type: nextStock > prevStock ? 'RESTOCK' : 'ADJUSTMENT',
          quantity: nextStock - prevStock,
          previousStock: prevStock,
          newStock: nextStock,
          referenceId: 'Product Edit',
          createdAt: now,
          updatedAt: now,
          syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
        });
      }
    });
    await fetch('/api/firebase-product', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product: { ...existing, ...updatedFields, imageBase64: existing?.image || '', extraImagesBase64: (existing?.images || []).slice(1) } })
    }).catch(() => {});
    setEditingProduct(null);
    await refreshAllData();
  };

  const handleDeleteSingleProduct = async (prod) => {
    if (!confirm(`Delete "${prod.name}" permanently from Website, App & Firebase?`)) return;
    // Record short-lived tombstone so background polling never resurrects it while delete completes!
    try {
      const rawDel = JSON.parse(localStorage.getItem('meg_deleted_prod_ids') || '{}');
      rawDel[String(prod.id)] = Date.now();
      localStorage.setItem('meg_deleted_prod_ids', JSON.stringify(rawDel));
    } catch {}
    await db.products.delete(prod.id);
    setProducts((prev) => prev.filter((p) => Number(p.id) !== Number(prod.id)));
    try {
      const res = await fetch(`/api/firebase-product?id=${encodeURIComponent(prod.id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Cloud delete returned an error.');
      showToast?.(`Deleted "${prod.name}" from cloud & all devices.`, 'success');
    } catch (err) {
      showToast?.(err?.message || `Could not confirm cloud delete for "${prod.name}".`, 'error');
    }
    await refreshAllData();
  };

  // ================= ADMIN COUPON, WALLET TOPUP & REVIEW APPROVALS =================
  const handleAddCoupon = async (e) => {
    e.preventDefault();
    const code = newCoupon.code.trim().toUpperCase();
    if (!code) return alert('Enter Coupon Code!');
    const now = new Date().toISOString();
    const existing = await db.coupons.where('code').equals(code).first();
    if (existing) {
      await db.coupons.update(existing.id, {
        type: newCoupon.type,
        value: Number(newCoupon.value) || 0,
        minOrder: Number(newCoupon.minOrder) || 0,
        active: true,
        isDeleted: false,
        updatedAt: now
      });
    } else {
      await db.coupons.add({
        id: generateId(),
        code,
        type: newCoupon.type,
        value: Number(newCoupon.value) || 0,
        minOrder: Number(newCoupon.minOrder) || 0,
        active: true,
        isDeleted: false,
        updatedAt: now
      });
    }
    setNewCoupon({ code: '', type: 'PERCENT', value: '10', minOrder: '300' });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleApproveWalletTopup = async (req, approve) => {
    const now = new Date().toISOString();
    await db.walletTopups.update(req.id, { status: approve ? 'APPROVED' : 'REJECTED', updatedAt: now });
    if (approve) {
      const cust = await db.customers.where('phone').equals(req.customerPhone).first();
      if (cust) {
        await db.customers.update(cust.id, {
          walletBalance: (cust.walletBalance || 0) + (req.amount || 0),
          updatedAt: now
        });
      }
    }
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleApproveReview = async (req, approve) => {
    const now = new Date().toISOString();
    await db.reviewRequests.update(req.id, { status: approve ? 'APPROVED' : 'REJECTED', updatedAt: now });
    if (approve) {
      const cust = await db.customers.where('phone').equals(req.customerPhone).first();
      if (cust) {
        await db.customers.update(cust.id, {
          walletBalance: (cust.walletBalance || 0) + (req.rewardAmount || 50),
          updatedAt: now
        });
      }
    }
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleApproveRedeem = async (req, paid) => {
    const now = new Date().toISOString();
    await db.redeemRequests.update(req.id, { status: paid ? 'PAID' : 'REJECTED', updatedAt: now });
    if (paid) {
      const cust = await db.customers.where('phone').equals(req.customerPhone).first();
      if (cust) {
        await db.customers.update(cust.id, {
          walletBalance: Math.max(0, (cust.walletBalance || 0) - (req.amount || 0)),
          updatedAt: now
        });
      }
    }
    await refreshAllData();
    scheduleAutoSync();
  };

  // ================= RAW MATERIALS & KIT ASSEMBLY =================
  const handleAssembleDawatKit = async () => {
    const kitsToBuild = Number(prompt('How many complete "Dawat Mic Sets" do you want to assemble?', '1')) || 0;
    if (kitsToBuild <= 0) return;
    for (const rm of rawMaterials) {
      const needed = (rm.qtyPerKit || 1) * kitsToBuild;
      if (rm.stock < needed) return alert(`Not enough "${rm.name}"! Needed: ${needed}, Available: ${rm.stock}`);
    }
    const now = new Date().toISOString();
    for (const rm of rawMaterials) {
      const needed = (rm.qtyPerKit || 1) * kitsToBuild;
      await db.rawMaterials.update(rm.id, { stock: rm.stock - needed, updatedAt: now });
    }
    const dawatProd = products.find(p => p.name.toLowerCase().includes('dawat mic'));
    if (dawatProd) {
      const prevStock = Number(dawatProd.stock) || 0;
      const newStock = prevStock + kitsToBuild;
      await db.products.update(dawatProd.id, {
        stock: newStock,
        arrivalDate: `Assembled on ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
        updatedAt: now
      });
      await db.stockMovements.add({
        id: generateId(),
        productId: dawatProd.id,
        productName: dawatProd.name,
        type: 'RESTOCK',
        quantity: kitsToBuild,
        previousStock: prevStock,
        newStock,
        referenceId: 'Kit Assembly',
        createdAt: now,
        updatedAt: now,
        syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
      });
    }
    await refreshAllData();
    scheduleAutoSync();
    alert(`✅ Assembled ${kitsToBuild} Dawat Mic Set(s)!`);
  };

  const handleAddRawMaterial = async (e) => {
    e.preventDefault();
    if (!newRawMaterial.name.trim()) return alert('Enter raw material name!');
    const now = new Date().toISOString();
    await db.rawMaterials.add({
      id: generateId(),
      name: newRawMaterial.name.trim(),
      stock: Math.max(0, Number(newRawMaterial.stock) || 0),
      unitCost: Math.max(0, Number(newRawMaterial.unitCost) || 0),
      qtyPerKit: Math.max(1, Number(newRawMaterial.qtyPerKit) || 1),
      updatedAt: now
    });
    setNewRawMaterial({ name: '', stock: '', unitCost: '', qtyPerKit: '1' });
    await refreshAllData();
    scheduleAutoSync();
  };

  // ================= ADMIN LOGIN =================
  const handleGoogleAuthSuccess = async (data, { requireAdmin = false } = {}) => {
    const user = data?.user;
    if (!user?.email) {
      setLoginError('Google account email missing. Please try again.');
      return;
    }
    if (data.isAdmin) {
      setIsAdmin(true);
      isAdminRef.current = true;
      setLoginError('');
      setShowLoginModal(false);
      setShowCustomerModal(false);
      setAdminTab('dashboard');
      showToast?.('Welcome, Owner! Signed in via Google.', 'success');
      await runCloudSync();
      return;
    }
    if (requireAdmin) {
      setLoginError(`Signed in as ${user.email}, but Admin access is reserved for saqib29abubakar@gmail.com.`);
      return;
    }
    // Customer signed in via Google
    const cleanEmail = user.email.toLowerCase();
    const allCusts = await db.customers.toArray();
    let profile = allCusts.find((c) => String(c.email || '').toLowerCase() === cleanEmail);
    if (!profile) {
      let h = 0;
      for (let i = 0; i < cleanEmail.length; i++) h = (h * 31 + cleanEmail.charCodeAt(i)) >>> 0;
      const syntheticPhone = String((h % 9000000000) + 1000000000);
      const nowIso = new Date().toISOString();
      profile = {
        phone: syntheticPhone,
        name: user.name || cleanEmail.split('@')[0],
        email: cleanEmail,
        address: '',
        walletBalance: 0,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      await safeMergeByUniqueKey(db.customers, [profile], 'phone');
      const saved = await db.customers.where('phone').equals(profile.phone).first();
      if (saved) profile = saved;
    }
    localStorage.setItem('meg_customer_phone', profile.phone);
    setCurrentCustomer(profile);
    setPublicCustomerName(profile.name || '');
    setPublicCustomerPhone(profile.phone || '');
    setShowCustomerModal(false);
    // Also fetch any orders matching this customer's Google email or phone
    try {
      const ordRes = await fetch(
        `/api/public-sync?phone=${encodeURIComponent(profile.phone)}&email=${encodeURIComponent(cleanEmail)}`,
        { cache: 'no-store' }
      );
      const ordData = await ordRes.json().catch(() => null);
      if (ordData?.orders?.length) {
        await safeMergeByUniqueKey(db.orders, ordData.orders, 'orderNo');
      }
    } catch {}
    await refreshAllData();
    showToast?.(`Signed in as ${profile.name}`, 'success');
  };

  const [loginLoading, setLoginLoading] = useState(false);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    if (loginLoading) return;
    setLoginError('');
    setLoginLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPin })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setLoginError(result.message || 'Incorrect email or password.');
        return;
      }
      isAdminRef.current = true;
      setIsAdmin(true);
      setShowLoginModal(false);
      setLoginPin('');
      setAdminTab('dashboard');
      await runCloudSync();
    } catch {
      setLoginError('Unable to reach the authentication service.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAdminLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    isAdminRef.current = false;
    setIsAdmin(false);
    setShowSecretCost(false);
    setCart([]);
    setPosStep('ITEMS');
  };

  // ================= POS CART & UDHAAR CALCULATIONS =================
  const addToCart = (prod) => {
    setCart(prev => {
      const exists = prev.find(item => item.id === prod.id);
      if (exists) return prev.map(item => item.id === prod.id ? { ...item, qty: item.qty + 1 } : item);
      return [...prev, { ...prod, qty: 1, negotiatedPrice: prod.displayPrice }];
    });
  };

  const updateCartItem = (id, field, val) => {
    setCart(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        if (field === 'qty') return { ...item, qty: Math.max(1, Number(val) || 1) };
        if (field === 'negotiatedPrice') return { ...item, negotiatedPrice: Math.max(0, Number(val) || 0) };
        return item;
      })
    );
  };

  const removeFromCart = (id) => setCart(prev => prev.filter(i => i.id !== id));

  const fixedSubtotal = cart.reduce((sum, i) => sum + i.qty * i.displayPrice, 0);
  const negotiatedSubtotal = cart.reduce((sum, i) => sum + i.qty * i.negotiatedPrice, 0);
  const totalSecretCost = cart.reduce((sum, i) => sum + i.qty * (i.costPrice || 0), 0);
  const finalPayable = Math.max(0, negotiatedSubtotal - (Number(extraDiscount) || 0));
  const estimatedBillProfit = finalPayable - totalSecretCost;

  const { paymentBreakdown, paidAmount, udhaarAmount } = calculatePayment({
    finalPayable,
    paymentMode,
    paidAmountInput,
    cashPaidInput,
    upiPaidInput,
    otherPaidInput
  });

  // Smart Constraints for Admin Billing Step 2
  const hasValidPosPhone = custPhone.replace(/\D/g, '').length >= 10;
  const hasValidPosEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(custEmail.trim());

  const activePosQr = livePosQrs.find(q => Number(q.id) === Number(selectedQrId)) || livePosQrs[0] || {
    id: 1,
    label: 'Shopkeeper QR',
    upiId: '',
    imageBase64: ''
  };
  const isPosUdhaarOnly = paymentMode === 'UDHAAR' || (paidAmount === 0 && udhaarAmount > 0);
  const canSavePosBill = cart.length > 0 && (isPosUdhaarOnly || posPaymentConfirmed);

  const handleSavePosQr = async (slotId, updates = {}) => {
    const current = livePosQrs.find((q) => Number(q.id) === Number(slotId)) || {
      id: slotId,
      label: slotId === 2 ? 'Other QR' : 'Shopkeeper QR',
      upiId: '',
      imageBase64: ''
    };
    const nextSlot = {
      ...current,
      ...updates,
      id: Number(slotId) === 2 ? 2 : 1,
      label: String(updates.label !== undefined ? updates.label : current.label).trim() || (slotId === 2 ? 'Other QR' : 'Shopkeeper QR'),
      upiId: String(updates.upiId !== undefined ? updates.upiId : current.upiId).trim(),
      imageBase64: updates.imageBase64 !== undefined ? String(updates.imageBase64 || '') : String(current.imageBase64 || '')
    };
    setPosQrSavingId(nextSlot.id);
    try {
      const res = await fetch('/api/firebase-store-meta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'QR',
          item: {
            id: nextSlot.id,
            title: nextSlot.label,
            label: nextSlot.label,
            upiId: nextSlot.upiId,
            imageBase64: nextSlot.imageBase64
          }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || 'Could not save QR slot.');
      setLivePosQrs((prev) => prev.map((q) => Number(q.id) === nextSlot.id ? { ...nextSlot, updatedAt: new Date().toISOString() } : q));
      showToast?.(`${nextSlot.label} saved to Firebase!`, 'success');
    } catch (err) {
      showToast?.(err.message || 'Failed to save QR image', 'error');
    } finally {
      setPosQrSavingId(null);
    }
  };

  const handlePosQrFileUpload = async (slotId, file) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 720, 0.85);
      await handleSavePosQr(slotId, { imageBase64: compressed });
    } catch (err) {
      showToast?.(err.message || 'Could not read QR image', 'error');
    }
  };

  // ================= SAVE INVOICE + KHATA LEDGER =================
  const saveInvoiceToDb = async (paymentMeta = {}) => {
    if (cart.length === 0) {
      alert('Add at least 1 product to the bill first!');
      return null;
    }
    if (!isPosUdhaarOnly && !posPaymentConfirmed && !paymentMeta.forceConfirmed) {
      alert('Please confirm that the customer has completed payment (or switch to Udhaar) before saving the bill.');
      return null;
    }
    const now = new Date();
    const dateKey = getIstDateKey(now);
    const invoiceNo = `MEG-${dateKey.replace(/-/g, '')}-${now.getTime().toString().slice(-6)}-${Math.floor(Math.random() * 100).toString().padStart(2, '0')}`;
    const createdAt = now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
    const dateOnly = now.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' });
    const updatedAt = now.toISOString();

    const resolvedQrLabel = paymentMeta.qrUsed
      || (paymentMode === 'CASH' ? 'Cash at Counter'
        : isPosUdhaarOnly ? 'Udhaar (Pay Later)'
        : paymentMode === 'SPLIT' ? `Cash + ${activePosQr.label}`
        : activePosQr.label);
    const resolvedUpiRef = paymentMeta.upiRef
      || posPaymentRef.trim()
      || ((paymentMode === 'UPI' || paymentMode === 'SPLIT') ? (activePosQr.upiId || '') : '');

    const invoiceData = {
      invoiceNo,
      customerName: custName.trim() || 'Walk-in Customer',
      customerPhone: custPhone.trim(),
      customerEmail: custEmail.trim(),
      items: cart,
      fixedSubtotal,
      negotiatedSubtotal,
      extraDiscount: Number(extraDiscount) || 0,
      finalPayable,
      paidAmount,
      udhaarAmount,
      secretProfit: estimatedBillProfit,
      paymentMode: udhaarAmount > 0 && paidAmount === 0 ? 'UDHAAR' : paymentMode,
      paymentBreakdown,
      qrUsed: resolvedQrLabel,
      upiIdUsed: resolvedUpiRef,
      createdAt,
      createdAtIso: updatedAt,
      dateOnly,
      dateKey,
      updatedAt,
      syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
    };

    try {
      await db.transaction(
        'rw',
        db.invoices,
        db.products,
        db.khata,
        db.khataTransactions,
        db.stockMovements,
        db.auditLogs,
        async () => {
          await db.invoices.add(invoiceData);

          for (const item of cart) {
            const currentProd = await db.products.get(item.id);
            if (!currentProd) throw new Error(`Product "${item.name}" is no longer available.`);
            const availableStock = Number(currentProd.stock) || 0;
            if (item.qty > availableStock) {
              throw new Error(`Only ${availableStock} unit(s) of "${item.name}" remain in stock.`);
            }
            const newStock = availableStock - item.qty;
            await db.products.update(item.id, { stock: newStock, updatedAt });
            await db.stockMovements.add({
              id: generateId(),
              productId: item.id,
              productName: item.name,
              type: 'SALE',
              quantity: -item.qty,
              previousStock: availableStock,
              newStock,
              referenceId: invoiceNo,
              createdAt: updatedAt,
              updatedAt,
              syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
            });
          }

          if (udhaarAmount > 0) {
            const cleanPhone = custPhone.replace(/\D/g, '').slice(-10) || `WALKIN-${Date.now().toString().slice(-4)}`;
            const existingKhata = await db.khata.where('customerPhone').equals(cleanPhone).first();
            if (existingKhata) {
              await db.khata.update(existingKhata.id, {
                customerName: custName.trim() || existingKhata.customerName,
                totalUdhaar: (existingKhata.totalUdhaar || 0) + udhaarAmount,
                isDeleted: false,
                updatedAt
              });
            } else {
              await db.khata.add({
                customerName: custName.trim() || 'Customer',
                customerPhone: cleanPhone,
                customerEmail: custEmail.trim(),
                totalUdhaar: udhaarAmount,
                isDeleted: false,
                updatedAt
              });
            }
            await db.khataTransactions.add({
              id: generateId(),
              customerPhone: cleanPhone,
              customerName: custName.trim() || 'Customer',
              type: 'CREDIT',
              amount: udhaarAmount,
              invoiceNo,
              createdAt: updatedAt,
              updatedAt,
              syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
            });
          }

          await db.auditLogs.add({
            id: generateId(),
            action: 'CREATE',
            entityType: 'invoice',
            entityId: invoiceNo,
            createdAt: updatedAt,
            updatedAt,
            syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
          });
        }
      );

      await refreshAllData();
      scheduleAutoSync();
      return invoiceData;
    } catch (err) {
      alert(`⚠️ Cannot complete bill: ${err.message}`);
      return null;
    }
  };

  const resetCartAfterSale = () => {
    setCart([]);
    setPosStep('ITEMS');
    setCustName('');
    setCustPhone('');
    setCustEmail('');
    setExtraDiscount(0);
    setPaidAmountInput('');
    setCashPaidInput('');
    setUpiPaidInput('');
    setOtherPaidInput('');
    setRzpPosQr(null);
    setRzpPosQrError('');
    setPosPaymentRef('');
    setPosPaymentConfirmed(false);
  };

  const handleGeneratePosRazorpayQr = async () => {
    const qrAmt = paymentMode === 'SPLIT' ? (Number(upiPaidInput) || 0) : (paidAmount > 0 ? paidAmount : finalPayable);
    if (qrAmt < 1) return setRzpPosQrError('Enter at least ₹1 to generate a Razorpay Live QR.');
    setRzpPosQrLoading(true);
    setRzpPosQrError('');
    setRzpPosQrStatus('');
    try {
      const res = await fetch('/api/razorpay/qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Math.round(qrAmt * 100),
          customerName: custName.trim(),
          customerPhone: custPhone.replace(/\D/g, '').slice(-10),
          description: 'Mujahid Electronic Goods - POS Bill',
          receipt: `POS-${Date.now().toString().slice(-6)}`
        })
      });
      const data = await res.json();
      if (!res.ok || !data.qr_id || !data.short_url) {
        throw new Error(data.error || 'Could not generate Razorpay Live QR.');
      }
      setRzpPosQr({ qr_id: data.qr_id, short_url: data.short_url, amount: qrAmt });
      setRzpPosQrStatus('Waiting for customer payment...');
    } catch (err) {
      setRzpPosQrError(err.message);
    } finally {
      setRzpPosQrLoading(false);
    }
  };

  const handleCancelPosRazorpayQr = async () => {
    const oldId = rzpPosQr?.qr_id;
    setRzpPosQr(null);
    setRzpPosQrStatus('');
    if (oldId) {
      fetch(`/api/razorpay/qr?id=${encodeURIComponent(oldId)}`, { method: 'DELETE' }).catch(() => {});
    }
  };

  useEffect(() => {
    if (!rzpPosQr?.qr_id) return;
    let active = true;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/razorpay/qr?id=${encodeURIComponent(rzpPosQr.qr_id)}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (data.paid) {
          clearInterval(timer);
          const payId = data.payment_id || rzpPosQr.qr_id;
          setRzpPosQrStatus(`✓ Payment Received (${payId}) — Generating PDF bill...`);
          setRzpPosQr(null);
          const inv = await saveInvoiceToDb({
            forceConfirmed: true,
            qrUsed: paymentMode === 'SPLIT' ? 'Cash + Razorpay Live QR' : 'Razorpay Live QR',
            upiRef: payId
          });
          if (inv) {
            generateInvoicePDF(inv);
            resetCartAfterSale();
          }
        } else if (data.status === 'cancelled') {
          clearInterval(timer);
          setRzpPosQr(null);
          setRzpPosQrStatus('QR cancelled.');
        }
      } catch {
        // Retry on next poll tick
      }
    }, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rzpPosQr?.qr_id]);

  const buildBillText = (inv) => {
    let text = `*${SHOP_CONFIG.name} (${SHOP_CONFIG.brand})*\n`;
    text += `${SHOP_CONFIG.address}\n`;
    text += `Phone: ${SHOP_CONFIG.phones.join(', ')}\n`;
    text += `--------------------------------\n`;
    text += `Bill No: *${inv.invoiceNo}* | Date: ${inv.createdAt}\n`;
    text += `Customer: ${inv.customerName}${inv.customerPhone ? ` (${inv.customerPhone})` : ''}\n`;
    text += `--------------------------------\n`;
    inv.items.forEach((item, idx) => {
      const cleanW = getCleanWarranty(item.warranty);
      text += `${idx + 1}. *${item.name}*${cleanW ? ` (${cleanW})` : ''}\n   ${item.qty} x ₹${item.negotiatedPrice} = *₹${item.qty * item.negotiatedPrice}*\n`;
    });
    text += `--------------------------------\n`;
    text += `*FINAL BILL: ₹${inv.finalPayable}*\n`;
    text += `Paid Now: *₹${inv.paidAmount}* (${inv.paymentMode}${inv.qrUsed ? ` · ${inv.qrUsed}` : ''})\n`;
    if (inv.udhaarAmount > 0) text += `*BALANCE UDHAAR (DUE): ₹${inv.udhaarAmount}*\n`;
    if (inv.upiIdUsed) text += `UPI / Ref: *${inv.upiIdUsed}*\n`;
    text += `Thank you for shopping at Mujahid Electronic Goods!`;
    return text;
  };

  const handleSaveAndWhatsApp = async () => {
    if (!hasValidPosPhone) return;
    const inv = await saveInvoiceToDb();
    if (!inv) return;
    const msg = buildBillText(inv);
    const cleanPhone = custPhone.replace(/\D/g, '').slice(-10);
    window.open(`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    resetCartAfterSale();
  };

  const handleSaveAndEmail = async () => {
    if (!hasValidPosEmail) return;
    const inv = await saveInvoiceToDb();
    if (!inv) return;
    setSendingEmail(true);
    try {
      const res = await fetch('/api/send-bill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoice: inv })
      });
      const data = await res.json();
      if (data.success) {
        alert(`✅ Bill ${inv.invoiceNo} emailed directly to ${inv.customerEmail}!`);
      } else {
        const msg = buildBillText(inv).replace(/\*/g, '');
        const subject = `Cash Memo ${inv.invoiceNo} - ${SHOP_CONFIG.name}`;
        window.open(
          `mailto:${inv.customerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`,
          '_self'
        );
      }
    } catch {
      const msg = buildBillText(inv).replace(/\*/g, '');
      window.open(`mailto:${inv.customerEmail}?subject=Bill ${inv.invoiceNo}&body=${encodeURIComponent(msg)}`, '_self');
    } finally {
      setSendingEmail(false);
      resetCartAfterSale();
    }
  };

  const handleSaveAndPDF = async () => {
    const inv = await saveInvoiceToDb();
    if (!inv) return;
    generateInvoicePDF(inv);
    resetCartAfterSale();
  };

  const handleSaveAndPrint = async () => {
    const inv = await saveInvoiceToDb();
    if (!inv) return;
    window.print();
    resetCartAfterSale();
  };

  const handleSaveOnly = async () => {
    const inv = await saveInvoiceToDb();
    if (!inv) return;
    alert(`✅ Bill ${inv.invoiceNo} saved successfully!`);
    resetCartAfterSale();
  };

  // ================= KHATA & EXPENSES =================
  const handleSettleKhata = async (khataItem) => {
    const amountStr = prompt(`Enter amount received from ${khataItem.customerName} (Due: ₹${khataItem.totalUdhaar}):`, khataItem.totalUdhaar);
    if (!amountStr) return;
    const received = Number(amountStr) || 0;
    if (received <= 0) return alert('Enter an amount greater than zero.');
    const newBalance = Math.max(0, khataItem.totalUdhaar - received);
    const nowIso = new Date().toISOString();
    await db.transaction('rw', db.khata, db.khataTransactions, async () => {
      await db.khata.update(khataItem.id, {
        totalUdhaar: newBalance,
        isDeleted: newBalance === 0,
        updatedAt: nowIso
      });
      await db.khataTransactions.add({
        id: generateId(),
        customerPhone: khataItem.customerPhone,
        customerName: khataItem.customerName,
        type: 'PAYMENT',
        amount: Math.min(received, khataItem.totalUdhaar),
        paymentMode: 'CASH_OR_UPI',
        createdAt: nowIso,
        updatedAt: nowIso,
        syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
      });
    });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!newExpense.title.trim() || !newExpense.amount) return alert('Enter Expense Reason & Amount!');
    const now = new Date();
    const nowIso = now.toISOString();
    await db.expenses.add({
      id: generateId(),
      title: newExpense.title.trim(),
      amount: Number(newExpense.amount) || 0,
      category: newExpense.category,
      dateOnly: now.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }),
      dateKey: getIstDateKey(now),
      createdAt: now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      createdAtIso: nowIso,
      updatedAt: nowIso,
      syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
    });
    setNewExpense({ title: '', amount: '', category: 'Shop Kharcha' });
    await refreshAllData();
    scheduleAutoSync();
  };

  // ================= DAILY GALLA & PROFIT CALCULATIONS =================
  const [todayYear, todayMonth, todayDay] = todayStr.split('-');
  const todayDisplayStr = todayYear ? `${todayDay}/${todayMonth}/${todayYear}` : '';
  const todayInvoices = invoices.filter(inv => todayStr && (inv.dateKey === todayStr || inv.dateOnly === todayDisplayStr));
  const todayOnlineOrders = orders.filter(ord => {
    if (!todayStr || String(ord.status || '').toUpperCase() === 'CANCELLED') return false;
    const iso = String(ord.updatedAt || ord.createdAt || '');
    if (iso.length >= 10 && iso[4] === '-' && iso[7] === '-') {
      return getIstDateKey(iso) === todayStr;
    }
    return false;
  });
  const todayExpensesList = expenses.filter(exp => todayStr && (exp.dateKey === todayStr || exp.dateOnly === todayDisplayStr));
  const todayOnlineSales = todayOnlineOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const todayTotalSales = todayInvoices.reduce((s, i) => s + (i.finalPayable || 0), 0) + todayOnlineSales;
  const todayCashCollected = todayInvoices.reduce((s, i) => s + (i.paymentBreakdown?.cash ?? (i.paymentMode === 'CASH' ? i.paidAmount || 0 : 0)), 0);
  const todayUpiCollected = todayInvoices.reduce((s, i) => s + (i.paymentBreakdown?.upi ?? (i.paymentMode === 'UPI' ? i.paidAmount || 0 : 0)), 0) + todayOnlineSales;
  const todayTotalExpenses = todayExpensesList.reduce((s, e) => s + (e.amount || 0), 0);
  const netCashInGalla = todayCashCollected - todayTotalExpenses;
  const prodCostById = useMemo(() => {
    const m = new Map();
    for (const p of products) m.set(Number(p.id), Number(p.costPrice) || 0);
    return m;
  }, [products]);
  const todayOnlineProfit = todayOnlineOrders.reduce((sum, ord) => {
    const itemProfit = (ord.items || []).reduce((acc, item) => {
      const cp = prodCostById.get(Number(item.id)) || 0;
      const sp = Number(item.displayPrice) || 0;
      const qty = Number(item.qty) || 1;
      return acc + (sp - cp) * qty;
    }, 0);
    return sum + (itemProfit - (Number(ord.discount) || 0));
  }, 0);
  const todayNetProfit = todayInvoices.reduce((s, i) => s + (Number(i.secretProfit) || 0), 0) + todayOnlineProfit - todayTotalExpenses;
  const totalMarketUdhaarPending = khataList.reduce((s, k) => s + (k.totalUdhaar || 0), 0);
  const lowStockProducts = products.filter(product => Number(product.stock) <= 3);
  const pendingRepairs = repairs.filter(repair => !['Delivered', 'Collected', 'Completed'].includes(repair.status));
  const pendingWalletActions =
    reviewRequests.filter(r => r.status === 'PENDING').length +
    redeemRequests.filter(r => r.status === 'PENDING').length +
    walletTopups.filter(w => w.status === 'PENDING').length;

  // ================= BACKUP, RESTORE & FACTORY RESET =================
  const handleDownloadBackup = async () => {
    const backupObj = {
      timestamp: new Date().toISOString(),
      shop: SHOP_CONFIG.name,
      products: await db.products.toArray(),
      invoices: await db.invoices.toArray(),
      khata: await db.khata.toArray(),
      repairs: await db.repairs.toArray(),
      expenses: await db.expenses.toArray(),
      rawMaterials: await db.rawMaterials.toArray(),
      qrs: await db.qrs.toArray(),
      orders: await db.orders.toArray(),
      customers: await db.customers.toArray(),
      coupons: await db.coupons.toArray(),
      reviewRequests: await db.reviewRequests.toArray(),
      redeemRequests: await db.redeemRequests.toArray(),
      walletTopups: await db.walletTopups.toArray(),
      stockMovements: await db.stockMovements.toArray()
    };
    const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Mujahid_Electronics_Backup_${todayStr || 'Full'}.json`;
    a.click();
  };

  const handleRestoreBackup = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new Error('Invalid backup structure');
      }
      const restorePairs = [
        ['products', db.products],
        ['invoices', db.invoices],
        ['khata', db.khata],
        ['repairs', db.repairs],
        ['expenses', db.expenses],
        ['rawMaterials', db.rawMaterials],
        ['qrs', db.qrs],
        ['orders', db.orders],
        ['customers', db.customers],
        ['coupons', db.coupons],
        ['reviewRequests', db.reviewRequests],
        ['redeemRequests', db.redeemRequests],
        ['walletTopups', db.walletTopups],
        ['stockMovements', db.stockMovements],
        ['khataTransactions', db.khataTransactions],
        ['auditLogs', db.auditLogs],
        ['repairPayments', db.repairPayments]
      ];
      const hasAnyTable = restorePairs.some(([key]) => Array.isArray(data[key]));
      if (!hasAnyTable) throw new Error('Backup contains no recognized shop tables');

      await db.transaction('rw', restorePairs.map(([, t]) => t), async () => {
        for (const [key, table] of restorePairs) {
          if (Array.isArray(data[key])) {
            await table.clear();
            if (data[key].length > 0) await table.bulkPut(data[key]);
          }
        }
      });
      await refreshAllData();
      await replaceCloudWithLocalData();
      alert('✅ Full Shop Database Restored & Synced Successfully!');
    } catch (err) {
      alert(`Invalid backup file: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleClearTestBillsOnly = async () => {
    if (!confirm('Clear all test Bills, Udhaar Khata, Repairs, and Expenses across local & cloud while keeping your Products and UPI QRs?')) return;
    await clearTestTransactionsOnly();
    await refreshAllData();
    await replaceCloudWithLocalData();
    alert('✅ Test transactions cleared across local and cloud!');
  };

  const handleWipeEverythingForHandover = async () => {
    if (wipeConfirmationText.trim() !== 'DELETE') return;
    setWipeConfirmationOpen(false);
    setWipeConfirmationText('');
    setRepairingSchema(true);
    try {
      const res = await fetch('/api/admin/init-schema', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'reset_all', seedDefaults: false })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        showToast(data.message || 'Cloud reset failed. This device was not cleared.', 'error');
        return;
      }

      await wipeEntireDatabaseClean();
      localStorage.setItem('meg_cloud_epoch', String(data.syncEpoch || 0));
      localStorage.removeItem('meg_customer_phone');
      localStorage.removeItem('meg_public_cart');
      localStorage.removeItem('meg_wishlist');
      setCart([]);
      clearClientDataAfterCloudReset();
      await refreshAllData();
      await fetchDbSchemaStatus();
      showToast('All 17 cloud tables are empty. Other devices will clear on their next sync.', 'success');
    } catch (err) {
      showToast(`Database reset failed: ${err.message}`, 'error');
    } finally {
      setRepairingSchema(false);
    }
  };

  const handleRepairCloudSchema = async () => {
    setRepairingSchema(true);
    try {
      const res = await fetch('/api/admin/init-schema', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'ensure', seedDefaults: true })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not repair cloud tables.', 'error');
        return;
      }
      setDbSchemaStatus(data.schema || null);
      await runCloudSync({ notify: false });
      showToast('All 17 Supabase tables verified & synced!', 'success');
    } catch (err) {
      showToast(`Cloud repair failed: ${err.message}`, 'error');
    } finally {
      setRepairingSchema(false);
    }
  };

  const handleResetAndSeedAll = async () => {
    if (!confirm('Reset ALL 17 cloud tables + local storage and re-seed fresh default shop products, QRs, raw materials, and coupons?')) return;
    setRepairingSchema(true);
    try {
      const res = await fetch('/api/admin/init-schema', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'reset_all', seedDefaults: true })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not reset & seed cloud database.', 'error');
        return;
      }
      await wipeEntireDatabaseClean();
      localStorage.setItem('meg_cloud_epoch', String(data.syncEpoch || 0));
      localStorage.removeItem('meg_customer_phone');
      localStorage.removeItem('meg_public_cart');
      localStorage.removeItem('meg_wishlist');
      setCart([]);
      clearClientDataAfterCloudReset();
      localStorage.removeItem('meg_clean_slate');
      setDbSchemaStatus(data.schema || null);
      await runCloudSync({ notify: false });
      showToast('Fresh database recreated & seeded across Supabase + this device!', 'success');
    } catch (err) {
      showToast(`Reset failed: ${err.message}`, 'error');
    } finally {
      setRepairingSchema(false);
    }
  };

  const handleReloadDemoData = async () => {
    if (!confirm('Reload the default shop products and QRs?')) return;
    await reloadDefaultShopData();
    await refreshAllData();
    await replaceCloudWithLocalData();
    showToast('Default shop products restored & synced!', 'success');
  };

  // ================= ADD PRODUCT (WITH ARRIVAL DATE + STOCK LEDGER LOG) =================
  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newProd.name || !newProd.displayPrice) return alert('Enter Item Name & Fixed Price!');
    const nowIso = new Date().toISOString();
    const arrivalStamp = newProd.isLegacyStock
      ? 'Existing / Old Stock (Date Unknown)'
      : newProd.arrivalDate
      ? new Date(newProd.arrivalDate).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
      : new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    const safeId = Math.floor(Math.random() * 800000000) + 100000;
    const productPayload = {
      id: safeId,
      name: newProd.name,
      hi: newProd.hi || newProd.name,
      ur: newProd.ur || newProd.name,
      brand: String(newProd.brand || '').trim() || 'Mujahid',
      subCategory: String(newProd.subCategory || newProd.brand || '').trim(),
      category: newProd.category || 'Electronics',
      keywords: newProd.keywords,
      displayPrice: Math.round(Number(newProd.displayPrice)),
      mrp: Math.round(Number(newProd.mrp) || Math.ceil((Number(newProd.displayPrice) * 1.25) / 10) * 10),
      minPrice: Math.round(Number(newProd.minPrice) || Number(newProd.displayPrice)),
      costPrice: Math.round(Number(newProd.costPrice) || 0),
      stock: Math.round(Number(newProd.stock) || 0),
      warranty: String(newProd.warranty || '').trim(),
      description: newProd.description || '',
      is99Store: Boolean(newProd.is99Store),
      videoUrl: String(newProd.videoUrl || '').trim(),
      colorVariants: String(newProd.colorVariants || '')
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      isLegacyStock: newProd.isLegacyStock,
      arrivalDate: arrivalStamp,
      itemType: 'FINISHED_GOOD',
      image: newProd.image || '/product-placeholder.svg',
      images: newProd.images?.length ? newProd.images : [],
      isDeleted: false,
      updatedAt: nowIso,
      syncStatus: 'SYNCED'
    };
    const newId = safeId;
    await db.products.put(productPayload);
    // Immediately write to Firebase Firestore with the EXACT SAME 32-bit ID (no duplicates ever!)
    await fetch('/api/firebase-product', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product: { ...productPayload, imageBase64: productPayload.image, extraImagesBase64: productPayload.images.slice(1) } })
    }).catch(() => {});

    await db.stockMovements.add({
      id: generateId(),
      productId: newId,
      productName: newProd.name,
      type: 'RESTOCK',
      quantity: Number(newProd.stock) || 0,
      previousStock: 0,
      newStock: Number(newProd.stock) || 0,
      referenceId: 'New Product Added',
      createdAt: nowIso,
      updatedAt: nowIso,
      syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
    });

    setNewProd({
      name: '', hi: '', ur: '', brand: '', subCategory: '', category: 'Portable PA & Mics', keywords: '',
      displayPrice: '', mrp: '', minPrice: '', costPrice: '', stock: '',
      warranty: '', description: '', colorVariants: '',
      is99Store: false, videoUrl: '', isLegacyStock: false, arrivalDate: '', image: '', images: []
    });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleAddQr = async (e) => {
    e.preventDefault();
    if (!newQr.name || (!newQr.upiId && !newQr.customQrImage)) return alert('Enter Name and UPI ID!');
    await db.qrs.add({
      id: generateId(),
      ...newQr,
      isDeleted: false,
      updatedAt: new Date().toISOString()
    });
    setNewQr({ name: '', upiId: '', customQrImage: '' });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleAddRepair = async (e) => {
    e.preventDefault();
    if (!newRepair.customerName || !newRepair.itemName) return alert('Enter Customer & Repair Item!');
    const cleanPhone = newRepair.customerPhone.replace(/\D/g, '').slice(-10);
    const istShort = getIstDateKey().slice(2).replace(/-/g, '');
    const tokenNo = `REP-${istShort}-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date().toISOString();
    const advancePaid = Number(newRepair.advancePaid) || 0;
    await db.transaction('rw', db.repairs, db.repairPayments, async () => {
      await db.repairs.add({
        ...newRepair,
        customerPhone: cleanPhone || newRepair.customerPhone.trim(),
        tokenNo,
        estimatedCost: Number(newRepair.estimatedCost) || 0,
        advancePaid,
        status: 'Received',
        createdAt: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        isDeleted: false,
        updatedAt: now,
        syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
      });
      if (advancePaid > 0) {
        await db.repairPayments.add({
          id: generateId(),
          tokenNo,
          type: 'ADVANCE',
          amount: advancePaid,
          createdAt: now,
          updatedAt: now,
          syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
        });
      }
    });
    setNewRepair({ ...newRepair, itemName: '', estimatedCost: '', advancePaid: '' });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleLoadOrderIntoPos = async (order) => {
    const loadedCart = (order.items || []).map((item) => {
      const fullProd = products.find((p) => p.id === item.id) || {};
      return {
        ...fullProd,
        id: item.id,
        name: item.name,
        qty: Number(item.qty) || 1,
        displayPrice: Number(item.displayPrice) || Number(fullProd.displayPrice) || 0,
        negotiatedPrice: Number(item.displayPrice) || Number(fullProd.displayPrice) || 0,
        costPrice: Number(fullProd.costPrice) || 0,
        warranty: fullProd.warranty || 'Standard'
      };
    });
    setCart(loadedCart);
    setCustName(order.customerName || 'Customer');
    setCustPhone(order.customerPhone || '');
    setPosStep('ITEMS');
    setAdminTab('pos');
    if (order.id) {
      await db.orders.update(order.id, { status: 'CONFIRMED', updatedAt: new Date().toISOString() });
      await refreshAllData();
      scheduleAutoSync();
    }
  };

  const getProductName = (p) => (lang === 'hi' && p.hi ? p.hi : lang === 'ur' && p.ur ? p.ur : p.name);
  const orderSteps = ['NEW', 'CONFIRMED', 'READY', 'DELIVERED'];

  return (
    <div className={`min-h-screen flex flex-col justify-between transition-colors duration-200 ${lang === 'ur' ? 'rtl' : ''}`}>

      {/* ==================== TOP MULTI-DEVICE NAVBAR ==================== */}
      <header className="app-header sticky top-0 z-40 backdrop-blur-md bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="app-header-inner max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div
            onClick={() => {
              if (isAdmin) setAdminTab('dashboard');
              else setPublicSection('store');
            }}
            className="brand-lockup flex items-center gap-3 cursor-pointer min-w-0 max-w-full"
          >
            <Image
              src="/shop-logo.jpg"
              alt={`${SHOP_CONFIG.name} logo`}
              width={44}
              height={44}
              unoptimized
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-blue-500/40 bg-white p-0.5 shadow-md shrink-0 object-contain"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-black text-sm sm:text-xl tracking-tight text-slate-900 dark:text-white truncate">
                  {SHOP_CONFIG.name}
                </h1>
                <span className="hidden md:inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                  {SHOP_CONFIG.tagline}
                </span>
              </div>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Kanhaiya+Market+Hazrat+Nizamuddin+Delhi+110013"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 hover:text-blue-500 transition min-w-0"
              >
                <MapPin className="w-3 h-3 text-blue-500 shrink-0" />
                <span className="truncate">{SHOP_CONFIG.address}</span>
              </a>
            </div>
          </div>

          {!isAdmin && (
            <nav className="desktop-site-nav hidden lg:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setPublicSection('store')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  publicSection === 'store' ? 'bg-blue-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Store className="w-3.5 h-3.5" /> Catalog
              </button>
              <button
                onClick={() => setPublicSection('categories')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  publicSection === 'categories' ? 'bg-blue-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> Categories
              </button>
              <button
                onClick={() => setPublicSection('track')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  publicSection === 'track' ? 'bg-blue-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" /> Track Order / Repair
              </button>
              <button
                onClick={() => setPublicSection('about')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  publicSection === 'about' ? 'bg-blue-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Info className="w-3.5 h-3.5" /> About Shop
              </button>
              <a
                href="/pay"
                className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow"
              >
                <CreditCard className="w-3.5 h-3.5" /> Pay Online
              </a>
            </nav>
          )}

          <div className="header-controls flex items-center gap-2 flex-wrap">
            {!isAdmin && (
              <button
                onClick={() => setShowCustomerModal(true)}
                className="text-xs font-bold px-2.5 py-1.5 rounded-xl bg-cyan-500/10 text-cyan-500 border border-cyan-500/30 flex items-center gap-1.5 cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
                {currentCustomer ? `${currentCustomer.name.split(' ')[0]} (₹${currentCustomer.walletBalance || 0})` : 'Profile / Login'}
              </button>
            )}

            <button
              onClick={handleInstallApp}
              className="text-xs font-bold px-2.5 py-1.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center gap-1 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Install</span>
            </button>

            {!isAdmin && publicCart.length > 0 && (
              <button
                onClick={() => setShowPublicCartModal(true)}
                className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 flex items-center gap-1.5 shadow cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" /> Cart ({publicCart.reduce((s, i) => s + i.qty, 0)})
              </button>
            )}

            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 outline-none cursor-pointer"
            >
              <option value="en">🇬🇧 EN</option>
              <option value="hi">🇮🇳 हिन्दी</option>
              <option value="ur">🇮🇳 اردو</option>
            </select>

            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>

            {isAdmin ? (
              <button
                onClick={handleAdminLogout}
                className="text-xs font-bold px-3 py-2 rounded-xl bg-amber-500 text-slate-950 flex items-center gap-1.5 shadow cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" /> Public Store
              </button>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="text-xs font-bold px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" /> Admin
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ==================== MAIN BODY ==================== */}
      <main className={`max-w-7xl w-full mx-auto px-4 py-5 flex-1 space-y-6 ${!isAdmin ? 'pb-24 lg:pb-8' : 'pb-8'}`}>

        {/* ==================== VIEW 1: PUBLIC CUSTOMER WEBSITE ==================== */}
        {!isAdmin && (
          <>
            {publicSection === 'store' && (
              <div className="space-y-5 animate-fade-in">
                {/* TOP SEARCH + PRICE FILTER + SORT BAR */}
                <div className="bg-white dark:bg-slate-800/90 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search products ('ahu', 'thr', 'tar', 'shv', 'daw')..."
                        className="w-full pl-10 pr-14 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-blue-500 outline-none text-sm"
                      />
                      {searchQuery && (
                        <button onClick={() => setSearchQuery('')} className="absolute right-3 top-2.5 text-xs text-slate-400">Clear</button>
                      )}
                    </div>
                    <button
                      onClick={handleVoiceSearch}
                      className={`px-3.5 py-2.5 rounded-xl font-bold text-white text-xs flex items-center gap-1.5 cursor-pointer ${
                        isListening ? 'bg-red-600 animate-pulse' : 'bg-blue-600 hover:bg-blue-700'
                      }`}
                    >
                      <Mic className="w-4 h-4" /> {isListening ? 'Listening...' : 'Speak'}
                    </button>
                    <select
                      value={priceFilter}
                      onChange={(e) => setPriceFilter(e.target.value)}
                      className="text-xs font-bold px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 outline-none cursor-pointer"
                    >
                      <option value="ALL">All Prices</option>
                      <option value="UNDER_500">Under ₹500</option>
                      <option value="500_1500">₹500 – ₹1,500</option>
                      <option value="ABOVE_1500">Above ₹1,500</option>
                    </select>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="text-xs font-bold px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 outline-none cursor-pointer"
                    >
                      <option value="FEATURED">Sort: Featured</option>
                      <option value="PRICE_ASC">Price: Low to High</option>
                      <option value="PRICE_DESC">Price: High to Low</option>
                      <option value="DISCOUNT">Biggest % Off</option>
                    </select>
                  </div>

                  {/* Category Pills with Real Product/Category Photos */}
                  <div className="catalog-categories flex items-center gap-2 overflow-x-auto pb-0.5">
                    <button
                      onClick={() => setPublicSection('categories')}
                      className="pl-1.5 pr-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer bg-cyan-500/15 text-cyan-400 border border-cyan-500/35 hover:bg-cyan-500 hover:text-slate-950 flex items-center gap-1.5"
                    >
                      <img src="/shop-logo.jpg" alt="All" className="w-6 h-6 rounded-full bg-white object-contain p-0.5" />
                      All Categories
                    </button>
                    {categories.map((cat) => {
                      const catMeta = liveCategories.find((c) => String(c.name || '').toLowerCase() === String(cat).toLowerCase());
                      const catImg = cat === 'ALL'
                        ? '/shop-logo.jpg'
                        : (catMeta?.imageBase64 || products.find((p) => String(p.category || '').toLowerCase() === String(cat).toLowerCase() && p.image)?.image || '/shop-logo.jpg');
                      return (
                        <button
                          key={cat}
                          onClick={() => { setSelectedCategory(cat); setSelectedSubCategory(''); }}
                          className={`pl-1.5 pr-3.5 py-1 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                            selectedCategory === cat && !selectedSubCategory
                              ? 'bg-blue-600 text-white shadow'
                              : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <SafeImage src={catImg} alt={cat} className="w-6 h-6 rounded-full bg-white object-contain p-0.5 shrink-0" />
                          {cat}
                        </button>
                      );
                    })}
                    {selectedSubCategory && (
                      <button
                        onClick={() => setSelectedSubCategory('')}
                        className="px-3 py-1.5 rounded-full text-xs font-black whitespace-nowrap bg-amber-400 text-slate-950 cursor-pointer flex items-center gap-1"
                      >
                        {selectedSubCategory} ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* Dynamic Carousel, Combos & ₹99 Store (hidden while searching) */}
                {!searchQuery.trim() && (
                  <div className="space-y-5">
                    <HomeBannerCarousel
                      banners={liveBanners}
                      onExplore={(target) => {
                        if (target === '__COMBOS__') {
                          document.getElementById('combos-section')?.scrollIntoView({ behavior: 'smooth' });
                        } else if (target === '__99STORE__') {
                          document.getElementById('store99-section')?.scrollIntoView({ behavior: 'smooth' });
                        } else if (target) {
                          setSearchQuery(target);
                          setSelectedCategory('ALL');
                          setSelectedSubCategory('');
                        }
                      }}
                    />
                    <ComboOffersSection combos={liveCombos} onAddCombo={addComboToCart} />
                    <Store99Section
                      products={products}
                      regularSubtotal={regularCartSubtotal}
                      onAdd99Item={add99ItemToCart}
                      onOpenProduct={(p) => setSelectedProduct(p)}
                    />
                  </div>
                )}

                {/* Google Maps ₹50 Wallet Promo Banner */}
                <div className="rounded-2xl bg-gradient-to-r from-blue-800 via-sky-800 to-slate-900 p-4 sm:p-5 text-white shadow-lg flex flex-wrap items-center justify-between gap-3 border border-blue-500/20">
                  <div className="flex items-center gap-3">
                    <Star className="w-7 h-7 text-amber-400 fill-amber-400 shrink-0" />
                    <div>
                      <p className="font-black text-sm sm:text-base">Get ₹50 Cashback in Your Shop Wallet!</p>
                      <p className="text-xs text-blue-100">Review Mujahid Electronic Goods on Google Maps, verify in your profile & use ₹50 in Cart or Redeem via UPI.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowCustomerModal(true)}
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-4 py-2 rounded-xl text-xs cursor-pointer"
                  >
                    🎁 Open Wallet
                  </button>
                </div>

                {/* Product Grid (NO STOCK SHOWN + WISHLIST HEART + CART + / - STEPPER) */}
                <div className="catalog-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {!isCatalogReady ? (
                    Array.from({ length: 4 }, (_, index) => (
                      <div key={index} className="catalog-card catalog-skeleton" />
                    ))
                  ) : filteredProducts.length === 0 ? (
                    <div className="catalog-empty col-span-full">
                      <Package className="h-7 w-7 text-blue-500 mb-2" />
                      {products.length === 0 ? (
                        <>
                          <h3>Catalog is currently empty</h3>
                          <p className="text-xs text-slate-400 max-w-md text-center mt-1">
                            Products added by the shop owner in the Mujahid Electronic Goods app or Website Admin sync live here via Firebase.
                          </p>
                          <div className="flex gap-2 mt-3 flex-wrap justify-center">
                            <button
                              onClick={() => window.location.reload()}
                              className="catalog-empty-action"
                            >
                              Refresh Catalog
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <h3>No matching products found</h3>
                          <button
                            onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); setPriceFilter('ALL'); }}
                            className="catalog-empty-action"
                          >
                            Reset Filters
                          </button>
                        </>
                      )}
                    </div>
                  ) : filteredProducts.map((prod) => {
                    const { price, mrp, discountPct } = getPricingMeta(prod);
                    const inCartItem = publicCart.find((i) => i.id === prod.id);
                    const isWish = wishlistIds.includes(prod.id);
                    const isOutOfStock = prod.available === false || (typeof prod.stock === 'number' && prod.stock <= 0);
                    return (
                      <div
                        key={prod.id}
                        className="catalog-card group bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700/80 overflow-hidden shadow-sm hover:shadow-xl hover:border-blue-500/60 transition flex flex-col justify-between"
                      >
                        <div className="relative">
                          <button
                            onClick={() => toggleWishlist(prod.id)}
                            className={`absolute top-2.5 right-2.5 z-10 p-1.5 rounded-full backdrop-blur-sm cursor-pointer transition ${
                              isWish ? 'bg-rose-500 text-white' : 'bg-black/45 text-white hover:bg-rose-500'
                            }`}
                            title={isWish ? 'Remove from Wishlist' : 'Add to Wishlist'}
                            aria-label={isWish ? 'Remove from Wishlist' : 'Add to Wishlist'}
                          >
                            <Heart className={`w-3.5 h-3.5 ${isWish ? 'fill-white' : ''}`} />
                          </button>

                          <div className="cursor-pointer" onClick={() => setSelectedProduct(prod)}>
                            <div className="catalog-card-media relative h-44 w-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
                              <SafeImage src={prod.image} alt={prod.name} className="w-full h-full object-contain p-3 group-hover:scale-[1.03] transition duration-300" />
                              {discountPct > 0 && (
                                <span className="absolute top-2.5 left-2.5 text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white shadow">
                                  {discountPct}% OFF
                                </span>
                              )}
                              {isOutOfStock && (
                                <span className="absolute bottom-2 left-2 text-[10px] font-black px-2 py-0.5 rounded bg-rose-700/95 text-white">
                                  Out of Stock
                                </span>
                              )}
                              {getCleanWarranty(prod.warranty) && (
                                <span className="absolute bottom-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900/90 text-sky-300 border border-sky-400/30">
                                  🛡️ {getCleanWarranty(prod.warranty)}
                                </span>
                              )}
                            </div>
                            <div className="p-4">
                              <span className="text-[10px] uppercase tracking-wider font-bold text-blue-500">{prod.category}</span>
                              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mt-0.5 line-clamp-2">{getProductName(prod)}</h3>
                              <p className="text-[11px] text-cyan-500 mt-1 font-semibold">Tap for more photos & details →</p>
                            </div>
                          </div>
                        </div>

                        <div className="catalog-card-footer px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-end justify-between gap-2">
                          <div>
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-xl font-black text-blue-600 dark:text-blue-400">₹{price}</span>
                              <span className="text-xs text-slate-400 line-through">₹{mrp}</span>
                            </div>
                            {discountPct > 0 && (
                              <span className="text-[10px] font-bold text-blue-500">{discountPct}% off · Save ₹{mrp - price}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 ml-auto">
                            {isOutOfStock ? (
                              <span className="text-[11px] font-bold text-rose-400 px-2.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                                Out of Stock
                              </span>
                            ) : (
                              <>
                                {inCartItem ? (
                                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 border border-blue-500 rounded-xl px-1.5 py-1">
                                    <button onClick={() => updatePublicCartQty(prod.id, -1)} aria-label="Decrease quantity" className="p-1 text-red-500 cursor-pointer"><Minus className="w-3 h-3" /></button>
                                    <span className="text-xs font-black px-1 text-blue-500">{inCartItem.qty}</span>
                                    <button onClick={() => updatePublicCartQty(prod.id, 1)} aria-label="Increase quantity" className="p-1 text-blue-500 cursor-pointer"><Plus className="w-3 h-3" /></button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => addToPublicCart(prod)}
                                    className="bg-slate-100 dark:bg-slate-700 hover:bg-blue-500/20 text-xs font-bold px-2.5 py-2 rounded-xl cursor-pointer"
                                  >
                                    + Cart
                                  </button>
                                )}
                                <button
                                  onClick={() => handlePublicBuyNow(prod)}
                                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-xl shadow cursor-pointer"
                                >
                                  Buy Now
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PUBLIC SUB-VIEW B: TRACK ONLINE ORDER, REPAIR OR BILL */}
            {publicSection === 'track' && (
              <div className="store-panel max-w-3xl mx-auto bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-lg space-y-5 animate-fade-in">
                <div>
                  <h2 className="text-xl font-black">Track Your Online Order, Repair Status or Bill</h2>
                  <p className="text-xs text-slate-400 mt-1">Works across any device — enter your 10-digit mobile number or full reference (ORD-..., REP-..., MEG-...)</p>
                </div>
                <form onSubmit={handleTrackLookup} className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={publicTrackQuery}
                    onChange={(e) => { setPublicTrackQuery(e.target.value); setTrackNotice(''); }}
                    placeholder="10-Digit Mobile Number or ORD-... / REP-... / MEG-..."
                    className="flex-1 min-w-[220px] px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-700/80 border-2 border-slate-200 dark:border-slate-600 outline-none text-sm"
                  />
                  <button
                    type="submit"
                    disabled={trackLoading}
                    className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold px-5 py-3 rounded-2xl text-xs cursor-pointer"
                  >
                    {trackLoading ? 'Checking Cloud...' : 'Track Now'}
                  </button>
                </form>
                {trackNotice && (
                  <p className="text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3.5 py-2.5">
                    {trackNotice}
                  </p>
                )}
                {publicTrackQuery.trim().length >= 6 && (() => {
                  const rawQ = publicTrackQuery.trim().toLowerCase();
                  const phoneQ = publicTrackQuery.replace(/\D/g, '').slice(-10);
                  const matchedOrders = orders.filter((o) =>
                    (phoneQ.length === 10 && String(o.customerPhone || '').replace(/\D/g, '').slice(-10) === phoneQ) ||
                    o.orderNo?.toLowerCase() === rawQ
                  );
                  const matchedRepairs = repairs.filter((r) =>
                    (phoneQ.length === 10 && String(r.customerPhone || '').replace(/\D/g, '').slice(-10) === phoneQ) ||
                    r.tokenNo?.toLowerCase() === rawQ
                  );
                  const matchedInvoices = invoices.filter((inv) =>
                    (phoneQ.length === 10 && String(inv.customerPhone || '').replace(/\D/g, '').slice(-10) === phoneQ) ||
                    inv.invoiceNo?.toLowerCase() === rawQ
                  );
                  return (
                    <div className="space-y-4">
                      {matchedOrders.length > 0 && (
                        <>
                          <h3 className="text-xs font-black uppercase tracking-wider text-cyan-500">Online Orders</h3>
                          {matchedOrders.map((ord) => {
                            const stepIdx = orderSteps.indexOf(ord.status || 'NEW');
                            return (
                              <div key={ord.id || ord.orderNo} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="font-black text-blue-500 text-sm">{ord.orderNo}</span>
                                  <span className="font-black">₹{ord.total}</span>
                                </div>
                                <p className="text-slate-400">{ord.items?.map(i => `${i.qty}x ${i.name}`).join(', ')}</p>
                                <DeliveryTruckTracker status={ord.status || 'NEW'} />
                              </div>
                            );
                          })}
                        </>
                      )}

                      {matchedRepairs.length > 0 && (
                        <>
                          <h3 className="text-xs font-black uppercase tracking-wider text-blue-500">Repair Tickets</h3>
                          {matchedRepairs.map((r) => (
                            <div key={r.id || r.tokenNo} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 flex justify-between items-center text-xs">
                              <div>
                                <span className="font-black text-blue-500">{r.tokenNo}</span> — <b>{r.customerName}</b>
                                <p className="text-slate-400">{r.itemName}</p>
                              </div>
                              <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 font-bold">{r.status}</span>
                            </div>
                          ))}
                        </>
                      )}

                      {matchedInvoices.length > 0 && (
                        <>
                          <h3 className="text-xs font-black uppercase tracking-wider text-blue-500">Purchase Bills</h3>
                          {matchedInvoices.map((inv) => (
                            <div key={inv.id || inv.invoiceNo} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 flex justify-between items-center text-xs">
                              <div>
                                <span className="font-black text-blue-500">{inv.invoiceNo}</span> — {inv.createdAt}
                              </div>
                              <button onClick={() => generateInvoicePDF(inv)} className="bg-blue-600 text-white px-3 py-1.5 rounded-xl font-bold cursor-pointer">
                                📥 PDF
                              </button>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* PUBLIC SUB-VIEW A2: BIG-IMAGE CATEGORY HUB WITH SUB-CATEGORIES */}
            {publicSection === 'categories' && (
              <CategoryHubView
                categories={liveCategories}
                products={products}
                onBack={() => setPublicSection('store')}
                onSelectCategorySub={(catName, subName) => {
                  setSelectedCategory(catName || 'ALL');
                  setSelectedSubCategory(subName || '');
                  setSearchQuery('');
                  setPublicSection('store');
                }}
              />
            )}

            {/* PUBLIC SUB-VIEW C: ABOUT SHOP */}
            {publicSection === 'about' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-fade-in">
                <div className="store-panel md:col-span-7 bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-lg space-y-4">
                  <h2 className="text-2xl font-black">{SHOP_CONFIG.name}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Trusted electronics & audio equipment store at {SHOP_CONFIG.address}. Specialized in original PA systems, wireless mics, trimmers, watches, clocks & accessories.
                  </p>
                </div>
                <div className="store-panel md:col-span-5 bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-lg space-y-3 text-xs sm:text-sm">
                  <h3 className="text-lg font-black flex items-center gap-2"><Compass className="w-5 h-5 text-blue-500" /> Visit Us</h3>
                  <p><b>Address:</b> {SHOP_CONFIG.address}</p>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <a
                      href={`https://wa.me/${SHOP_CONFIG.primaryWhatsApp}?text=${encodeURIComponent('Assalamu Alaikum, I would like to contact Mujahid Electronic Goods.')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-2xl text-xs flex items-center justify-center gap-1.5"
                    >
                      💬 Contact 1
                    </a>
                    <a
                      href={`https://wa.me/918595431454?text=${encodeURIComponent('Assalamu Alaikum, I would like to contact Mujahid Electronic Goods.')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-2xl text-xs flex items-center justify-center gap-1.5"
                    >
                      💬 Contact 2
                    </a>
                  </div>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Kanhaiya+Market+Hazrat+Nizamuddin+Delhi+110013"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full bg-blue-600 text-white font-bold py-3 rounded-2xl text-xs flex items-center justify-center gap-2"
                  >
                    <MapPin className="w-4 h-4" /> Open in Google Maps
                  </a>
                </div>
              </div>
            )}
          </>
        )}

        {/* ==================== VIEW 2: PROTECTED ADMIN SUITE ==================== */}
        {isAdmin && (
          <div className="admin-suite">

            {/* LEFT SIDEBAR NAVIGATION */}
            <div className={`admin-navigation bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm ${adminNavCollapsed ? 'admin-navigation-collapsed' : ''}`}>
              <div className="admin-nav-heading">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-500">Management workspace</p>
                  <p className="admin-nav-subtitle text-xs text-slate-400 mt-0.5">Mujahid Electronic Goods</p>
                  <span className={`inline-flex items-center gap-1.5 mt-1.5 text-[11px] font-bold ${
                    syncStatusInfo.state === 'synced'
                      ? 'text-blue-400'
                      : syncStatusInfo.state === 'error'
                      ? 'text-rose-400'
                      : syncStatusInfo.state === 'offline'
                      ? 'text-amber-400'
                      : 'text-cyan-400'
                  }`}>
                    <RefreshCw className={`w-3 h-3 ${syncingCloud ? 'animate-spin' : ''}`} />
                    {syncStatusInfo.state === 'synced'
                      ? `Synced ${syncStatusInfo.syncedAt ? new Date(syncStatusInfo.syncedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : ''}`
                      : syncStatusInfo.state === 'error'
                      ? 'Sync Error'
                      : syncStatusInfo.state === 'offline'
                      ? 'Offline (Local)'
                      : syncStatusInfo.state === 'syncing'
                      ? 'Syncing Cloud...'
                      : isOnline ? 'Online · Ready' : 'Offline'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={handleCloudSync}
                    disabled={syncingCloud}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30 flex items-center gap-1 cursor-pointer"
                  >
                    <Cloud className="w-3.5 h-3.5" /> {syncingCloud ? 'Syncing' : 'Sync'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminNavCollapsed((c) => !c)}
                    className="admin-nav-toggle px-2.5 py-1.5 rounded-xl text-xs font-bold border border-slate-500/30 text-slate-400 cursor-pointer"
                  >
                    {adminNavCollapsed ? 'Menu' : 'Hide'}
                  </button>
                </div>
              </div>

              <div className="admin-nav-items">
                {[
                  { id: 'dashboard', label: 'Analytics', icon: LayoutDashboard },
                  { id: 'pos', label: 'POS Bill', icon: ShoppingCart },
                  { id: 'stock', label: `Stock (${products.length})`, icon: Package },
                  { id: 'categories', label: `Categories (${liveCategories.length})`, icon: Layers },
                  { id: 'offers', label: `Offers & Banners`, icon: Tag },
                  { id: 'warranty', label: 'History', icon: History },
                  { id: 'orders', label: `Orders (${orders.filter(o => o.status === 'NEW').length})`, icon: ShoppingBag },
                  { id: 'khata', label: `Khata (${khataList.length})`, icon: BookOpen },
                  { id: 'repairs', label: 'Repairs', icon: Wrench },
                  { id: 'backup', label: 'Tools', icon: Database }
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => selectAdminTab(t.id)}
                      aria-current={adminTab === t.id ? 'page' : undefined}
                      className={`admin-nav-item px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                        adminTab === t.id
                          ? 'bg-cyan-500 text-slate-950 shadow'
                          : 'bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="admin-nav-tools flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => setShowSecretCost(!showSecretCost)}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 border cursor-pointer ${
                    showSecretCost
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-400 border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {showSecretCost ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showSecretCost ? 'Cost Visible' : 'Cost Hidden'}
                </button>
              </div>
            </div>

            {/* RIGHT MAIN CONTENT WRAPPER */}
            <div className="admin-main-content space-y-5 min-w-0">

              {dbSchemaStatus && !dbSchemaStatus.ready && (
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-xs flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-black text-rose-400 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Supabase Schema Incomplete ({dbSchemaStatus.missingTables?.length || 0} table(s) missing on {dbSchemaStatus.host || 'Supabase'})
                    </p>
                    <p className="text-slate-300">
                      Missing: <span className="font-mono text-rose-300">{dbSchemaStatus.missingTables?.join(', ')}</span>
                    </p>
                  </div>
                  <button
                    onClick={handleRepairCloudSchema}
                    disabled={repairingSchema}
                    className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer shrink-0"
                  >
                    {repairingSchema ? 'Creating Tables...' : '⚡ Create Missing Cloud Tables'}
                  </button>
                </div>
              )}

              {/* Admin Search Bar */}
              {(adminTab === 'pos' || adminTab === 'stock') && (
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Fast Search: Type 2-3 letters ('ahu', 'thr', 'tar', 'shv', 'olc')..."
                      className="w-full pl-10 pr-12 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm outline-none"
                    />
                    {searchQuery && (
                      <button onClick={() => setSearchQuery('')} className="absolute right-3 top-2.5 text-xs text-slate-400">✕</button>
                    )}
                  </div>
                  <button onClick={handleVoiceSearch} className="px-3.5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <Mic className="w-4 h-4" /> Speak
                  </button>
                </div>
              )}

              {/* TAB: DASHBOARD + INTERACTIVE GRAPHS + STOCK MOVEMENT LEDGER */}
              {adminTab === 'dashboard' && (
                <section className="space-y-6 animate-fade-in">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { label: 'Today Sales', value: `₹${todayTotalSales.toLocaleString('en-IN')}`, detail: `${todayOnlineOrders.length} online · ${todayInvoices.length} POS`, tone: 'cyan' },
                      { label: 'Cash Collected', value: `₹${todayCashCollected.toLocaleString('en-IN')}`, detail: 'POS Cash', tone: 'blue' },
                      { label: 'Online / Razorpay', value: `₹${todayUpiCollected.toLocaleString('en-IN')}`, detail: 'Razorpay Checkout & Live QR', tone: 'violet' },
                      { label: 'Outstanding Dues', value: `₹${totalMarketUdhaarPending.toLocaleString('en-IN')}`, detail: `${khataList.length} customers`, tone: 'amber' },
                      { label: 'Today Expenses', value: `₹${todayTotalExpenses.toLocaleString('en-IN')}`, detail: `${todayExpensesList.length} entries`, tone: 'orange' },
                      { label: 'Estimated Profit', value: showSecretCost ? `₹${todayNetProfit.toLocaleString('en-IN')}` : '••••', detail: 'After expenses', tone: 'green' },
                      { label: 'Pending Repairs', value: pendingRepairs.length, detail: 'Open tickets', tone: 'blue' },
                      { label: 'Low Stock Alerts', value: lowStockProducts.length, detail: '≤ 3 units', tone: 'red' }
                    ].map(metric => (
                      <div key={metric.label} className={`metric-card metric-${metric.tone}`}>
                        <p>{metric.label}</p>
                        <strong>{metric.value}</strong>
                        <span>{metric.detail}</span>
                      </div>
                    ))}
                  </div>

                  <AnalyticsCharts
                    invoices={invoices}
                    orders={orders}
                    products={products}
                    stockMovements={stockMovements}
                    showSecretCost={showSecretCost}
                  />
                </section>
              )}

              {/* TAB: 2-STEP COUNTER BILLING (POS) WITH SMART CONSTRAINTS */}
              {adminTab === 'pos' && (
                <div className="pos-workspace grid grid-cols-1 xl:grid-cols-12 gap-5 animate-fade-in">
                  <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-3 auto-rows-max content-start items-start max-h-[76vh] overflow-y-auto pr-1 pb-4">
                    {filteredProducts.map((prod) => {
                      const outOfStock = (Number(prod.stock) || 0) <= 0;
                      return (
                        <div key={prod.id} className={`admin-product-card shrink-0 min-h-[86px] bg-white dark:bg-slate-800 rounded-2xl p-3 border border-slate-200 dark:border-slate-700 flex gap-3 items-center justify-between ${outOfStock ? 'opacity-60' : ''}`}>
                          <div className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer" onClick={() => !outOfStock && addToCart(prod)}>
                            <SafeImage src={prod.image} alt={prod.name} className="w-14 h-14 rounded-xl object-contain shrink-0 bg-white p-0.5 border border-slate-200 dark:border-slate-600" />
                            <div className="min-w-0 space-y-0.5">
                              <h4 className="font-bold text-xs sm:text-sm leading-snug line-clamp-2">{getProductName(prod)}</h4>
                              <p className="text-[11px] text-slate-400">
                                Stock: <b className={outOfStock ? 'text-rose-500' : 'text-blue-400'}>{prod.stock}</b>
                              </p>
                              {showSecretCost && <p className="text-[10px] text-amber-400 font-bold">CP: ₹{prod.costPrice} · Min: ₹{prod.minPrice}</p>}
                            </div>
                          </div>
                          <div className="text-right shrink-0 space-y-1">
                            <span className="text-sm sm:text-base font-black text-cyan-400 block whitespace-nowrap">₹{prod.displayPrice}</span>
                            <button
                              disabled={outOfStock}
                              onClick={() => addToCart(prod)}
                              className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                            >
                              {outOfStock ? 'Empty' : '+ Add'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Right 5 Cols: 2-Step Cash Memo Panel */}
                  <div id="printable-receipt" className="xl:col-span-5 bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 shadow-lg space-y-3 h-fit">
                    <div className="flex justify-between items-center border-b border-slate-700 pb-2">
                      <div>
                        <h3 className="font-black text-sm">{SHOP_CONFIG.name}</h3>
                        <p className="text-[10px] text-cyan-400 font-bold uppercase">
                          {posStep === 'ITEMS' ? 'Step 1 of 2: Items & Customer' : 'Step 2 of 2: Payment & Receipt'}
                        </p>
                      </div>
                      <button onClick={resetCartAfterSale} className="text-xs text-red-500 font-bold cursor-pointer">Clear</button>
                    </div>

                    {/* POS STEP 1: ITEMS & CUSTOMER DETAILS */}
                    {posStep === 'ITEMS' && (
                      <div className="space-y-3 animate-fade-in">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                          <input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="Customer Name" className="px-2.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs outline-none" />
                          <input type="tel" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="Mobile (For WhatsApp)" className="px-2.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs outline-none" />
                          <input type="email" value={custEmail} onChange={(e) => setCustEmail(e.target.value)} placeholder="Email (Optional)" className="px-2.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs outline-none" />
                        </div>

                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {cart.length === 0 ? (
                            <p className="text-xs text-slate-400 text-center py-8 border border-dashed border-slate-600 rounded-xl">
                              Tap products on the left to add them to the bill.
                            </p>
                          ) : cart.map((item) => {
                            const belowMin = item.minPrice && item.negotiatedPrice < item.minPrice;
                            return (
                              <div key={item.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 text-xs space-y-1.5">
                                <div className="flex justify-between">
                                  <span className="font-bold">{item.name}</span>
                                  <button onClick={() => removeFromCart(item.id)} className="text-red-400 cursor-pointer">✕</button>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1">
                                    <button type="button" onClick={() => updateCartItem(item.id, 'qty', Math.max(1, item.qty - 1))} className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-black cursor-pointer">−</button>
                                    <input type="number" min="1" value={item.qty} onChange={(e) => updateCartItem(item.id, 'qty', e.target.value)} className="w-11 px-1.5 py-1 rounded bg-white dark:bg-slate-800 font-bold text-center" />
                                    <button type="button" onClick={() => updateCartItem(item.id, 'qty', item.qty + 1)} className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-black cursor-pointer">+</button>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <span className="text-slate-400">Rate ₹:</span>
                                    <input type="number" value={item.negotiatedPrice} onChange={(e) => updateCartItem(item.id, 'negotiatedPrice', e.target.value)} className={`w-20 px-1.5 py-1 rounded bg-white dark:bg-slate-800 border font-bold ${belowMin ? 'border-amber-500 text-amber-400' : 'border-blue-500 text-blue-400'}`} />
                                  </div>
                                  <span className="font-black">₹{item.qty * item.negotiatedPrice}</span>
                                </div>
                                {showSecretCost && belowMin && (
                                  <p className="text-[10px] text-amber-400 font-bold">⚠ Below Min Price (₹{item.minPrice})</p>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-700">
                          <span className="text-amber-400 font-bold">Extra Discount (₹):</span>
                          <input type="number" min="0" value={extraDiscount} onChange={(e) => setExtraDiscount(e.target.value)} className="w-24 px-2 py-1 text-right rounded bg-slate-700 font-bold" />
                        </div>

                        <div className="flex justify-between text-lg font-black text-blue-400">
                          <span>FINAL BILL:</span>
                          <span>₹{finalPayable}</span>
                        </div>

                        <button
                          type="button"
                          disabled={cart.length === 0}
                          onClick={() => setPosStep('PAYMENT')}
                          className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-2 shadow cursor-pointer"
                        >
                          Proceed to Payment <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* POS STEP 2: PAYMENT METHODS + CONDITIONAL SHARE OPTIONS */}
                    {posStep === 'PAYMENT' && (
                      <div className="space-y-3.5 animate-fade-in">
                        <button
                          type="button"
                          onClick={() => setPosStep('ITEMS')}
                          className="text-xs font-bold text-cyan-400 flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" /> Back to Items & Customer Details
                        </button>

                        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900/70 flex justify-between items-center text-xs">
                          <div>
                            <p className="font-bold">{custName || 'Walk-in Customer'}</p>
                            <p className="text-slate-400">{cart.length} item(s) · {custPhone || 'No Phone'} · {custEmail || 'No Email'}</p>
                          </div>
                          <span className="text-lg font-black text-blue-400">₹{finalPayable}</span>
                        </div>

                        {/* Payment Method Selector */}
                        <div className="grid grid-cols-3 gap-1.5 text-xs">
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Method</label>
                            <select
                              value={paymentMode}
                              onChange={(e) => {
                                const nextMode = e.target.value;
                                setPaymentMode(nextMode);
                                setPosPaymentConfirmed(false);
                                if (nextMode === 'UDHAAR') setPaidAmountInput('0');
                                else if (nextMode !== 'SPLIT') setPaidAmountInput('');
                              }}
                              className="w-full px-2 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 font-bold"
                            >
                              <option value="UPI">QR Pay (Shop / Other / Razorpay)</option>
                              <option value="CASH">Pay at Shop (Cash)</option>
                              <option value="SPLIT">Split Cash + QR</option>
                              <option value="UDHAAR">Full Udhaar (Due)</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Paid Now (₹)</label>
                            {paymentMode === 'SPLIT' ? (
                              <div className="px-2 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 font-black text-blue-400">₹{paidAmount}</div>
                            ) : (
                              <input
                                type="number"
                                disabled={paymentMode === 'UDHAAR'}
                                placeholder={String(finalPayable)}
                                value={paymentMode === 'UDHAAR' ? '0' : paidAmountInput}
                                onChange={(e) => setPaidAmountInput(e.target.value)}
                                className="w-full px-2 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 font-bold text-blue-400 disabled:opacity-60"
                              />
                            )}
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-1">Udhaar Due</label>
                            <div className={`px-2 py-2 rounded-lg font-black ${udhaarAmount > 0 ? 'bg-red-500/20 text-red-400' : 'bg-slate-100 dark:bg-slate-700 text-slate-400'}`}>
                              ₹{udhaarAmount}
                            </div>
                          </div>
                        </div>

                        {paymentMode === 'SPLIT' && (
                          <div className="grid grid-cols-2 gap-2 text-xs p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-700">
                            <div>
                              <label className="text-[10px] text-slate-400 block mb-1">Cash Paid (₹)</label>
                              <input type="number" min="0" placeholder="0" value={cashPaidInput} onChange={(e) => setCashPaidInput(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 font-bold" />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-400 block mb-1">UPI Paid (₹)</label>
                              <input type="number" min="0" placeholder="0" value={upiPaidInput} onChange={(e) => setUpiPaidInput(e.target.value)} className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 font-bold text-cyan-400" />
                            </div>
                          </div>
                        )}

                        {/* Payment QR Panel: Shopkeeper QR | Other QR | Razorpay Live QR */}
                        {(paymentMode === 'UPI' || paymentMode === 'SPLIT') && (
                          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-blue-500/40 space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-black text-blue-400">Select Payment QR</span>
                              <span className="text-[10px] font-bold text-slate-400">
                                Collect ₹{paymentMode === 'SPLIT' ? (Number(upiPaidInput) || 0) : (paidAmount > 0 ? paidAmount : finalPayable)}
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-1.5">
                              {livePosQrs.map((slot) => {
                                const isActive = Number(selectedQrId) === Number(slot.id);
                                return (
                                  <button
                                    key={slot.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedQrId(slot.id);
                                      setPosPaymentConfirmed(false);
                                    }}
                                    className={`px-2 py-2 rounded-lg text-[11px] font-bold border transition cursor-pointer truncate ${
                                      isActive
                                        ? 'bg-blue-600 text-white border-blue-400 shadow'
                                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600 hover:border-blue-400'
                                    }`}
                                  >
                                    {slot.label || (slot.id === 2 ? 'Other QR' : 'Shopkeeper QR')}
                                  </button>
                                );
                              })}
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedQrId(3);
                                  setPosPaymentConfirmed(false);
                                }}
                                className={`px-2 py-2 rounded-lg text-[11px] font-bold border transition cursor-pointer truncate ${
                                  Number(selectedQrId) === 3
                                    ? 'bg-gradient-to-r from-blue-600 to-sky-500 text-white border-sky-300 shadow'
                                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600 hover:border-sky-400'
                                }`}
                              >
                                Razorpay QR
                              </button>
                            </div>

                            {Number(selectedQrId) === 3 ? (
                              <div className="space-y-2.5 bg-white dark:bg-slate-800 p-3 rounded-xl border border-sky-500/40">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-black text-sky-400">Razorpay Live QR</span>
                                  {rzpPosQr && <span className="text-[10px] font-bold text-cyan-400 animate-pulse">AUTO-DETECTING</span>}
                                </div>
                                {rzpPosQr ? (
                                  <div className="flex items-center gap-3">
                                    <Image
                                      src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(rzpPosQr.short_url)}`}
                                      alt="Razorpay Live QR"
                                      width={96}
                                      height={96}
                                      unoptimized
                                      className="w-24 h-24 rounded bg-white p-1 border shrink-0"
                                    />
                                    <div className="flex-1 text-xs space-y-1">
                                      <p className="font-black text-blue-500 text-sm">Scan to Pay ₹{rzpPosQr.amount}</p>
                                      <p className="text-[10px] text-slate-400">Opens Razorpay UPI / GPay / PhonePe / Paytm / Cards. Bill &amp; PDF auto-generate once paid.</p>
                                      <button type="button" onClick={handleCancelPosRazorpayQr} className="text-[10px] font-bold text-rose-400 underline cursor-pointer">
                                        Cancel QR
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={handleGeneratePosRazorpayQr}
                                    disabled={rzpPosQrLoading}
                                    className="w-full bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer disabled:opacity-60"
                                  >
                                    {rzpPosQrLoading ? 'Generating Razorpay QR...' : `Generate Razorpay Live QR (₹${paymentMode === 'SPLIT' ? (Number(upiPaidInput) || 0) : (paidAmount > 0 ? paidAmount : finalPayable)})`}
                                  </button>
                                )}
                                {rzpPosQrStatus && <p className="text-[11px] font-bold text-cyan-400">{rzpPosQrStatus}</p>}
                                {rzpPosQrError && <p className="text-[11px] font-bold text-rose-400">{rzpPosQrError}</p>}
                              </div>
                            ) : (
                              <div className="flex flex-col sm:flex-row items-center gap-3 bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                                {activePosQr.imageBase64 ? (
                                  <img
                                    src={activePosQr.imageBase64}
                                    alt={activePosQr.label}
                                    className="w-36 h-36 object-contain rounded-lg bg-white p-1.5 border border-slate-300 shrink-0"
                                  />
                                ) : (
                                  <div className="w-36 h-36 rounded-lg border-2 border-dashed border-slate-400/60 flex flex-col items-center justify-center text-center p-2 text-[10px] text-slate-400 shrink-0">
                                    <Upload className="w-5 h-5 mb-1 text-blue-400" />
                                    No QR uploaded yet for {activePosQr.label}
                                  </div>
                                )}
                                <div className="flex-1 w-full text-xs space-y-2">
                                  <p className="font-black text-blue-500 text-sm">
                                    {activePosQr.label}
                                  </p>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-300">
                                    Amount to pay: <strong className="text-blue-400">₹{paymentMode === 'SPLIT' ? (Number(upiPaidInput) || 0) : (paidAmount > 0 ? paidAmount : finalPayable)}</strong>
                                  </p>
                                  {activePosQr.upiId && (
                                    <p className="text-[10px] text-slate-400 break-all">UPI ID: <b>{activePosQr.upiId}</b></p>
                                  )}
                                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 text-blue-500 dark:text-blue-300 font-bold text-[11px] border border-blue-500/40 cursor-pointer">
                                    <Upload className="w-3.5 h-3.5" />
                                    {posQrSavingId === activePosQr.id
                                      ? 'Uploading...'
                                      : activePosQr.imageBase64 ? 'Change QR Image' : 'Upload QR Image'}
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      disabled={posQrSavingId === activePosQr.id}
                                      onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        e.target.value = '';
                                        if (f) handlePosQrFileUpload(activePosQr.id, f);
                                      }}
                                    />
                                  </label>
                                  <input
                                    type="text"
                                    value={posPaymentRef}
                                    onChange={(e) => setPosPaymentRef(e.target.value)}
                                    placeholder="Optional UTR / Ref No. (printed on bill)"
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-[11px] outline-none"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Payment Confirmation Gate (No accidental unpaid bill saves!) */}
                        {isPosUdhaarOnly ? (
                          <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-[11px] font-bold text-amber-300 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                            <span>Bill will be recorded as <strong>Udhaar (Due ₹{udhaarAmount})</strong> in customer Khata.</span>
                          </div>
                        ) : (
                          <label className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition text-xs ${
                            posPaymentConfirmed
                              ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-700 dark:text-emerald-200'
                              : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-200'
                          }`}>
                            <input
                              type="checkbox"
                              checked={posPaymentConfirmed}
                              onChange={(e) => setPosPaymentConfirmed(e.target.checked)}
                              className="mt-0.5 w-4 h-4 accent-emerald-600 cursor-pointer shrink-0"
                            />
                            <span className="font-bold leading-snug">
                              I confirm payment of <strong>₹{paidAmount}</strong> has been received
                              {paymentMode === 'CASH'
                                ? ' in Cash.'
                                : Number(selectedQrId) === 3
                                  ? (paymentMode === 'SPLIT' ? ' (Cash + Razorpay QR).' : ' via Razorpay QR.')
                                  : (paymentMode === 'SPLIT' ? ` (Cash + ${activePosQr.label}).` : ` via ${activePosQr.label}.`)}
                            </span>
                          </label>
                        )}

                        {/* Smart Constraint-Based Action Buttons */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          {hasValidPosPhone && (
                            <button onClick={handleSaveAndWhatsApp} disabled={!canSavePosBill} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
                              💬 WhatsApp Bill
                            </button>
                          )}
                          {hasValidPosEmail && (
                            <button onClick={handleSaveAndEmail} disabled={sendingEmail || !canSavePosBill} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
                              📧 {sendingEmail ? 'Sending...' : 'Email Bill'}
                            </button>
                          )}
                          <button onClick={handleSaveAndPDF} disabled={!canSavePosBill} className="bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
                            📄 Save & PDF
                          </button>
                          <button onClick={handleSaveAndPrint} disabled={!canSavePosBill} className="bg-slate-700 hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
                            🖨️ Save & Print
                          </button>
                          <button onClick={handleSaveOnly} disabled={!canSavePosBill} className="col-span-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
                            {isPosUdhaarOnly ? '💾 Save as Udhaar Bill' : posPaymentConfirmed ? '✅ Payment Received — Save Bill' : '🔒 Confirm Payment Above to Save Bill'}
                          </button>
                        </div>

                        {(!hasValidPosPhone || !hasValidPosEmail) && (
                          <p className="text-[10px] text-slate-400 text-center">
                            {!hasValidPosPhone && !hasValidPosEmail
                              ? 'Tip: Enter customer mobile/email in Step 1 to enable WhatsApp or Email sharing.'
                              : !hasValidPosPhone
                              ? 'Tip: Enter 10-digit mobile in Step 1 to enable WhatsApp Bill.'
                              : 'Tip: Enter email in Step 1 to enable Email Bill.'}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB: COUPONS, WALLET ADD-MONEY, GOOGLE REVIEW & REDEEM APPROVALS */}
              {adminTab === 'coupons' && (
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                    <h3 className="font-black text-base flex items-center gap-2"><Wallet className="w-4 h-4 text-cyan-400" /> Customer Add-Money to Wallet Requests</h3>
                    {walletTopups.length === 0 ? (
                      <p className="text-xs text-slate-400">No wallet add-money requests yet.</p>
                    ) : walletTopups.map((req) => (
                      <div key={req.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex flex-wrap justify-between items-center gap-2 text-xs">
                        <div>
                          <p className="font-bold">{req.customerName} ({req.customerPhone}) — <b className="text-blue-400">₹{req.amount}</b></p>
                          <p className="text-slate-400">UPI UTR: <b className="text-cyan-400">{req.utr}</b> | Status: <b>{req.status}</b></p>
                        </div>
                        {req.status === 'PENDING' && (
                          <div className="flex gap-2">
                            <button onClick={() => handleApproveWalletTopup(req, true)} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg font-bold cursor-pointer">✓ Approve & Credit ₹{req.amount}</button>
                            <button onClick={() => handleApproveWalletTopup(req, false)} className="bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg font-bold cursor-pointer">✕ Reject</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <form onSubmit={handleAddCoupon} className="lg:col-span-5 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                      <h3 className="font-black text-base flex items-center gap-2"><Tag className="w-4 h-4 text-blue-500" /> Create Coupon Code</h3>
                      <input type="text" placeholder="Coupon Code (e.g. EID15)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs uppercase font-bold" />
                      <div className="grid grid-cols-3 gap-2">
                        <select value={newCoupon.type} onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })} className="px-2 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold">
                          <option value="PERCENT">% Off</option>
                          <option value="FLAT">Flat ₹ Off</option>
                        </select>
                        <input type="number" placeholder="Value" value={newCoupon.value} onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                        <input type="number" placeholder="Min Order ₹" value={newCoupon.minOrder} onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                      </div>
                      <button type="submit" className="w-full bg-blue-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">+ Save Coupon</button>
                    </form>

                    <div className="lg:col-span-7 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                      <h3 className="font-black text-base">Active Coupons</h3>
                      {coupons.length === 0 ? (
                        <p className="text-xs text-slate-400">No active coupons.</p>
                      ) : coupons.map((c) => (
                        <div key={c.code} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex justify-between items-center text-xs">
                          <div>
                            <span className="font-black text-blue-500 text-sm">{c.code}</span>
                            <p className="text-slate-400">{c.type === 'PERCENT' ? `${c.value}% OFF` : `₹${c.value} FLAT OFF`} · Min Order ₹{c.minOrder}</p>
                          </div>
                          <button onClick={async () => { await softDeleteRecord(db.coupons, c.id); await refreshAllData(); scheduleAutoSync(); }} aria-label={`Delete coupon ${c.code}`} className="text-red-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                    <h3 className="font-black text-base flex items-center gap-2"><Star className="w-4 h-4 text-amber-400" /> Google Maps Review Verification (₹50 Wallet Credit)</h3>
                    {reviewRequests.length === 0 ? (
                      <p className="text-xs text-slate-400">No review verification requests yet.</p>
                    ) : reviewRequests.map((req) => (
                      <div key={req.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex flex-wrap justify-between items-center gap-2 text-xs">
                        <div>
                          <p className="font-bold">{req.customerName} ({req.customerPhone}) — Google Name: <b className="text-amber-400">{req.reviewerName}</b></p>
                          <p className="text-slate-400">Status: <b>{req.status}</b></p>
                        </div>
                        {req.status === 'PENDING' && (
                          <div className="flex gap-2">
                            <button onClick={() => handleApproveReview(req, true)} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg font-bold cursor-pointer">✓ Verify & Credit ₹50</button>
                            <button onClick={() => handleApproveReview(req, false)} className="bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg font-bold cursor-pointer">✕ Reject</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                    <h3 className="font-black text-base flex items-center gap-2"><Wallet className="w-4 h-4 text-cyan-400" /> Customer Wallet Redeem Requests (UPI Payout)</h3>
                    {redeemRequests.length === 0 ? (
                      <p className="text-xs text-slate-400">No redeem requests yet.</p>
                    ) : redeemRequests.map((req) => (
                      <div key={req.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex flex-wrap justify-between items-center gap-2 text-xs">
                        <div>
                          <p className="font-bold">{req.customerName} ({req.customerPhone}) — UPI: <b className="text-blue-400">{req.upiId}</b></p>
                          <p className="text-slate-400">Amount: <b>₹{req.amount}</b> | Status: <b>{req.status}</b></p>
                        </div>
                        {req.status === 'PENDING' && (
                          <div className="flex gap-2">
                            <button onClick={() => handleApproveRedeem(req, true)} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg font-bold cursor-pointer">✓ Mark Paid</button>
                            <button onClick={() => handleApproveRedeem(req, false)} className="bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg font-bold cursor-pointer">✕ Reject</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB: STOCK (WITH ARRIVAL DATE & TIME + MULTI-PHOTOS) */}
              {adminTab === 'stock' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-fade-in">
                  <form onSubmit={handleAddProduct} className="lg:col-span-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5 h-fit">
                    <h3 className="font-bold text-base">➕ Add Product (Date + MRP + Photos)</h3>
                    <input type="text" placeholder="Product Name" value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <input type="text" placeholder="Category" value={newProd.category} onChange={(e) => setNewProd({ ...newProd, category: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" placeholder="Brand (e.g. Ahuja, Dawat)" value={newProd.brand || ''} onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })} className="min-w-0 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                      <input type="text" placeholder="Sub-Category (opt)" value={newProd.subCategory || ''} onChange={(e) => setNewProd({ ...newProd, subCategory: e.target.value })} className="min-w-0 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    </div>
                    <input type="text" placeholder="Product Short Video URL (YouTube/Shorts/MP4)" value={newProd.videoUrl || ''} onChange={(e) => setNewProd({ ...newProd, videoUrl: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <label className="flex items-center gap-2 text-xs font-bold text-amber-400 cursor-pointer pt-0.5">
                      <input type="checkbox" checked={Boolean(newProd.is99Store)} onChange={(e) => setNewProd({ ...newProd, is99Store: e.target.checked })} className="w-4 h-4 accent-amber-400" />
                      <span>Include in ₹99 Store (orders ₹5,000+)</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" lang="hi" placeholder="Hindi Name (opt)" value={newProd.hi} onChange={(e) => setNewProd({ ...newProd, hi: e.target.value })} className="min-w-0 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                      <input type="text" lang="ur" dir="rtl" placeholder="Urdu Name (opt)" value={newProd.ur} onChange={(e) => setNewProd({ ...newProd, ur: e.target.value })} className="min-w-0 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    </div>
                    <input type="text" placeholder="Search Tags (ahu, nb15, tar)" value={newProd.keywords} onChange={(e) => setNewProd({ ...newProd, keywords: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <div className="grid grid-cols-2 gap-2">
                      <input type="number" placeholder="SP (Selling ₹)" value={newProd.displayPrice} onChange={(e) => setNewProd({ ...newProd, displayPrice: e.target.value })} className="min-w-0 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold" />
                      <input type="number" placeholder="Max Price (MRP)" value={newProd.mrp} onChange={(e) => setNewProd({ ...newProd, mrp: e.target.value })} className="min-w-0 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    </div>
                    <input type="text" placeholder="Color Variants (optional: Black, Silver, Blue)" value={newProd.colorVariants || ''} onChange={(e) => setNewProd({ ...newProd, colorVariants: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <div className="grid grid-cols-3 gap-2">
                      <input type="number" placeholder="CP ₹" value={newProd.costPrice} onChange={(e) => setNewProd({ ...newProd, costPrice: e.target.value })} className="min-w-0 px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                      <input type="number" placeholder="Min ₹" value={newProd.minPrice} onChange={(e) => setNewProd({ ...newProd, minPrice: e.target.value })} className="min-w-0 px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                      <input type="number" placeholder="Stock" value={newProd.stock} onChange={(e) => setNewProd({ ...newProd, stock: e.target.value })} className="min-w-0 px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    </div>
                    <input type="text" placeholder="Warranty (Optional — leave blank to hide)" value={newProd.warranty || ''} onChange={(e) => setNewProd({ ...newProd, warranty: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <textarea rows={2} placeholder="Description (Optional)" value={newProd.description} onChange={(e) => setNewProd({ ...newProd, description: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />

                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
                      <input type="checkbox" checked={newProd.isLegacyStock} onChange={(e) => setNewProd({ ...newProd, isLegacyStock: e.target.checked })} className="w-4 h-4 accent-blue-600" />
                      <span>Existing / Old Stock (Date Unknown)</span>
                    </label>
                    {!newProd.isLegacyStock && (
                      <div>
                        <label className="text-[10px] text-slate-400">Stock Arrival Date & Time:</label>
                        <input type="datetime-local" value={newProd.arrivalDate} onChange={(e) => setNewProd({ ...newProd, arrivalDate: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs mt-0.5" />
                      </div>
                    )}

                    <div className="p-3 rounded-xl border border-dashed border-slate-500 text-center">
                      <label className="cursor-pointer flex flex-col items-center text-xs text-blue-500 font-bold">
                        <Upload className="w-4 h-4 mb-1" />
                        <span>Upload 1–8 Product Photos (Auto-Compressed)</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            e.target.value = '';
                            if (files.length > 0) {
                              try {
                                const compressed = await Promise.all(files.slice(0, 4).map((file) => compressImageFile(file)));
                                setNewProd((current) => ({ ...current, image: compressed[0], images: compressed }));
                                showToast(`${compressed.length} product photo${compressed.length === 1 ? '' : 's'} ready.`, 'success');
                              } catch (error) {
                                showToast(error.message || 'The product photo could not be opened.', 'error');
                              }
                            }
                          }}
                        />
                      </label>
                      {newProd.images?.length > 0 && (
                        <div className="mt-2 grid grid-cols-4 gap-2" aria-label="Selected product photos">
                          {newProd.images.map((image, index) => (
                            <div key={`${index}-${image.length}`} className="h-16 overflow-hidden rounded-lg border border-blue-500/30 bg-white">
                              <SafeImage src={image} alt={`Selected product photo ${index + 1}`} className="w-full h-full object-contain" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <button type="submit" className="w-full bg-blue-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">+ Save Product</button>
                  </form>

                  <div className="lg:col-span-8 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5 max-h-[75vh] overflow-y-auto">
                    <h3 className="font-bold text-base">Inventory ({filteredProducts.length} Items)</h3>
                    {filteredProducts.map((p) => {
                      const { price, mrp, discountPct } = getPricingMeta(p);
                      return (
                        <div key={p.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <SafeImage src={p.image} alt={p.name} className="w-14 h-14 rounded-xl object-contain border bg-white" />
                            <div>
                              <h4 className="font-bold text-sm">{p.name}</h4>
                              <p className="text-[11px] text-slate-400">Arrival: <span className="text-blue-400 font-semibold">{p.arrivalDate || 'Shop Stock'}</span></p>
                              <p className="text-xs text-slate-400">
                                Sell: <b className="text-blue-400">₹{price}</b> · MRP: <span className="line-through">₹{mrp}</span> ({discountPct}% off)
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-xl border border-slate-600 text-xs">
                              <button onClick={() => handleQuickStockAdjust(p, -1)} className="px-2 font-black text-red-500 cursor-pointer">−</button>
                              <span className="font-bold">Stock: {p.stock}</span>
                              <button onClick={() => handleQuickStockAdjust(p, 1)} className="px-2 font-black text-blue-500 cursor-pointer">+</button>
                            </div>
                            <button onClick={() => setEditingProduct({ ...p })} className="bg-slate-700 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer">✏️ Edit</button>
                            <label className="cursor-pointer bg-blue-600/10 text-blue-500 border border-blue-500/30 px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1">
                              <Upload className="w-3.5 h-3.5" /> + Photos
                              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleUpdateProductImage(p.id, e)} />
                            </label>
                            <button onClick={() => handleDeleteSingleProduct(p)} aria-label={`Delete ${p.name}`} className="p-1.5 rounded-xl bg-red-500/10 text-red-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB: ONLINE ORDERS */}
              {adminTab === 'orders' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 animate-fade-in">
                  <h3 className="font-black text-lg">🛍️ Online Customer Orders ({orders.length})</h3>
                  {orders.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">No online customer orders yet.</p>
                  ) : orders.map((order) => (
                    <div key={order.id || order.orderNo} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex flex-wrap justify-between gap-3 text-xs">
                      <div className="space-y-1 max-w-xl">
                        <p className="font-black text-blue-500">{order.orderNo}</p>
                        <p className="font-bold">{order.customerName} ({order.customerPhone}){order.customerEmail ? ` · ${order.customerEmail}` : ''}</p>
                        {order.address && <p className="text-slate-300">Address: {order.address}</p>}
                        {order.mapUrl && (
                          <a href={order.mapUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-400 underline">
                            <MapPin className="w-3 h-3" /> Open Delivery Pin on Google Maps
                          </a>
                        )}
                        {Array.isArray(order.items) && order.items.length > 0 && (
                          <p className="text-slate-300">
                            Items: {order.items.map((i) => `${i.qty}× ${i.name} (₹${i.displayPrice})`).join(', ')}
                          </p>
                        )}
                        <p className="text-slate-400">
                          Payment: <b>{order.payMethod || order.paymentMethod || 'RAZORPAY'}</b>{order.paymentVerified ? ' ✓ VERIFIED' : ''} {order.paymentUtr || order.utrRef ? `· Ref: ${order.paymentUtr || order.utrRef}` : ''}
                          {order.createdAt ? ` · ${String(order.createdAt)}` : ''}
                        </p>
                        {order.couponCode && <p className="text-blue-400">Coupon {order.couponCode}: -₹{order.couponDiscount}</p>}
                        {order.walletUsed > 0 && <p className="text-amber-400">Wallet Used: -₹{order.walletUsed}</p>}
                      </div>
                      <div className="text-right space-y-1.5">
                        <p className="font-black text-base">₹{order.total}</p>
                        <select
                          value={order.status || 'NEW'}
                          onChange={async (e) => {
                            const updatedOrder = { ...order, status: e.target.value, updatedAt: new Date().toISOString() };
                            await db.orders.put(updatedOrder);
                            fetch('/api/firebase-order', {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ order: updatedOrder })
                            }).catch(() => {});
                            await refreshAllData();
                          }}
                          className="bg-white dark:bg-slate-800 rounded px-2 py-1 font-bold block ml-auto"
                        >
                          <option value="NEW">New</option>
                          <option value="CONFIRMED">Confirmed</option>
                          <option value="PACKED">Packed</option>
                          <option value="DELIVERED">Delivered</option>
                        </select>
                        <div className="flex items-center justify-end gap-1.5">
                          <button onClick={() => handleLoadOrderIntoPos(order)} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg font-bold cursor-pointer">🧾 Load POS</button>
                          <button
                            onClick={async () => {
                              if (!confirm(`Delete order ${order.orderNo}?`)) return;
                              await fetch(`/api/firebase-order?orderNo=${encodeURIComponent(order.orderNo)}`, { method: 'DELETE' }).catch(() => {});
                              await db.orders.delete(order.id);
                              await refreshAllData();
                            }}
                            aria-label={`Delete order ${order.orderNo}`}
                            className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB: KHATA */}
              {adminTab === 'khata' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 animate-fade-in">
                  <h3 className="font-black text-lg">📒 Udhaar Khata (Pending: ₹{totalMarketUdhaarPending.toLocaleString('en-IN')})</h3>
                  {khataList.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">No pending Udhaar dues right now.</p>
                  ) : khataList.map((k) => (
                    <div key={k.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex justify-between items-center text-xs">
                      <span><b>{k.customerName}</b> ({k.customerPhone})</span>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-red-400">₹{k.totalUdhaar}</span>
                        <button onClick={() => handleSettleKhata(k)} className="bg-amber-500 text-slate-950 font-bold px-3 py-1.5 rounded-lg cursor-pointer">✓ Receive</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB: HISAAB, WARRANTY, RAW, QRS, REPAIRS, BACKUP */}
              {adminTab === 'hisaab' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4 animate-fade-in">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-700/40"><span className="text-slate-400 block">Today Sales</span><b className="text-base text-cyan-400">₹{todayTotalSales.toLocaleString('en-IN')}</b></div>
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-700/40"><span className="text-slate-400 block">Net Cash in Galla</span><b className="text-base text-blue-400">₹{netCashInGalla.toLocaleString('en-IN')}</b></div>
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-700/40"><span className="text-slate-400 block">Today UPI</span><b className="text-base text-blue-400">₹{todayUpiCollected.toLocaleString('en-IN')}</b></div>
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-700/40"><span className="text-slate-400 block">Today Kharcha</span><b className="text-base text-orange-400">₹{todayTotalExpenses.toLocaleString('en-IN')}</b></div>
                  </div>
                  <form onSubmit={handleAddExpense} className="flex flex-wrap gap-2">
                    <input placeholder="Expense Detail" value={newExpense.title} onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })} className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <select value={newExpense.category} onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold">
                      <option value="Shop Kharcha">Shop Kharcha</option>
                      <option value="Chai / Snacks">Chai / Snacks</option>
                      <option value="Transport / Freight">Transport / Freight</option>
                      <option value="Electricity / Rent">Electricity / Rent</option>
                      <option value="Supplier Payment">Supplier Payment</option>
                      <option value="Other">Other</option>
                    </select>
                    <input type="number" placeholder="₹" value={newExpense.amount} onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })} className="w-24 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <button type="submit" className="bg-orange-500 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer">+ Add Expense</button>
                  </form>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {expenses.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6">No expenses recorded yet.</p>
                    ) : expenses.map((exp) => (
                      <div key={exp.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex justify-between items-center text-xs">
                        <div>
                          <span className="font-bold">{exp.title}</span>
                          <span className="ml-2 px-2 py-0.5 rounded bg-orange-500/15 text-orange-400 text-[10px] font-bold">{exp.category}</span>
                          <p className="text-[11px] text-slate-400">{exp.createdAt}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-orange-400">₹{exp.amount}</span>
                          <button onClick={async () => { await softDeleteRecord(db.expenses, exp.id); await refreshAllData(); scheduleAutoSync(); }} aria-label={`Delete expense ${exp.title}`} className="text-red-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {adminTab === 'warranty' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 animate-fade-in">
                  <input value={warrantySearchPhone} onChange={(e) => setWarrantySearchPhone(e.target.value)} placeholder="Search customer name, phone, or bill no..." className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                  {(() => {
                    const q = warrantySearchPhone.trim().toLowerCase();
                    const filtered = invoices.filter((i) =>
                      !q ||
                      i.customerPhone?.toLowerCase().includes(q) ||
                      i.invoiceNo?.toLowerCase().includes(q) ||
                      i.customerName?.toLowerCase().includes(q)
                    );
                    if (filtered.length === 0) return <p className="text-xs text-slate-400 text-center py-6">No matching invoices found.</p>;
                    return filtered.map(inv => (
                      <div key={inv.id || inv.invoiceNo} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex flex-wrap justify-between items-center gap-2 text-xs">
                        <div>
                          <span className="font-bold text-blue-400">{inv.invoiceNo}</span> · <b>{inv.customerName}</b> ({inv.customerPhone || 'Walk-in'}) · <b>₹{inv.finalPayable}</b>
                          <p className="text-[11px] text-slate-400">
                            {inv.createdAt} · {inv.paymentMode} {inv.udhaarAmount > 0 ? `· Due ₹${inv.udhaarAmount}` : '· Paid'}
                          </p>
                        </div>
                        <button onClick={() => generateInvoicePDF(inv)} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg font-bold cursor-pointer">📥 PDF</button>
                      </div>
                    ));
                  })()}
                </div>
              )}

              {adminTab === 'raw' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4 animate-fade-in">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <h3 className="font-bold text-base">Accessory Parts & Bundle Builder</h3>
                    <button onClick={handleAssembleDawatKit} className="bg-blue-600 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer">⚡ Build Bundle</button>
                  </div>
                  <form onSubmit={handleAddRawMaterial} className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <input placeholder="Material Name" value={newRawMaterial.name} onChange={(e) => setNewRawMaterial({ ...newRawMaterial, name: e.target.value })} className="col-span-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <input type="number" placeholder="Stock" value={newRawMaterial.stock} onChange={(e) => setNewRawMaterial({ ...newRawMaterial, stock: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <input type="number" placeholder="Qty/Kit" value={newRawMaterial.qtyPerKit} onChange={(e) => setNewRawMaterial({ ...newRawMaterial, qtyPerKit: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <button type="submit" className="bg-cyan-600 text-white font-bold px-3 py-2 rounded-xl text-xs cursor-pointer">+ Add Part</button>
                  </form>
                  {rawMaterials.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">No raw materials added yet.</p>
                  ) : rawMaterials.map(rm => (
                    <div key={rm.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex flex-wrap justify-between items-center gap-2 text-xs">
                      <div>
                        <b>{rm.name}</b>
                        <span className="ml-2 text-slate-400">({rm.qtyPerKit || 1}/kit)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-600">
                          <button onClick={async () => { await db.rawMaterials.update(rm.id, { stock: Math.max(0, (rm.stock || 0) - 1), updatedAt: new Date().toISOString() }); await refreshAllData(); scheduleAutoSync(); }} className="px-1.5 font-black text-red-400 cursor-pointer">−</button>
                          <span className="font-black text-blue-400">Stock: {rm.stock}</span>
                          <button onClick={async () => { await db.rawMaterials.update(rm.id, { stock: (rm.stock || 0) + 1, updatedAt: new Date().toISOString() }); await refreshAllData(); scheduleAutoSync(); }} className="px-1.5 font-black text-blue-400 cursor-pointer">+</button>
                        </div>
                        <button onClick={async () => { await softDeleteRecord(db.rawMaterials, rm.id); await refreshAllData(); scheduleAutoSync(); }} aria-label={`Delete ${rm.name}`} className="text-red-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {adminTab === 'qrs' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 animate-fade-in">
                  <form onSubmit={handleAddQr} className="flex flex-wrap gap-2 items-center">
                    <input placeholder="Shopkeeper Name" value={newQr.name} onChange={(e) => setNewQr({ ...newQr, name: e.target.value })} className="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <input placeholder="UPI ID (e.g. name@ybl)" value={newQr.upiId} onChange={(e) => setNewQr({ ...newQr, upiId: e.target.value })} className="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <label className="cursor-pointer px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold text-cyan-400">
                      {newQr.customQrImage ? '✓ QR Image' : 'Upload QR (Opt)'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            try {
                              const compressed = await compressImageFile(file, 500, 0.72);
                              setNewQr((current) => ({ ...current, customQrImage: compressed }));
                            } catch (error) {
                              showToast(error.message || 'The QR photo could not be opened.', 'error');
                            }
                          }
                        }}
                      />
                    </label>
                    <button type="submit" className="bg-blue-600 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer">+ Add</button>
                  </form>
                  {qrs.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">No custom QRs configured (using shop default).</p>
                  ) : qrs.map(q => (
                    <div key={q.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex justify-between items-center text-xs">
                      <div className="flex items-center gap-3">
                        {q.customQrImage && <SafeImage src={q.customQrImage} alt={`${q.name} QR code`} className="w-10 h-10 rounded bg-white p-0.5 object-contain" />}
                        <span><b>{q.name}</b> ({q.upiId})</span>
                      </div>
                      <button onClick={async () => { await softDeleteRecord(db.qrs, q.id); await refreshAllData(); scheduleAutoSync(); }} className="text-red-400 font-bold cursor-pointer">Delete</button>
                    </div>
                  ))}
                </div>
              )}

              {adminTab === 'repairs' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 animate-fade-in">
                  <form onSubmit={handleAddRepair} className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                    <input placeholder="Customer Name" value={newRepair.customerName} onChange={(e) => setNewRepair({ ...newRepair, customerName: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <input placeholder="Mobile" value={newRepair.customerPhone} onChange={(e) => setNewRepair({ ...newRepair, customerPhone: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <input placeholder="Item & Fault" value={newRepair.itemName} onChange={(e) => setNewRepair({ ...newRepair, itemName: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <input type="number" placeholder="Est. ₹" value={newRepair.estimatedCost} onChange={(e) => setNewRepair({ ...newRepair, estimatedCost: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <button type="submit" className="bg-blue-600 text-white font-bold py-2 rounded-xl text-xs cursor-pointer">+ Ticket</button>
                  </form>
                  {repairs.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">No repair tickets logged yet.</p>
                  ) : repairs.map(r => {
                    const est = Number(r.estimatedCost) || 0;
                    const adv = Number(r.advancePaid) || 0;
                    return (
                      <div key={r.id || r.tokenNo} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex flex-wrap justify-between items-center gap-2 text-xs">
                        <div>
                          <span className="font-black text-blue-400">{r.tokenNo}</span> · <b>{r.customerName}</b> ({r.customerPhone || 'No Phone'}) · {r.itemName}
                          {est > 0 && <p className="text-[11px] text-slate-400">Est: ₹{est} · Advance: ₹{adv} · Due: ₹{Math.max(0, est - adv)}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={r.status || 'Received'}
                            onChange={async (e) => {
                              await db.repairs.update(r.id, { status: e.target.value, updatedAt: new Date().toISOString() });
                              await refreshAllData();
                              scheduleAutoSync();
                            }}
                            className="bg-white dark:bg-slate-800 rounded-lg px-2 py-1 font-bold text-blue-400"
                          >
                            <option value="Received">Received</option>
                            <option value="Checking">Checking</option>
                            <option value="Waiting Parts">Waiting Parts</option>
                            <option value="Ready">Ready</option>
                            <option value="Delivered">Delivered</option>
                          </select>
                          <button onClick={async () => { await softDeleteRecord(db.repairs, r.id); await refreshAllData(); scheduleAutoSync(); }} aria-label={`Delete repair ${r.tokenNo}`} className="text-red-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {adminTab === 'offers' && (
                <AdminCombosBannersManager
                  combos={liveCombos}
                  banners={liveBanners}
                  products={products}
                  onRefresh={runCloudSync}
                  showToast={showToast}
                />
              )}

              {adminTab === 'categories' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4 animate-fade-in">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-black text-base">Manage Categories ({liveCategories.length}) — Images &amp; Sub-Categories</h3>
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const clean = newCatName.trim();
                      if (!clean) return;
                      const subs = newCatSubs.split(',').map((s) => s.trim()).filter(Boolean);
                      const res = await fetch('/api/firebase-category', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          category: {
                            id: editingCatId || undefined,
                            name: clean,
                            iconKey: 'watch',
                            imageBase64: newCatImage,
                            subCategories: subs
                          }
                        })
                      });
                      const data = await res.json().catch(() => ({}));
                      if (res.ok && data.category) {
                        setLiveCategories((prev) => {
                          const exists = prev.some((c) => Number(c.id) === Number(data.category.id));
                          return exists
                            ? prev.map((c) => Number(c.id) === Number(data.category.id) ? data.category : c)
                            : [...prev, data.category];
                        });
                        setEditingCatId(null);
                        setNewCatName('');
                        setNewCatImage('');
                        setNewCatSubs('');
                        showToast?.(`Saved category "${clean}"!`, 'success');
                      }
                    }}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs"
                  >
                    <input
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Category Name (e.g. Portable PA & Mics)"
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 outline-none"
                    />
                    <input
                      value={newCatSubs}
                      onChange={(e) => setNewCatSubs(e.target.value)}
                      placeholder="Sub-categories (e.g. Ahuja, Dawat, MZ)"
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 outline-none"
                    />
                    <label className="cursor-pointer px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-blue-400 font-bold flex items-center justify-center gap-1.5 border border-dashed border-blue-400/50">
                      <Upload className="w-3.5 h-3.5" /> {newCatImage ? '✓ Image Ready' : 'Upload Image'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          try {
                            const url = await compressImageFile(file, 640, 0.72);
                            setNewCatImage(url);
                          } catch (err) {
                            showToast?.(err.message, 'error');
                          }
                        }}
                      />
                    </label>
                    <div className="flex gap-1.5">
                      <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 py-2 rounded-xl cursor-pointer">
                        {editingCatId ? 'Update' : '+ Add'}
                      </button>
                      {editingCatId && (
                        <button
                          type="button"
                          onClick={() => { setEditingCatId(null); setNewCatName(''); setNewCatImage(''); setNewCatSubs(''); }}
                          className="px-3 py-2 rounded-xl bg-slate-700 text-white font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                  {liveCategories.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">No categories synced yet — click Sync or add one above.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {liveCategories.map((cat) => (
                        <div key={cat.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex items-center justify-between gap-2 text-xs border border-slate-200 dark:border-slate-600">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <SafeImage src={cat.imageBase64 || '/shop-logo.jpg'} alt={cat.name} className="w-12 h-12 rounded-xl bg-white object-contain shrink-0 border border-slate-500/30" />
                            <div className="min-w-0">
                              <p className="font-bold truncate">{cat.name}</p>
                              <p className="text-[10px] text-sky-400 truncate">
                                {Array.isArray(cat.subCategories) && cat.subCategories.length > 0 ? cat.subCategories.join(', ') : 'Auto sub-categories'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCatId(cat.id);
                                setNewCatName(cat.name);
                                setNewCatImage(cat.imageBase64 || '');
                                setNewCatSubs((cat.subCategories || []).join(', '));
                              }}
                              className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 cursor-pointer"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={async () => {
                                if (!confirm(`Delete category "${cat.name}"?`)) return;
                                await fetch(`/api/firebase-category?id=${encodeURIComponent(cat.id)}`, { method: 'DELETE' });
                                setLiveCategories((prev) => prev.filter((c) => c.id !== cat.id));
                              }}
                              aria-label={`Delete ${cat.name}`}
                              className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {adminTab === 'backup' && (
                <div className="space-y-5 animate-fade-in">
                  {/* POS Counter QR Code Image Uploads (Synced with Android App) */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-blue-500/40 space-y-3">
                    <div>
                      <h3 className="font-black text-sm text-blue-400">POS Counter Payment QRs (Shopkeeper QR &amp; Other QR)</h3>
                      <p className="text-[11px] text-slate-400">
                        Upload your Shopkeeper QR &amp; Other QR images for POS Billing. Razorpay Live QR is also available right inside POS Billing and Customer Online Orders.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {livePosQrs.map((slot) => (
                        <div key={slot.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-black text-blue-400">QR Slot {slot.id}</span>
                            {slot.imageBase64 && (
                              <button
                                type="button"
                                onClick={() => handleSavePosQr(slot.id, { imageBase64: '' })}
                                className="text-[10px] font-bold text-rose-400 hover:underline cursor-pointer"
                              >
                                Remove Image
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            {slot.imageBase64 ? (
                              <img
                                src={slot.imageBase64}
                                alt={slot.label}
                                className="w-24 h-24 object-contain rounded-lg bg-white p-1 border border-slate-300 shrink-0"
                              />
                            ) : (
                              <div className="w-24 h-24 rounded-lg border-2 border-dashed border-slate-400/50 flex items-center justify-center text-[10px] text-slate-400 text-center p-1.5 shrink-0">
                                No QR Image
                              </div>
                            )}
                            <div className="flex-1 space-y-2">
                              <input
                                value={slot.label}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setLivePosQrs((prev) => prev.map((q) => Number(q.id) === Number(slot.id) ? { ...q, label: val } : q));
                                }}
                                placeholder={slot.id === 2 ? 'Other QR' : 'Shopkeeper QR'}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 font-bold"
                              />
                              <input
                                value={slot.upiId}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setLivePosQrs((prev) => prev.map((q) => Number(q.id) === Number(slot.id) ? { ...q, upiId: val } : q));
                                }}
                                placeholder="Optional UPI ID (e.g. name@bank)"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600"
                              />
                              <div className="flex flex-wrap gap-1.5">
                                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer">
                                  <Upload className="w-3.5 h-3.5" />
                                  {slot.imageBase64 ? 'Replace QR' : 'Upload QR'}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    disabled={posQrSavingId === slot.id}
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      e.target.value = '';
                                      if (f) handlePosQrFileUpload(slot.id, f);
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  disabled={posQrSavingId === slot.id}
                                  onClick={() => handleSavePosQr(slot.id, { label: slot.label, upiId: slot.upiId })}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-bold cursor-pointer disabled:opacity-50"
                                >
                                  {posQrSavingId === slot.id ? 'Saving...' : 'Save Label/UPI'}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-cyan-500/35 space-y-2.5">
                      <h3 className="font-black text-sm text-blue-400">Live Firebase Cloud Sync (Mumbai)</h3>
                      <p className="text-[11px] text-slate-400">Project: mujahid-electronic-goods · Auto-syncs categories, products (max 8 photos) &amp; orders across phones &amp; website.</p>
                      <button onClick={handleCloudSync} disabled={syncingCloud} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
                        {syncingCloud ? 'Syncing with Firebase...' : '🔄 Sync Now with Firebase'}
                      </button>
                      <button onClick={() => setAdminTab('coupons')} className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
                        🏷️ Promo Coupons &amp; Wallet ({pendingWalletActions})
                      </button>
                      <button onClick={() => setAdminTab('hisaab')} className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
                        📊 Daily Galla &amp; Expenses
                      </button>
                    </div>
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-2.5">
                      <h3 className="font-black text-sm">Backup &amp; Data Tools</h3>
                      <button onClick={handleDownloadBackup} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">📥 Export Full JSON Backup</button>
                      <button onClick={handleReloadDemoData} className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">↺ Load 15-Item Sample Catalog (incl. Watches)</button>
                      <button onClick={handleClearTestBillsOnly} className="w-full bg-amber-500 text-slate-950 font-bold py-2.5 rounded-xl text-xs cursor-pointer">🧹 Clear Bills, Orders, Repairs &amp; Expenses</button>
                      <button
                        onClick={() => {
                          setWipeConfirmationText('');
                          setWipeConfirmationOpen(true);
                        }}
                        disabled={repairingSchema}
                        className="w-full bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer"
                      >
                        🗑️ Wipe Data to Zero
                      </button>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}
      </main>

      {/* ==================== FLOATING CART & MOBILE BOTTOM NAV (Global footer is in layout.js) ==================== */}
      {!isAdmin && (
        <>
          {/* FLOATING VIEW CART BAR WITH 2-3 PRODUCT THUMBNAILS */}
          {publicCart.length > 0 && !showPublicCartModal && (
            <button
              type="button"
              onClick={() => setShowPublicCartModal(true)}
              className="fixed bottom-16 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-2xl border border-cyan-300/60 cursor-pointer transition active:scale-95"
            >
              <div className="flex -space-x-2.5">
                {publicCart.slice(0, 3).map((item, idx) => (
                  <div key={item.cartKey || `${item.id}_${idx}`} className="w-8 h-8 rounded-full bg-white border-2 border-blue-600 overflow-hidden shrink-0">
                    <SafeImage src={item.image || '/shop-logo.jpg'} alt={item.name} className="w-full h-full object-contain" />
                  </div>
                ))}
              </div>
              <div className="text-left leading-tight">
                <p className="text-xs font-black">View Cart</p>
                <p className="text-[10px] text-blue-100">{publicCart.reduce((s, i) => s + i.qty, 0)} item(s) · ₹{publicCartFinalTotal}</p>
              </div>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <nav aria-label="Mobile Navigation" className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 grid grid-cols-5 gap-1 text-[10px] font-bold">
            <button onClick={() => setPublicSection('store')} className={`py-1.5 rounded-xl flex flex-col items-center gap-0.5 cursor-pointer ${publicSection === 'store' ? 'text-blue-500 bg-blue-500/10' : 'text-slate-400'}`}>
              <Store className="w-4 h-4" /> Shop
            </button>
            <button onClick={() => setPublicSection('categories')} className={`py-1.5 rounded-xl flex flex-col items-center gap-0.5 cursor-pointer ${publicSection === 'categories' ? 'text-blue-500 bg-blue-500/10' : 'text-slate-400'}`}>
              <Layers className="w-4 h-4" /> Categories
            </button>
            <button onClick={() => setShowPublicCartModal(true)} className="py-1.5 rounded-xl flex flex-col items-center gap-0.5 cursor-pointer text-amber-400 relative">
              <ShoppingBag className="w-4 h-4" />
              Cart ({publicCart.reduce((s, i) => s + i.qty, 0)})
            </button>
            <button onClick={() => setShowCustomerModal(true)} className="py-1.5 rounded-xl flex flex-col items-center gap-0.5 cursor-pointer text-cyan-400">
              <User className="w-4 h-4" /> Account
            </button>
            <button onClick={() => setPublicSection('track')} className={`py-1.5 rounded-xl flex flex-col items-center gap-0.5 cursor-pointer ${publicSection === 'track' ? 'text-blue-500 bg-blue-500/10' : 'text-slate-400'}`}>
              <Wrench className="w-4 h-4" /> Track
            </button>
          </nav>
        </>
      )}

      {wipeConfirmationOpen && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !repairingSchema) {
              setWipeConfirmationOpen(false);
              setWipeConfirmationText('');
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="wipe-confirmation-title"
            aria-describedby="wipe-confirmation-description"
            className="w-full max-w-md rounded-3xl border border-red-500/30 bg-white dark:bg-slate-900 p-6 shadow-2xl animate-fade-in"
          >
            <div className="flex items-start gap-4">
              <div className="shrink-0 rounded-2xl bg-red-500/10 p-3 text-red-500">
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 id="wipe-confirmation-title" className="text-lg font-black text-slate-900 dark:text-white">
                  Permanently clear shop data?
                </h2>
                <p id="wipe-confirmation-description" className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  This clears all 17 cloud business tables and this device, including products, customer accounts, orders,
                  invoices, stock, repairs, coupons, and payment QRs. Other devices clear their old cache on the next sync.
                  You will need to add products and payment QRs again.
                </p>
                <p className="mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  A small sync-control marker stays in place so old device data cannot return.
                </p>
              </div>
            </div>

            <form
              className="mt-6 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                handleWipeEverythingForHandover();
              }}
            >
              <label htmlFor="wipe-confirmation-input" className="block text-sm font-bold text-slate-800 dark:text-slate-200">
                Type <span className="font-black tracking-widest text-red-500">DELETE</span> to continue
              </label>
              <input
                id="wipe-confirmation-input"
                autoFocus
                autoComplete="off"
                spellCheck={false}
                value={wipeConfirmationText}
                onChange={(event) => setWipeConfirmationText(event.target.value)}
                placeholder="Type DELETE"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-bold uppercase tracking-wider text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setWipeConfirmationOpen(false);
                    setWipeConfirmationText('');
                  }}
                  className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={wipeConfirmationText.trim() !== 'DELETE' || repairingSchema}
                  className="rounded-xl bg-red-600 px-4 py-3 text-sm font-black text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Permanently delete all data
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* ==================== ADMIN EDIT PRODUCT MODAL ==================== */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => { if (e.target === e.currentTarget) setEditingProduct(null); }}
          role="dialog"
          aria-modal="true"
          aria-label="Edit Product"
        >
          <form onSubmit={handleSaveProductEdit} className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-700 shadow-2xl space-y-3 text-xs my-auto">
            <div className="flex justify-between items-center border-b border-slate-700 pb-2">
              <h3 className="font-black text-base">✏️ Edit Product</h3>
              <button type="button" onClick={() => setEditingProduct(null)} className="text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold uppercase">Product Name</label>
              <input value={editingProduct.name} onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase">Hindi Name</label>
                <input lang="hi" value={editingProduct.hi || ''} onChange={(e) => setEditingProduct({ ...editingProduct, hi: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase">Urdu Name</label>
                <input lang="ur" dir="rtl" value={editingProduct.ur || ''} onChange={(e) => setEditingProduct({ ...editingProduct, ur: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase">Category</label>
                <input value={editingProduct.category || ''} onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase">Warranty</label>
                <input value={editingProduct.warranty || ''} onChange={(e) => setEditingProduct({ ...editingProduct, warranty: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase">Selling Price ₹</label>
                <input type="number" value={editingProduct.displayPrice} onChange={(e) => setEditingProduct({ ...editingProduct, displayPrice: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-blue-400" />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase">MRP ₹</label>
                <input type="number" value={editingProduct.mrp ?? getPricingMeta(editingProduct).mrp} onChange={(e) => setEditingProduct({ ...editingProduct, mrp: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase">Min ₹</label>
                <input type="number" value={editingProduct.minPrice ?? 0} onChange={(e) => setEditingProduct({ ...editingProduct, minPrice: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase">Cost ₹</label>
                <input type="number" value={editingProduct.costPrice ?? 0} onChange={(e) => setEditingProduct({ ...editingProduct, costPrice: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase">Stock</label>
                <input type="number" value={editingProduct.stock ?? 0} onChange={(e) => setEditingProduct({ ...editingProduct, stock: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold" />
              </div>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold uppercase">Search Tags</label>
              <input value={editingProduct.keywords || ''} onChange={(e) => setEditingProduct({ ...editingProduct, keywords: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold uppercase">Description</label>
              <textarea rows={2} value={editingProduct.description || ''} onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase">Brand</label>
                <input value={editingProduct.brand || ''} onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase">Sub-Category</label>
                <input value={editingProduct.subCategory || ''} onChange={(e) => setEditingProduct({ ...editingProduct, subCategory: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 font-bold uppercase">Short Video URL (YouTube / MP4)</label>
              <input value={editingProduct.videoUrl || ''} onChange={(e) => setEditingProduct({ ...editingProduct, videoUrl: e.target.value })} placeholder="https://youtube.com/shorts/... or .mp4" className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800" />
            </div>
            <label className="flex items-center gap-2 font-bold text-amber-400 cursor-pointer">
              <input type="checkbox" checked={Boolean(editingProduct.is99Store)} onChange={(e) => setEditingProduct({ ...editingProduct, is99Store: e.target.checked })} className="w-4 h-4 accent-amber-400" />
              <span>Include in ₹99 Store (orders ₹5,000+)</span>
            </label>
            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl cursor-pointer">
              Save Product Changes
            </button>
          </form>
        </div>
      )}

      {/* ==================== PRODUCT DETAIL MODAL ==================== */}
      <ProductDetailModal
        key={liveSelectedProduct?.id || 'no-product'}
        product={liveSelectedProduct}
        allProducts={products}
        cartQty={liveSelectedProduct ? (publicCart.find(i => i.id === liveSelectedProduct.id)?.qty || 0) : 0}
        isWishlisted={liveSelectedProduct ? wishlistIds.includes(liveSelectedProduct.id) : false}
        onToggleWishlist={toggleWishlist}
        onClose={() => setSelectedProduct(null)}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onAddToCart={addToPublicCart}
        onUpdateCartQty={updatePublicCartQty}
        onBuyNow={handlePublicBuyNow}
        getProductName={getProductName}
      />

      {/* ==================== CUSTOMER PROFILE, ORDERS, WISHLIST & WALLET MODAL ==================== */}
      {showCustomerModal && (
        <CustomerAuthWalletModal
          key={currentCustomer?.phone || 'guest'}
          customer={currentCustomer}
          customerOrders={orders.filter(o => currentCustomer && o.customerPhone === currentCustomer.phone)}
          customerTopups={walletTopups.filter(w => currentCustomer && w.customerPhone === currentCustomer.phone)}
          customerReviews={reviewRequests.filter(r => currentCustomer && r.customerPhone === currentCustomer.phone)}
          customerRedeems={redeemRequests.filter(rd => currentCustomer && rd.customerPhone === currentCustomer.phone)}
          wishlistProducts={products.filter(p => wishlistIds.includes(p.id))}
          shopUpiId={activeQr.upiId}
          onClose={() => setShowCustomerModal(false)}
          onLogin={handleCustomerLogin}
          onSignup={handleCustomerSignup}
          onGoogleSuccess={handleGoogleAuthSuccess}
          onUpdateProfile={handleUpdateCustomerProfile}
          onLogout={handleCustomerLogout}
          onSubmitGoogleReview={handleSubmitGoogleReview}
          onRequestWalletTopup={handleRequestWalletTopup}
          onRequestRedeem={handleRequestRedeem}
          onSelectProduct={(p) => setSelectedProduct(p)}
          onToggleWishlist={toggleWishlist}
        />
      )}

      {/* ==================== PUBLIC CART & UPI-ONLY PAYMENT MODAL ==================== */}
      {showPublicCartModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => { if (e.target === e.currentTarget) setShowPublicCartModal(false); }}
          role="dialog"
          aria-modal="true"
          aria-label="Checkout and Payment"
        >
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-700 shadow-2xl space-y-3.5 my-auto">
            <div className="flex justify-between items-center border-b border-slate-700 pb-3">
              <h3 className="font-black text-lg flex items-center gap-2"><ShoppingBag className="w-5 h-5 text-blue-500" /> Checkout & Payment</h3>
              <div className="flex items-center gap-2">
                {publicCart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Clear all items from cart?')) {
                        setPublicCart([]);
                        setAppliedCoupon(null);
                      }
                    }}
                    className="text-[11px] font-bold text-rose-400 hover:text-rose-300 px-2 py-1 rounded-lg bg-rose-500/10 cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
                <button onClick={() => setShowPublicCartModal(false)} aria-label="Close checkout" className="text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
            </div>

            {publicCart.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">Your cart is empty. Tap + Cart on any product to add items.</p>
            ) : (
              <>

            <div className="space-y-2 max-h-40 overflow-y-auto">
              {publicCart.map((item) => (
                <div key={item.cartKey || item.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/50 flex justify-between items-center text-xs gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <SafeImage src={item.image || '/shop-logo.jpg'} alt={item.name} className="w-10 h-10 rounded-lg bg-white object-contain shrink-0" />
                    <div className="min-w-0">
                      <p className="font-bold truncate">{item.name}</p>
                      <p className="text-slate-400">₹{item.is99StoreItem ? 99 : item.displayPrice} each</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-600 rounded-lg px-1 py-0.5">
                      <button onClick={() => updatePublicCartQty(item.id, -1, item.cartKey)} className="p-0.5 text-red-400 cursor-pointer"><Minus className="w-3 h-3" /></button>
                      <span className="font-black px-1">{item.qty}</span>
                      <button onClick={() => updatePublicCartQty(item.id, 1, item.cartKey)} className="p-0.5 text-blue-400 cursor-pointer"><Plus className="w-3 h-3" /></button>
                    </div>
                    <span className="font-black text-blue-500 min-w-[44px] text-right">₹{item.qty * (item.is99StoreItem ? 99 : item.displayPrice)}</span>
                    <button
                      type="button"
                      onClick={() => updatePublicCartQty(item.id, -item.qty, item.cartKey)}
                      aria-label={`Remove ${item.name} from cart`}
                      className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* More Products Cross-Sell inside Cart Modal */}
            {products.filter((p) => !publicCart.some((c) => !c.isCombo && c.id === p.id) && p.available !== false).length > 0 && (
              <div className="space-y-1.5 pt-1 border-t border-slate-700/60">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-black text-sky-400">More Products to Add</span>
                  {!store99Unlocked && products.some((p) => p.is99Store) && (
                    <span className="text-[10px] font-bold text-amber-400">₹{Math.max(0, 5000 - regularCartSubtotal)} left for ₹99 Store!</span>
                  )}
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {products
                    .filter((p) => !publicCart.some((c) => !c.isCombo && c.id === p.id) && p.available !== false)
                    .slice(0, 8)
                    .map((p) => (
                      <div key={p.id} className="w-28 shrink-0 p-2 rounded-xl bg-slate-900/70 border border-slate-700 text-[10px] space-y-1">
                        <SafeImage src={p.image} alt={p.name} className="w-full h-14 rounded-lg bg-white object-contain" />
                        <p className="font-bold line-clamp-1">{p.name}</p>
                        <div className="flex items-center justify-between">
                          <span className="font-black text-blue-400">₹{p.is99Store && store99Unlocked ? 99 : p.displayPrice}</span>
                          <button
                            type="button"
                            onClick={() => (p.is99Store && store99Unlocked ? add99ItemToCart(p) : addToPublicCart(p))}
                            className="px-1.5 py-0.5 rounded bg-blue-600 text-white font-black cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Coupon Code (e.g. SAVE10)"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs uppercase font-bold outline-none"
              />
              <button onClick={handleApplyCoupon} className="bg-blue-600 text-white font-bold px-3.5 py-2 rounded-xl text-xs cursor-pointer">Apply</button>
            </div>
            {appliedCoupon && (
              <p className="text-xs text-blue-400 font-bold">✓ Coupon {appliedCoupon.code} applied (-₹{couponDiscount})</p>
            )}

            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-700/50 flex items-center justify-between text-xs">
              {currentCustomer ? (
                <label className="flex items-center gap-2 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={useWalletInCart}
                    disabled={(currentCustomer.walletBalance || 0) <= 0}
                    onChange={(e) => setUseWalletInCart(e.target.checked)}
                    className="w-4 h-4 accent-blue-600"
                  />
                  <span>Use Wallet Balance (₹{currentCustomer.walletBalance || 0})</span>
                </label>
              ) : (
                <button onClick={() => { setShowPublicCartModal(false); setShowCustomerModal(true); }} className="text-amber-400 font-bold cursor-pointer">
                  🎁 Login to use Wallet / Add Money →
                </button>
              )}
              {walletDiscount > 0 && <span className="text-blue-400 font-black">-₹{walletDiscount}</span>}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder="Your Name" value={publicCustomerName} onChange={(e) => setPublicCustomerName(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
              <input type="tel" placeholder="Mobile Number" value={publicCustomerPhone} onChange={(e) => setPublicCustomerPhone(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
            </div>
            <div className="space-y-1.5">
              <input type="text" placeholder="Delivery Address" value={publicCustomerAddress} onChange={(e) => setPublicCustomerAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
              <button
                type="button"
                onClick={handleFetchCheckoutGps}
                disabled={gpsLoading}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-blue-500/40 bg-blue-500/10 text-blue-400 text-[11px] font-bold cursor-pointer disabled:opacity-60"
              >
                <MapPin className="w-3.5 h-3.5" />
                {gpsLoading ? 'Fetching GPS Location...' : publicCustomerMapUrl ? '✓ GPS Location Attached (Tap to Refresh)' : 'Use My Current GPS Location'}
              </button>
            </div>

            {publicCartFinalTotal > 0 ? (
              <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/35 text-xs space-y-1">
                <p className="font-black text-blue-400">Razorpay Secure Checkout</p>
                <p className="text-slate-300 text-[11px]">
                  All online orders are paid securely via Razorpay — UPI (GPay, PhonePe, Paytm, BHIM), Credit / Debit / ATM Cards, Netbanking & Wallets.
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400 text-xs font-bold text-center">
                ✓ Full amount covered by Wallet! Click below to confirm.
              </div>
            )}

            <div className="flex justify-between items-center text-base font-black pt-1">
              <span>Final Payable:</span>
              <span className="text-blue-500">₹{publicCartFinalTotal}</span>
            </div>

            <button
              onClick={handlePlaceDirectOrder}
              disabled={rzpOrderLoading}
              className="w-full bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white font-bold py-3 rounded-xl text-xs shadow-lg cursor-pointer disabled:opacity-60"
            >
              {rzpOrderLoading
                ? 'Opening Razorpay Checkout...'
                : publicCartFinalTotal <= 0
                  ? '✅ Confirm Order (₹0)'
                  : `🔒 Pay ₹${publicCartFinalTotal} via Razorpay`}
            </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ==================== ORDER CONFIRMATION POPUP ==================== */}
      {orderSuccessData && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-sm w-full border border-blue-500/40 shadow-2xl text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center mx-auto text-2xl">✓</div>
            <h3 className="font-black text-lg">Order Placed Successfully!</h3>
            <p className="text-xs text-slate-400">
              Order No: <b className="text-blue-400">{orderSuccessData.orderNo}</b><br />
              Total: <b>₹{orderSuccessData.total}</b> ({orderSuccessData.paymentMethod})<br />
              Track your order anytime in <b>Track Order / Repair</b> or <b>My Profile</b>.
            </p>
            <button onClick={() => setOrderSuccessData(null)} className="w-full bg-blue-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
              Continue Shopping
            </button>
          </div>
        </div>
      )}

      {/* ==================== FLOATING STATUS TOAST ==================== */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-5 right-4 z-50 max-w-sm px-4 py-3 rounded-2xl shadow-2xl border text-xs font-bold flex items-center justify-between gap-3 animate-fade-in ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-500/50 text-rose-200'
              : toast.type === 'success'
              ? 'bg-blue-950/95 border-blue-500/50 text-blue-200'
              : 'bg-slate-900/95 border-cyan-500/40 text-cyan-200'
          }`}
        >
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} aria-label="Dismiss notification" className="opacity-70 hover:opacity-100 cursor-pointer">✕</button>
        </div>
      )}

      {/* ==================== ADMIN LOGIN MODAL ==================== */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-sm w-full border border-slate-700 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-lg">🔒 Owner Admin Login</h3>
              <button type="button" onClick={() => setShowLoginModal(false)} className="text-xs text-slate-400 cursor-pointer">Close</button>
            </div>
            <form onSubmit={handleAdminLogin} className="space-y-3">
              <input type="email" required placeholder="Admin Email (saqib29abubakar@gmail.com)" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold outline-none" />
              <input type="password" required placeholder="Admin Password" value={loginPin} onChange={(e) => setLoginPin(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold outline-none" />
              {loginError && <p className="text-xs font-semibold text-red-400">{loginError}</p>}
              <button type="submit" disabled={loginLoading} className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-bold py-3 rounded-xl text-xs shadow cursor-pointer">
                {loginLoading ? 'Signing in...' : 'Unlock Admin Suite'}
              </button>
            </form>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
              <span className="text-[10px] font-bold text-slate-400">OR</span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
            </div>
            {/* Rendered OUTSIDE <form> so Google popup is never intercepted by form submit */}
            <GoogleSignInButton
              text="signin_with"
              onSuccess={(data) => handleGoogleAuthSuccess(data, { requireAdmin: true })}
              onError={(msg) => setLoginError(msg)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
