// // src/app/page.js
// 'use client';

// import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
// import {
//   Search, Mic, Sun, Moon, Lock, Unlock, Eye, EyeOff, ShoppingCart,
//   Plus, Trash2, Upload, Printer, Send, Mail, Wrench,
//   Package, QrCode, Layers, ShieldCheck, Phone, MapPin, Image as ImageIcon,
//   BookOpen, TrendingUp, FileText, Download, Database, History,
//   Store, Info, Compass, AlertTriangle, RotateCcw, Wallet, Clock, Award,
//   Cloud, Smartphone, ShoppingBag, X, ChevronLeft, ChevronRight, LayoutDashboard
// } from 'lucide-react';
// import {
//   db,
//   initDatabase,
//   SHOP_CONFIG,
//   clearTestTransactionsOnly,
//   wipeEntireDatabaseClean,
//   reloadDefaultShopData
// } from '@/lib/db';
// import { PUBLIC_INITIAL_PRODUCTS } from '@/lib/publicProducts';
// import { searchProducts } from '@/lib/productSearch';
// import { generateInvoicePDF } from '@/lib/pdfGenerator';
// import { syncDeviceWithCloud } from '@/lib/cloudSync';
// import { calculatePayment } from '@/lib/finance';

// export default function MujahidElectronicApp() {
//   // Navigation & Theme State
//   const [darkMode, setDarkMode] = useState(true);
//   const [lang, setLang] = useState('en');
//   const [publicSection, setPublicSection] = useState('store'); // 'store' | 'track' | 'about'
//   const [selectedCategory, setSelectedCategory] = useState('ALL');
//   const [featuredIndex, setFeaturedIndex] = useState(0);
//   const [isAdmin, setIsAdmin] = useState(false);
//   const [adminTab, setAdminTab] = useState('pos');
//   const [adminNavCollapsed, setAdminNavCollapsed] = useState(true);
//   const [showLoginModal, setShowLoginModal] = useState(false);
//   const [loginEmail, setLoginEmail] = useState('');
//   const [loginPin, setLoginPin] = useState('');
//   const [loginError, setLoginError] = useState('');
//   const [isOnline, setIsOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
//   const [sendingEmail, setSendingEmail] = useState(false);
//   const [syncingCloud, setSyncingCloud] = useState(false);
//   const [lastSuccessfulSyncAt, setLastSuccessfulSyncAt] = useState('');
//   const [todayStr, setTodayStr] = useState('');
//   const [deferredPrompt, setDeferredPrompt] = useState(null);
//   const autoSyncTimer = useRef(null);
//   const syncInFlight = useRef(false);
//   const isAdminRef = useRef(false);
//   const isOnlineRef = useRef(isOnline);

//   // Public Website Customer Multi-Item Cart
//   const [publicCart, setPublicCart] = useState([]);
//   const [showPublicCartModal, setShowPublicCartModal] = useState(false);
//   const [publicCustomerName, setPublicCustomerName] = useState('');
//   const [publicCustomerPhone, setPublicCustomerPhone] = useState('');
//   const [publicCustomerAddress, setPublicCustomerAddress] = useState('');
//   const [publicOrderError, setPublicOrderError] = useState('');
//   const [publicOrderConfirmation, setPublicOrderConfirmation] = useState('');
//   const [whatsappFollowupUrl, setWhatsappFollowupUrl] = useState('');
//   const [sendingPublicOrder, setSendingPublicOrder] = useState(false);
//   const orderRequestRef = useRef(null);

//   // Database Collections
//   const [products, setProducts] = useState([]);
//   const [isCatalogReady, setIsCatalogReady] = useState(false);
//   const [catalogNotice, setCatalogNotice] = useState('');
//   const [qrs, setQrs] = useState([]);
//   const [repairs, setRepairs] = useState([]);
//   const [invoices, setInvoices] = useState([]);
//   const [khataList, setKhataList] = useState([]);
//   const [expenses, setExpenses] = useState([]);
//   const [rawMaterials, setRawMaterials] = useState([]);
//   const [orders, setOrders] = useState([]);

//   // Search & Filter States
//   const [searchQuery, setSearchQuery] = useState('');
//   const [publicTrackQuery, setPublicTrackQuery] = useState('');
//   const [publicTrackPhone, setPublicTrackPhone] = useState('');
//   const [trackingResult, setTrackingResult] = useState(null);
//   const [trackingError, setTrackingError] = useState('');
//   const [trackingBusy, setTrackingBusy] = useState(false);
//   const [warrantySearchPhone, setWarrantySearchPhone] = useState('');
//   const [isListening, setIsListening] = useState(false);
//   const [showSecretCost, setShowSecretCost] = useState(false);

//   // Admin POS Cart & Checkout States
//   const [cart, setCart] = useState([]);
//   const [custName, setCustName] = useState('');
//   const [custPhone, setCustPhone] = useState('');
//   const [custEmail, setCustEmail] = useState('');
//   const [extraDiscount, setExtraDiscount] = useState(0);
//   const [paidAmountInput, setPaidAmountInput] = useState('');
//   const [cashPaidInput, setCashPaidInput] = useState('');
//   const [upiPaidInput, setUpiPaidInput] = useState('');
//   const [otherPaidInput, setOtherPaidInput] = useState('');
//   const [paymentMode, setPaymentMode] = useState('UPI');
//   const [selectedQrId, setSelectedQrId] = useState(1);

//   // Forms
//   const [newProd, setNewProd] = useState({
//     name: '', hi: '', ur: '', category: 'Portable PA & Mics', keywords: '',
//     displayPrice: '', minPrice: '', costPrice: '', stock: '',
//     warranty: '6 Months Warranty', isLegacyStock: false, arrivalDate: '', image: ''
//   });
//   const [newQr, setNewQr] = useState({ name: '', upiId: '', customQrImage: '' });
//   const [newRepair, setNewRepair] = useState({
//     customerName: '',
//     customerPhone: '',
//     customerEmail: '',
//     itemName: '',
//     estimatedCost: '',
//     advancePaid: ''
//   });
//   const [newExpense, setNewExpense] = useState({ title: '', amount: '', category: 'Shop Kharcha' });
//   const [newRaw, setNewRaw] = useState({ name: '', stock: '', unitCost: '', qtyPerKit: '1' });

//   const refreshAllData = useCallback(async () => {
//     if (!isAdminRef.current) return;
//     const [p, q, r, inv, kh, exp, raw, ord] = await Promise.all([
//       db.products.toArray(),
//       db.qrs.toArray(),
//       db.repairs.reverse().toArray(),
//       db.invoices.reverse().toArray(),
//       db.khata.reverse().toArray(),
//       db.expenses.reverse().toArray(),
//       db.rawMaterials.toArray(),
//       db.orders.reverse().toArray()
//     ]);
//     setProducts(p);
//     setQrs(q);
//     setRepairs(r);
//     setInvoices(inv);
//     setKhataList(kh);
//     setExpenses(exp);
//     setRawMaterials(raw);
//     setOrders(ord);
//     if (q.length > 0 && !selectedQrId) setSelectedQrId(q[0].id);
//   }, [selectedQrId]);

//   const refreshPublicCatalog = useCallback(async () => {
//     const cacheKey = 'meg_public_catalog_v1';
//     let fallbackProducts = PUBLIC_INITIAL_PRODUCTS;
//     try {
//       const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
//       if (Array.isArray(cached)) fallbackProducts = cached;
//     } catch {
//       localStorage.removeItem(cacheKey);
//     }

//     try {
//       const response = await fetch('/api/catalog', { cache: 'no-store' });
//       if (!response.ok) throw new Error('The shared catalog is unavailable.');
//       const payload = await response.json();
//       if (!Array.isArray(payload.products)) throw new Error('The catalog response is invalid.');
//       const safeProducts = payload.products.map((product) => ({
//         id: Number(product.id),
//         slug: String(product.slug || product.id),
//         name: String(product.name || 'Product'),
//         hi: typeof product.hi === 'string' ? product.hi : '',
//         ur: typeof product.ur === 'string' ? product.ur : '',
//         category: String(product.category || 'Other'),
//         keywords: typeof product.keywords === 'string' ? product.keywords : '',
//         displayPrice: Number(product.displayPrice) || 0,
//         warranty: String(product.warranty || 'Ask the shop'),
//         available: product.available === true,
//         image: typeof product.image === 'string' ? product.image : '/product-placeholder.svg'
//       })).filter((product) => Number.isSafeInteger(product.id) && product.id > 0);
//       const keepLocalStoreEmpty = payload.source === 'starter-catalog' && localStorage.getItem('meg_clean_slate') === 'true';
//       setProducts(keepLocalStoreEmpty ? [] : safeProducts);
//       setCatalogNotice(payload.source === 'starter-catalog' ? 'Availability will be confirmed by the shop.' : '');
//       try {
//         localStorage.setItem(cacheKey, JSON.stringify(keepLocalStoreEmpty ? [] : safeProducts));
//       } catch {
//         // Storage may be full or unavailable; the in-memory catalog still works.
//       }
//       return;
//     } catch (error) {
//       const keepLocalStoreEmpty = localStorage.getItem('meg_clean_slate') === 'true';
//       setProducts(keepLocalStoreEmpty ? [] : fallbackProducts);
//       setCatalogNotice(keepLocalStoreEmpty ? '' : 'Showing saved catalog details. Availability will be confirmed by the shop.');
//     }
//   }, []);

//   const ensureAdminDefaults = useCallback(async () => {
//     if (localStorage.getItem('meg_clean_slate') === 'true') return;
//     const response = await fetch('/api/admin/bootstrap', { cache: 'no-store' });
//     if (!response.ok) throw new Error('Could not load protected shop data. Please sign in again.');
//     const defaults = await response.json();
//     if (!Array.isArray(defaults.products) || !Array.isArray(defaults.qrs) || !Array.isArray(defaults.rawMaterials)) {
//       throw new Error('The protected shop-data response is invalid.');
//     }

//     await db.transaction('rw', db.products, db.qrs, db.rawMaterials, async () => {
//       const currentProducts = await db.products.toArray();
//       const currentById = new Map(currentProducts.map((product) => [Number(product.id), product]));
//       const defaultIds = new Set(defaults.products.map((product) => Number(product.id)));
//       const mergedDefaults = defaults.products.map((seed) => {
//         const current = currentById.get(Number(seed.id));
//         if (!current || current.name !== seed.name) return seed;
//         const { available: _available, ...currentRecord } = current;
//         const trustedImage = typeof current.image === 'string' &&
//           (current.image.startsWith('data:image/') || current.image.startsWith('/images/'));
//         return {
//           ...seed,
//           ...currentRecord,
//           costPrice: current.costPrice ?? seed.costPrice,
//           minPrice: current.minPrice ?? seed.minPrice,
//           stock: current.stock ?? seed.stock,
//           arrivalDate: current.arrivalDate ?? seed.arrivalDate,
//           isLegacyStock: current.isLegacyStock ?? seed.isLegacyStock,
//           image: trustedImage ? current.image : seed.image
//         };
//       });
//       const customProducts = currentProducts.filter((product) => !defaultIds.has(Number(product.id)));
//       await db.products.bulkPut([...mergedDefaults, ...customProducts]);
//       if ((await db.qrs.count()) === 0) await db.qrs.bulkPut(defaults.qrs);
//       if ((await db.rawMaterials.count()) === 0) await db.rawMaterials.bulkPut(defaults.rawMaterials);
//     });
//   }, []);

//   const runCloudSync = useCallback(async ({ notify = false } = {}) => {
//     if (syncInFlight.current || !isAdminRef.current || !isOnlineRef.current) return { success: false };
//     syncInFlight.current = true;
//     setSyncingCloud(true);
//     try {
//       const result = await syncDeviceWithCloud();
//       if (result.success) {
//         await refreshAllData();
//         const syncedAt = result.syncedAt || new Date().toISOString();
//         setLastSuccessfulSyncAt(syncedAt);
//         try {
//           localStorage.setItem('meg_last_successful_sync_at', syncedAt);
//         } catch {
//           // Sync state remains visible in memory if local storage is unavailable.
//         }
//       }
//       if (notify) alert(result.message);
//       return result;
//     } finally {
//       syncInFlight.current = false;
//       setSyncingCloud(false);
//     }
//   }, [refreshAllData]);

//   const scheduleAutoSync = useCallback(() => {
//     if (!isAdminRef.current || !isOnlineRef.current || syncInFlight.current) return;
//     window.clearTimeout(autoSyncTimer.current);
//     autoSyncTimer.current = window.setTimeout(() => {
//       runCloudSync();
//     }, 1200);
//   }, [runCloudSync]);

//   // Client Initialization + Offline Service Worker + Install App Prompt
//   useEffect(() => {
//     const todayTimer = window.setTimeout(() => setTodayStr(new Date().toISOString().slice(0, 10)), 0);

//     const setup = async () => {
//       try {
//         await initDatabase();
//         const response = await fetch('/api/auth/session', { cache: 'no-store' });
//         const session = await response.json();
//         const authenticated = response.ok && session.authenticated === true;
//         isAdminRef.current = authenticated;
//         setIsAdmin(authenticated);

//         if (authenticated) {
//           try {
//             setLastSuccessfulSyncAt(localStorage.getItem('meg_last_successful_sync_at') || '');
//           } catch {
//             setLastSuccessfulSyncAt('');
//           }
//           try {
//             await ensureAdminDefaults();
//           } catch (error) {
//             console.error('Protected shop data could not be initialized:', error);
//           }
//           await refreshAllData();
//           scheduleAutoSync();
//         } else {
//           await refreshPublicCatalog();
//         }
//       } catch (error) {
//         console.error('Shop data could not be loaded:', error);
//         isAdminRef.current = false;
//         setIsAdmin(false);
//         await refreshPublicCatalog();
//       } finally {
//         setIsCatalogReady(true);
//       }
//     };
//     setup();

//     // Register Offline Service Worker
//     if ('serviceWorker' in navigator) {
//       navigator.serviceWorker.register('/sw.js').catch(() => {});
//     }

//     // Listen for Windows / Android PWA Install Prompt
//     const handleBeforeInstallPrompt = (e) => {
//       e.preventDefault();
//       setDeferredPrompt(e);
//     };
//     window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

//     const handleOnline = () => {
//       isOnlineRef.current = true;
//       setIsOnline(true);
//       scheduleAutoSync();
//     };
//     const handleOffline = () => {
//       isOnlineRef.current = false;
//       setIsOnline(false);
//     };
//     const handleFocus = () => scheduleAutoSync();
//     window.addEventListener('online', handleOnline);
//     window.addEventListener('offline', handleOffline);
//     window.addEventListener('focus', handleFocus);

//     return () => {
//       window.clearTimeout(todayTimer);
//       window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
//       window.removeEventListener('online', handleOnline);
//       window.removeEventListener('offline', handleOffline);
//       window.removeEventListener('focus', handleFocus);
//       window.clearTimeout(autoSyncTimer.current);
//     };
//   }, [ensureAdminDefaults, refreshAllData, refreshPublicCatalog, scheduleAutoSync]);

//   useEffect(() => {
//     isAdminRef.current = isAdmin;
//     if (!isAdmin) return undefined;
//     scheduleAutoSync();
//     const interval = window.setInterval(scheduleAutoSync, 15000);
//     return () => window.clearInterval(interval);
//   }, [isAdmin, scheduleAutoSync]);

//   useEffect(() => {
//     const root = document.documentElement;
//     if (darkMode) root.classList.add('dark');
//     else root.classList.remove('dark');
//   }, [darkMode]);

//   // Install App on Windows / Android / iOS
//   const handleInstallApp = async () => {
//     if (deferredPrompt) {
//       deferredPrompt.prompt();
//       await deferredPrompt.userChoice;
//       setDeferredPrompt(null);
//     } else {
//       alert(
//         '📲 To Install Mujahid Electronic Goods App:\n\n' +
//         '• On Windows Laptop (Chrome/Edge): Click the Install icon in the right side of the address bar.\n' +
//         '• On Android Chrome: Tap ⋮ (Menu) -> "Add to Home screen / Install app".\n' +
//         '• On iPhone (Safari): Tap Share -> "Add to Home Screen".'
//       );
//     }
//   };

//   // Cloud Sync Trigger
//   const handleCloudSync = async () => {
//     await runCloudSync({ notify: true });
//   };

//   const selectAdminTab = (tab) => {
//     setAdminTab(tab);
//     setAdminNavCollapsed(true);
//     scheduleAutoSync();
//   };

//   // ================= CATEGORIES & 2-3 CHAR FUZZY SEARCH =================
//   const categories = useMemo(() => {
//     const unique = Array.from(new Set(products.map(p => p.category).filter(Boolean)));
//     return ['ALL', ...unique];
//   }, [products]);

//   const filteredProducts = useMemo(() => {
//     const baseList = isAdmin || selectedCategory === 'ALL'
//       ? products
//       : products.filter(p => p.category === selectedCategory);
//     return searchProducts(baseList, searchQuery);
//   }, [products, searchQuery, selectedCategory, isAdmin]);

//   const featuredProducts = useMemo(
//     () => products.filter(product => product.image).slice(0, 6),
//     [products]
//   );
//   const activeFeaturedProduct = featuredProducts.length
//     ? featuredProducts[featuredIndex % featuredProducts.length]
//     : null;

//   useEffect(() => {
//     if (featuredProducts.length < 2) return undefined;
//     const carouselTimer = window.setInterval(() => {
//       setFeaturedIndex(index => (index + 1) % featuredProducts.length);
//     }, 5000);
//     return () => window.clearInterval(carouselTimer);
//   }, [featuredProducts.length]);

//   // ================= VOICE SEARCH =================
//   const handleVoiceSearch = () => {
//     const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
//     if (!SpeechRecognition) return alert('Use Chrome or Edge on Windows/Android for Voice Search!');
//     const recognition = new SpeechRecognition();
//     recognition.lang = lang === 'hi' ? 'hi-IN' : lang === 'ur' ? 'ur-IN' : 'en-IN';
//     setIsListening(true);
//     recognition.start();
//     recognition.onresult = (event) => {
//       setSearchQuery(event.results[0][0].transcript);
//       setIsListening(false);
//     };
//     recognition.onerror = () => setIsListening(false);
//     recognition.onend = () => setIsListening(false);
//   };

//   // ================= PUBLIC CUSTOMER MULTI-ITEM CART =================
//   const addToPublicCart = (prod) => {
//     if (prod.available === false) {
//       alert(`"${prod.name}" is currently unavailable. Please contact us for availability.`);
//       return;
//     }
//     setPublicOrderError('');
//     setPublicOrderConfirmation('');
//     setWhatsappFollowupUrl('');
//     setPublicCart(prev => {
//       const exists = prev.find(i => i.id === prod.id);
//       const requestedQty = (exists?.qty || 0) + 1;
//       if (exists) return prev.map(i => i.id === prod.id ? { ...i, qty: requestedQty } : i);
//       return [...prev, { ...prod, qty: 1 }];
//     });
//   };

//   const publicCartTotal = publicCart.reduce((sum, i) => sum + i.qty * i.displayPrice, 0);

//   const handlePublicBuyNow = (prod) => {
//     if (prod.available === false) {
//       alert(`"${prod.name}" is currently unavailable. Please contact us for availability.`);
//       return;
//     }
//     const message = `Salam! I would like to ask about *${prod.name}* (listed price: ₹${prod.displayPrice}). Please confirm availability.`;
//     window.open(`https://wa.me/${SHOP_CONFIG.primaryWhatsApp}?text=${encodeURIComponent(message)}`, '_blank');
//   };

//   const sendPublicCartToWhatsApp = async () => {
//     setPublicOrderError('');
//     setPublicOrderConfirmation('');
//     setWhatsappFollowupUrl('');
//     if (publicCart.length === 0) return;
//     const customerName = publicCustomerName.trim();
//     const customerPhone = publicCustomerPhone.replace(/\D/g, '').slice(-10);
//     if (!customerName || customerPhone.length !== 10) {
//       setPublicOrderError('Enter your name and a valid 10-digit mobile number.');
//       return;
//     }

//     const requestBody = {
//       customerName,
//       customerPhone,
//       address: publicCustomerAddress.trim(),
//       items: publicCart.map(({ id, qty }) => ({ id, qty }))
//     };
//     const fingerprint = JSON.stringify(requestBody);
//     if (!orderRequestRef.current || orderRequestRef.current.fingerprint !== fingerprint) {
//       const randomBytes = new Uint8Array(16);
//       window.crypto.getRandomValues(randomBytes);
//       orderRequestRef.current = {
//         fingerprint,
//         idempotencyKey: Array.from(randomBytes, byte => byte.toString(16).padStart(2, '0')).join('')
//       };
//     }

//     const whatsappWindow = window.open('about:blank', '_blank');
//     if (whatsappWindow) whatsappWindow.opener = null;
//     setSendingPublicOrder(true);
//     try {
//       const response = await fetch('/api/orders', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ ...requestBody, idempotencyKey: orderRequestRef.current.idempotencyKey })
//       });
//       const result = await response.json().catch(() => ({}));
//       if (!response.ok || !result.success) {
//         throw new Error(result.message || 'The order request could not be saved. Your cart is still here.');
//       }

//       let message = `Assalamu Alaikum ${SHOP_CONFIG.name} (${SHOP_CONFIG.brand}).\n`;
//       message += `Order request: ${result.orderNo}\n`;
//       message += 'Please confirm availability and delivery. This is not a payment or confirmed sale.\n';
//       message += '--------------------------------\n';
//       (result.items || []).forEach((item, index) => {
//         message += `${index + 1}. ${item.name} (${item.qty} x ₹${item.displayPrice}) = ₹${item.qty * item.displayPrice}\n`;
//       });
//       message += `--------------------------------\nEstimated total: ₹${result.total}\n`;
//       message += `Name: ${customerName}\nMobile: ${customerPhone}\n`;
//       if (requestBody.address) message += `Note: ${requestBody.address}\n`;
//       const whatsappUrl = `https://wa.me/${SHOP_CONFIG.primaryWhatsApp}?text=${encodeURIComponent(message)}`;

//       setPublicOrderConfirmation(`Request ${result.orderNo} was saved. The shop must confirm availability and delivery.`);
//       setWhatsappFollowupUrl(whatsappUrl);
//       setPublicCart([]);
//       setPublicCustomerName('');
//       setPublicCustomerPhone('');
//       setPublicCustomerAddress('');
//       orderRequestRef.current = null;
//       if (whatsappWindow) whatsappWindow.location.href = whatsappUrl;
//     } catch (error) {
//       if (whatsappWindow) whatsappWindow.close();
//       setPublicOrderError(error instanceof Error ? error.message : 'The order request could not be saved. Your cart is still here.');
//     } finally {
//       setSendingPublicOrder(false);
//     }
//   };

//   const handlePublicTrack = async (event) => {
//     event.preventDefault();
//     setTrackingError('');
//     setTrackingResult(null);
//     const reference = publicTrackQuery.trim().toUpperCase();
//     const phone = publicTrackPhone.replace(/\D/g, '').slice(-10);
//     if (!reference || phone.length !== 10) {
//       setTrackingError('Enter the reference and a valid 10-digit mobile number.');
//       return;
//     }

//     setTrackingBusy(true);
//     try {
//       const response = await fetch('/api/track', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ reference, phone })
//       });
//       const result = await response.json().catch(() => ({}));
//       if (!response.ok || !result.success) throw new Error(result.message || 'Tracking is temporarily unavailable.');
//       setTrackingResult(result);
//     } catch (error) {
//       setTrackingError(error instanceof Error ? error.message : 'Tracking is temporarily unavailable.');
//     } finally {
//       setTrackingBusy(false);
//     }
//   };

//   // ================= IMAGE & INLINE STOCK HANDLERS =================
//   const fileToBase64 = (file) =>
//     new Promise((resolve, reject) => {
//       const reader = new FileReader();
//       reader.onload = () => resolve(reader.result);
//       reader.onerror = err => reject(err);
//       reader.readAsDataURL(file);
//     });

//   const fileToOptimizedProductImage = async (file) => {
//     if (!file.type.startsWith('image/') || file.size > 15 * 1024 * 1024) {
//       throw new Error('Choose an image smaller than 15 MB.');
//     }
//     const bitmap = await createImageBitmap(file);
//     try {
//       const maxEdge = 1200;
//       const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
//       const canvas = document.createElement('canvas');
//       canvas.width = Math.max(1, Math.round(bitmap.width * scale));
//       canvas.height = Math.max(1, Math.round(bitmap.height * scale));
//       const context = canvas.getContext('2d');
//       if (!context) throw new Error('Image editor is unavailable in this browser.');
//       context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

//       const toWebp = (quality) => new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
//       let blob = await toWebp(0.8);
//       if (!blob || blob.type !== 'image/webp') throw new Error('This browser cannot encode optimized product photos.');
//       if (blob.size > 220 * 1024) {
//         const reducedCanvas = document.createElement('canvas');
//         reducedCanvas.width = Math.max(1, Math.round(canvas.width * 0.75));
//         reducedCanvas.height = Math.max(1, Math.round(canvas.height * 0.75));
//         const reducedContext = reducedCanvas.getContext('2d');
//         if (!reducedContext) throw new Error('Image editor is unavailable in this browser.');
//         reducedContext.drawImage(canvas, 0, 0, reducedCanvas.width, reducedCanvas.height);
//         blob = await new Promise((resolve) => reducedCanvas.toBlob(resolve, 'image/webp', 0.68));
//       }
//       if (!blob || blob.size > 220 * 1024) throw new Error('This photo is still too large after compression. Choose a smaller image.');
//       return await fileToBase64(blob);
//     } finally {
//       bitmap.close();
//     }
//   };

//   const handleUpdateProductImage = async (productId, event) => {
//     const file = event.target.files?.[0];
//     if (!file) return;
//     try {
//       const image = await fileToOptimizedProductImage(file);
//       await db.products.update(productId, { image, updatedAt: new Date().toISOString(), syncStatus: 'PENDING_SYNC' });
//       await refreshAllData();
//     } catch (error) {
//       alert(error instanceof Error ? error.message : 'The product photo could not be saved.');
//     } finally {
//       event.target.value = '';
//     }
//   };

//   const handleQuickStockAdjust = async (prod, delta) => {
//     const nextStock = Math.max(0, (Number(prod.stock) || 0) + delta);
//     const now = new Date().toISOString();
//     await db.transaction('rw', db.products, db.stockMovements, db.auditLogs, async () => {
//       await db.products.update(prod.id, { stock: nextStock, updatedAt: now });
//       await db.stockMovements.add({
//         productId: prod.id,
//         type: 'ADJUSTMENT',
//         quantity: nextStock - (Number(prod.stock) || 0),
//         previousStock: Number(prod.stock) || 0,
//         newStock: nextStock,
//         createdAt: now,
//         syncStatus: 'PENDING_SYNC'
//       });
//       await db.auditLogs.add({
//         action: 'ADJUST_STOCK',
//         entityType: 'product',
//         entityId: prod.id,
//         createdAt: now,
//         syncStatus: 'PENDING_SYNC'
//       });
//     });
//     await refreshAllData();
//   };

//   const handleEditProductPrice = async (prod) => {
//     const newFixed = prompt(`Enter new Fixed Selling Price for "${prod.name}":`, prod.displayPrice);
//     if (newFixed === null) return;
//     const newCost = prompt(`Enter Secret Cost Price for "${prod.name}":`, prod.costPrice);
//     await db.products.update(prod.id, {
//       displayPrice: Number(newFixed) || prod.displayPrice,
//       costPrice: newCost !== null ? Number(newCost) : prod.costPrice,
//       updatedAt: new Date().toISOString()
//     });
//     await refreshAllData();
//   };

//   const handleDeleteSingleProduct = async (prod) => {
//     if (!confirm(`Delete "${prod.name}" from stock?`)) return;
//     await db.products.delete(prod.id);
//     await refreshAllData();
//   };

//   // ================= RAW MATERIALS & KIT ASSEMBLY HANDLERS =================
//   const handleAddRawMaterial = async (e) => {
//     e.preventDefault();
//     if (!newRaw.name) return alert('Enter Raw Material / Spare Part Name!');
//     await db.rawMaterials.add({
//       name: newRaw.name,
//       stock: Number(newRaw.stock) || 0,
//       unitCost: Number(newRaw.unitCost) || 0,
//       qtyPerKit: Number(newRaw.qtyPerKit) || 1,
//       updatedAt: new Date().toISOString()
//     });
//     setNewRaw({ name: '', stock: '', unitCost: '', qtyPerKit: '1' });
//     await refreshAllData();
//   };

//   const handleAssembleDawatKit = async () => {
//     const kitsToBuild = Number(prompt('How many complete "Dawat Mic Sets" do you want to assemble from raw materials?', '1')) || 0;
//     if (kitsToBuild <= 0) return;

//     // Check if enough raw materials exist
//     for (const rm of rawMaterials) {
//       const needed = (rm.qtyPerKit || 1) * kitsToBuild;
//       if (rm.stock < needed) {
//         return alert(`Not enough "${rm.name}" in stock! Needed: ${needed}, Available: ${rm.stock}`);
//       }
//     }

//     // Deduct raw materials
//     for (const rm of rawMaterials) {
//       const needed = (rm.qtyPerKit || 1) * kitsToBuild;
//       await db.rawMaterials.update(rm.id, { stock: rm.stock - needed, updatedAt: new Date().toISOString() });
//     }

//     // Add to Dawat Mic Complete Set finished stock
//     const dawatProd = products.find(p => p.name.toLowerCase().includes('dawat mic'));
//     if (dawatProd) {
//       await db.products.update(dawatProd.id, {
//         stock: (Number(dawatProd.stock) || 0) + kitsToBuild,
//         arrivalDate: `Assembled on ${new Date().toLocaleString('en-IN')}`,
//         updatedAt: new Date().toISOString()
//       });
//     }

//     await refreshAllData();
//     alert(`✅ Assembled ${kitsToBuild} Dawat Mic Set(s)! Raw materials deducted and finished goods stock increased.`);
//   };

//   // ================= ADMIN LOGIN =================
//   const handleAdminLogin = async (e) => {
//     e.preventDefault();
//     setLoginError('');
//     try {
//       const response = await fetch('/api/auth/login', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ email: loginEmail, password: loginPin })
//       });
//       const result = await response.json();
//       if (!response.ok) {
//         setLoginError(result.message || 'Unable to sign in.');
//         return;
//       }
//       isAdminRef.current = true;
//       setIsAdmin(true);
//       try {
//         await ensureAdminDefaults();
//         await refreshAllData();
//         scheduleAutoSync();
//       } catch (error) {
//         setLoginError(error.message || 'Shop data could not be loaded.');
//         isAdminRef.current = false;
//         setIsAdmin(false);
//         await fetch('/api/auth/logout', { method: 'POST' });
//         return;
//       }
//       setShowLoginModal(false);
//       setLoginPin('');
//     } catch {
//       setLoginError('Unable to reach the authentication service.');
//     }
//   };

//   const handleAdminLogout = async () => {
//     try {
//       await fetch('/api/auth/logout', { method: 'POST' });
//     } finally {
//       isAdminRef.current = false;
//       setInvoices([]);
//       setKhataList([]);
//       setRepairs([]);
//       setExpenses([]);
//       setRawMaterials([]);
//       setOrders([]);
//       setQrs([]);
//       setCart([]);
//       setShowSecretCost(false);
//       setIsAdmin(false);
//       setPublicSection('store');
//       await refreshPublicCatalog();
//     }
//   };

//   // ================= POS CART & UDHAAR CALCULATIONS =================
//   const addToCart = (prod) => {
//     setCart(prev => {
//       const exists = prev.find(item => item.id === prod.id);
//       if (exists) {
//         return prev.map(item => item.id === prod.id ? { ...item, qty: item.qty + 1 } : item);
//       }
//       return [...prev, { ...prod, qty: 1, negotiatedPrice: prod.displayPrice }];
//     });
//   };

//   const updateCartItem = (id, field, val) => {
//     setCart(prev =>
//       prev.map(item => {
//         if (item.id !== id) return item;
//         if (field === 'qty') return { ...item, qty: Math.max(1, Number(val) || 1) };
//         if (field === 'negotiatedPrice') return { ...item, negotiatedPrice: Math.max(0, Number(val) || 0) };
//         return item;
//       })
//     );
//   };

//   const removeFromCart = (id) => setCart(prev => prev.filter(i => i.id !== id));

//   const fixedSubtotal = cart.reduce((sum, i) => sum + i.qty * i.displayPrice, 0);
//   const negotiatedSubtotal = cart.reduce((sum, i) => sum + i.qty * i.negotiatedPrice, 0);
//   const totalSecretCost = cart.reduce((sum, i) => sum + i.qty * (i.costPrice || 0), 0);
//   const finalPayable = Math.max(0, negotiatedSubtotal - (Number(extraDiscount) || 0));
//   const estimatedBillProfit = finalPayable - totalSecretCost;

//   const { paymentBreakdown, paidAmount, udhaarAmount } = calculatePayment({
//     finalPayable,
//     paymentMode,
//     paidAmountInput,
//     cashPaidInput,
//     upiPaidInput,
//     otherPaidInput
//   });

//   const activeQr = qrs.find(q => Number(q.id) === Number(selectedQrId)) || qrs[0] || {
//     name: 'Mujahid Electronic Goods',
//     upiId: '9625035483@ybl',
//     customQrImage: ''
//   };

//   const dynamicQrUrl = activeQr.customQrImage
//     ? activeQr.customQrImage
//     : `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
//         `upi://pay?pa=${activeQr.upiId}&pn=${encodeURIComponent(activeQr.name)}&am=${paidAmount > 0 ? paidAmount : finalPayable}&cu=INR`
//       )}`;

//   // ================= SAVE INVOICE + KHATA LEDGER =================
//   // ================= SAVE INVOICE + KHATA LEDGER (WITH SAFE ERROR HANDLING & AUTO-SYNC) =================
//   const saveInvoiceToDb = async () => {
//     if (cart.length === 0) {
//       alert('Add at least 1 product to the bill first!');
//       return null;
//     }
//     if (udhaarAmount > 0 && !/^\d{10,13}$/.test(String(custPhone).replace(/\D/g, ''))) {
//       alert('Enter a valid customer mobile number before adding a balance to Udhaar.');
//       return null;
//     }
//     const now = new Date();
//     const invoiceNo = `MEG-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${now.getTime().toString().slice(-6)}-${Math.floor(Math.random() * 100).toString().padStart(2, '0')}`;
//     const createdAt = now.toLocaleString('en-IN');
//     const dateOnly = now.toLocaleDateString('en-IN');
//     const dateKey = now.toISOString().slice(0, 10);
//     const updatedAt = now.toISOString();

//     const invoiceData = {
//       invoiceNo,
//       customerName: custName || 'Walk-in Customer',
//       customerPhone: String(custPhone || '').replace(/\D/g, ''),
//       customerEmail: String(custEmail || '').trim(),
//       items: cart,
//       fixedSubtotal,
//       negotiatedSubtotal,
//       extraDiscount: Number(extraDiscount) || 0,
//       finalPayable,
//       paidAmount,
//       udhaarAmount,
//       secretProfit: estimatedBillProfit,
//       paymentMode: udhaarAmount > 0 && paidAmount === 0 ? 'UDHAAR' : paymentMode,
//       paymentBreakdown,
//       qrUsed: activeQr.name,
//       upiIdUsed: activeQr.upiId,
//       createdAt,
//       createdAtIso: now.toISOString(),
//       dateOnly,
//       dateKey,
//       updatedAt,
//       syncStatus: 'PENDING_SYNC'
//     };

//     try {
//       await db.transaction(
//         'rw',
//         db.invoices,
//         db.products,
//         db.khata,
//         db.khataTransactions,
//         db.stockMovements,
//         db.auditLogs,
//         async () => {
//           await db.invoices.add(invoiceData);

//           for (const item of cart) {
//             const currentProd = await db.products.get(item.id);
//             if (!currentProd) throw new Error(`Product "${item.name}" is no longer available.`);
//             const availableStock = Number(currentProd.stock) || 0;
//             if (item.qty > availableStock) {
//               throw new Error(`Only ${availableStock} unit(s) of "${item.name}" remain in stock.`);
//             }
//             const newStock = availableStock - item.qty;
//             await db.products.update(item.id, { stock: newStock, updatedAt });
//             await db.stockMovements.add({
//               productId: item.id,
//               type: 'SALE',
//               quantity: -item.qty,
//               previousStock: availableStock,
//               newStock,
//               referenceId: invoiceNo,
//               createdAt: updatedAt,
//               syncStatus: 'PENDING_SYNC'
//             });
//           }

//           if (udhaarAmount > 0) {
//             const cleanPhone = String(custPhone || '').replace(/\D/g, '');
//             const existingKhata = await db.khata.where('customerPhone').equals(cleanPhone).first();
//             if (existingKhata) {
//               await db.khata.update(existingKhata.id, {
//                 customerName: custName || existingKhata.customerName,
//                 totalUdhaar: (existingKhata.totalUdhaar || 0) + udhaarAmount,
//                 updatedAt
//               });
//             } else {
//               await db.khata.add({
//                 customerName: custName || 'Customer',
//                 customerPhone: cleanPhone,
//                 customerEmail: String(custEmail || '').trim(),
//                 totalUdhaar: udhaarAmount,
//                 updatedAt
//               });
//             }
//             await db.khataTransactions.add({
//               customerPhone: cleanPhone,
//               customerName: custName || 'Customer',
//               type: 'CREDIT',
//               amount: udhaarAmount,
//               invoiceNo,
//               createdAt: updatedAt,
//               syncStatus: 'PENDING_SYNC'
//             });
//           }

//           await db.auditLogs.add({
//             action: 'CREATE',
//             entityType: 'invoice',
//             entityId: invoiceNo,
//             createdAt: updatedAt,
//             syncStatus: 'PENDING_SYNC'
//           });
//         }
//       );

//       await refreshAllData();
//       scheduleAutoSync();
//       return invoiceData;
//     } catch (err) {
//       alert(`⚠️ Cannot complete bill: ${err.message}`);
//       return null;
//     }
//   };

//   const resetCartAfterSale = () => {
//     setCart([]);
//     setExtraDiscount(0);
//     setPaidAmountInput('');
//     setCashPaidInput('');
//     setUpiPaidInput('');
//     setOtherPaidInput('');
//   };

//   const buildBillText = (inv) => {
//     let text = `*${SHOP_CONFIG.name} (${SHOP_CONFIG.brand})*\n`;
//     text += `${SHOP_CONFIG.address}\n`;
//     text += `Phone: ${SHOP_CONFIG.phones.join(', ')}\n`;
//     text += `--------------------------------\n`;
//     text += `Bill No: *${inv.invoiceNo}* | Date: ${inv.createdAt}\n`;
//     text += `Customer: ${inv.customerName} (${inv.customerPhone})\n`;
//     text += `--------------------------------\n`;
//     inv.items.forEach((item, idx) => {
//       text += `${idx + 1}. *${item.name}* (${item.warranty || 'Standard'})\n   ${item.qty} x ₹${item.negotiatedPrice} = *₹${item.qty * item.negotiatedPrice}*\n`;
//     });
//     text += `--------------------------------\n`;
//     text += `*FINAL BILL: ₹${inv.finalPayable}*\n`;
//     text += `Paid Now: *₹${inv.paidAmount}* (${inv.paymentMode})\n`;
//     if (inv.udhaarAmount > 0) {
//       text += `*BALANCE UDHAAR (DUE): ₹${inv.udhaarAmount}*\n`;
//     }
//     text += `Pay via UPI: *${inv.upiIdUsed}* (${inv.qrUsed})\n`;
//     text += `Thank you for shopping at Mujahid Electronic Goods!`;
//     return text;
//   };

//   const handleSaveAndWhatsApp = async () => {
//     if (!String(custPhone || '').replace(/\D/g, '')) {
//       alert('Enter the customer mobile number before sharing the bill.');
//       return;
//     }
//     const inv = await saveInvoiceToDb();
//     if (!inv) return;
//     const msg = buildBillText(inv);
//     const cleanPhone = String(custPhone || '').replace(/\D/g, '').slice(-10);
//     window.open(`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
//     resetCartAfterSale();
//   };

//   const handleSaveAndEmail = async () => {
//     if (!String(custEmail || '').trim()) {
//       alert('Enter the customer email address before sending the bill.');
//       return;
//     }
//     const inv = await saveInvoiceToDb();
//     if (!inv) return;
//     setSendingEmail(true);
//     try {
//       const res = await fetch('/api/send-bill', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ invoice: inv })
//       });
//       const data = await res.json();
//       if (data.success) {
//         alert(`Bill ${inv.invoiceNo} emailed to ${inv.customerEmail}.`);
//       } else {
//         const msg = buildBillText(inv).replace(/\*/g, '');
//         const subject = `Cash Memo ${inv.invoiceNo} - ${SHOP_CONFIG.name}`;
//         window.open(
//           `mailto:${inv.customerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`,
//           '_self'
//         );
//       }
//     } catch (err) {
//       const msg = buildBillText(inv).replace(/\*/g, '');
//       window.open(`mailto:${inv.customerEmail}?subject=Bill ${inv.invoiceNo}&body=${encodeURIComponent(msg)}`, '_self');
//     } finally {
//       setSendingEmail(false);
//       resetCartAfterSale();
//     }
//   };

//   const handleSaveAndPDF = async () => {
//     const inv = await saveInvoiceToDb();
//     if (!inv) return;
//     generateInvoicePDF(inv);
//     resetCartAfterSale();
//   };

//   // ================= KHATA & EXPENSES HANDLERS =================
//   const handleSettleKhata = async (khataItem) => {
//     const amountStr = prompt(`Enter amount received from ${khataItem.customerName} (Due: ₹${khataItem.totalUdhaar}):`, khataItem.totalUdhaar);
//     if (!amountStr) return;
//     const received = Number(amountStr) || 0;
//     if (received <= 0) return alert('Enter an amount greater than zero.');
//     const newBalance = Math.max(0, khataItem.totalUdhaar - received);
//     const now = new Date();
//     await db.transaction('rw', db.khata, db.khataTransactions, async () => {
//       if (newBalance === 0) {
//         await db.khata.delete(khataItem.id);
//       } else {
//         await db.khata.update(khataItem.id, {
//           totalUdhaar: newBalance,
//           updatedAt: now.toISOString()
//         });
//       }
//       await db.khataTransactions.add({
//         customerPhone: khataItem.customerPhone,
//         customerName: khataItem.customerName,
//         type: 'PAYMENT',
//         amount: Math.min(received, khataItem.totalUdhaar),
//         paymentMode: 'CASH_OR_UPI',
//         createdAt: now.toISOString(),
//         syncStatus: 'PENDING_SYNC'
//       });
//     });
//     await refreshAllData();
//   };

//   const handleAddExpense = async (e) => {
//     e.preventDefault();
//     if (!newExpense.title || !newExpense.amount) return alert('Enter Expense Reason & Amount!');
//     const now = new Date();
//     await db.expenses.add({
//       title: newExpense.title,
//       amount: Number(newExpense.amount) || 0,
//       category: newExpense.category,
//       dateOnly: now.toLocaleDateString('en-IN'),
//       dateKey: now.toISOString().slice(0, 10),
//       createdAt: now.toLocaleString('en-IN'),
//       createdAtIso: now.toISOString(),
//       updatedAt: now.toISOString(),
//       syncStatus: 'PENDING_SYNC'
//     });
//     setNewExpense({ title: '', amount: '', category: 'Shop Kharcha' });
//     await refreshAllData();
//   };

//   // ================= DAILY GALLA & PROFIT CALCULATIONS =================
//   const [todayYear, todayMonth, todayDay] = todayStr.split('-');
//   const todayDisplayStr = todayYear ? `${todayDay}/${todayMonth}/${todayYear}` : '';
//   const todayInvoices = invoices.filter(inv => todayStr && (inv.dateKey === todayStr || inv.dateOnly === todayDisplayStr));
//   const todayExpensesList = expenses.filter(exp => todayStr && (exp.dateKey === todayStr || exp.dateOnly === todayDisplayStr));
//   const todayTotalSales = todayInvoices.reduce((s, i) => s + (i.finalPayable || 0), 0);
//   const todayCashCollected = todayInvoices.reduce((s, i) => s + (i.paymentBreakdown?.cash ?? (i.paymentMode === 'CASH' ? i.paidAmount || 0 : 0)), 0);
//   const todayUpiCollected = todayInvoices.reduce((s, i) => s + (i.paymentBreakdown?.upi ?? (i.paymentMode === 'UPI' ? i.paidAmount || 0 : 0)), 0);
//   const todayUdhaarGiven = todayInvoices.reduce((s, i) => s + (i.udhaarAmount || 0), 0);
//   const todayTotalExpenses = todayExpensesList.reduce((s, e) => s + (e.amount || 0), 0);
//   const netCashInGalla = todayCashCollected - todayTotalExpenses;
//   const todayNetProfit = todayInvoices.reduce((s, i) => s + (i.secretProfit || 0), 0) - todayTotalExpenses;
//   const totalMarketUdhaarPending = khataList.reduce((s, k) => s + (k.totalUdhaar || 0), 0);
//   const lowStockProducts = products.filter(product => Number(product.stock) <= 3);
//   const pendingRepairs = repairs.filter(repair => !['Delivered', 'Collected', 'Completed'].includes(repair.status));
//   const recentInvoices = invoices.slice(0, 5);
//   const pendingSyncCount = [products, invoices, repairs, expenses, orders]
//     .flat()
//     .filter((record) => record.syncStatus === 'PENDING_SYNC').length;

//   // ================= BACKUP, RESTORE & FACTORY RESET HANDLERS =================
//   const handleDownloadBackup = async () => {
//     const backupObj = {
//       schemaVersion: 2,
//       appVersion: '0.1.0',
//       timestamp: new Date().toISOString(),
//       shop: SHOP_CONFIG.name,
//       products: await db.products.toArray(),
//       invoices: await db.invoices.toArray(),
//       khata: await db.khata.toArray(),
//       repairs: await db.repairs.toArray(),
//       expenses: await db.expenses.toArray(),
//       rawMaterials: await db.rawMaterials.toArray(),
//       qrs: await db.qrs.toArray(),
//       stockMovements: await db.stockMovements.toArray(),
//       khataTransactions: await db.khataTransactions.toArray(),
//       auditLogs: await db.auditLogs.toArray(),
//       orders: await db.orders.toArray(),
//       repairPayments: await db.repairPayments.toArray()
//     };
//     const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `Mujahid_Electronics_Backup_${todayStr.replace(/\//g, '-') || 'Full'}.json`;
//     a.click();
//     window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
//   };

//   const handleRestoreBackup = async (e) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     try {
//       if (file.size > 20 * 1024 * 1024) throw new Error('Backup file exceeds the 20 MB limit.');
//       const text = await file.text();
//       const data = JSON.parse(text);
//       if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Backup root must be an object.');
//       if (data.schemaVersion !== undefined && ![1, 2].includes(data.schemaVersion)) throw new Error('This backup schema version is not supported.');
//       const tables = {
//         products: db.products,
//         invoices: db.invoices,
//         khata: db.khata,
//         repairs: db.repairs,
//         expenses: db.expenses,
//         rawMaterials: db.rawMaterials,
//         qrs: db.qrs,
//         stockMovements: db.stockMovements,
//         khataTransactions: db.khataTransactions,
//         auditLogs: db.auditLogs,
//         orders: db.orders,
//         repairPayments: db.repairPayments
//       };
//       const entries = Object.entries(tables).filter(([key]) => data[key] !== undefined);
//       if (entries.length === 0) throw new Error('No supported backup tables were found.');
//       for (const [key] of entries) {
//         if (!Array.isArray(data[key]) || data[key].length > 50_000 || data[key].some((row) => !row || typeof row !== 'object' || Array.isArray(row))) {
//           throw new Error(`Backup table "${key}" is invalid or too large.`);
//         }
//       }
//       const selectedTables = entries.map(([key]) => tables[key]);
//       await db.transaction('rw', ...selectedTables, async () => {
//         for (const [key, table] of entries) {
//           await table.clear();
//           if (data[key].length > 0) await table.bulkPut(data[key]);
//         }
//       });
//       localStorage.removeItem('meg_clean_slate');
//       await refreshAllData();
//       alert(`Backup restored. ${entries.map(([key]) => `${key}: ${data[key].length}`).join(', ')}.`);
//     } catch (err) {
//       alert(err instanceof Error ? `Backup restore failed: ${err.message}` : 'Backup restore failed.');
//     } finally {
//       e.target.value = '';
//     }
//   };

//   const handleClearTestBillsOnly = async () => {
//     if (!confirm('This deletes local invoices, Khata, repairs, expenses, orders, and transaction history. Download a backup first. Continue?')) return;
//     await handleDownloadBackup();
//     const check = prompt('Type CLEAR LOCAL TRANSACTIONS to continue:');
//     if (check !== 'CLEAR LOCAL TRANSACTIONS') return;
//     await clearTestTransactionsOnly();
//     await refreshAllData();
//     alert('Local transaction records were cleared. Shared cloud records were not changed.');
//   };

//   const handleWipeEverythingForHandover = async () => {
//     if (!confirm('This permanently deletes all local products, invoices, balances, repairs, orders, QRs, and materials. Download a backup first. Shared cloud data will not be changed. Continue?')) return;
//     await handleDownloadBackup();
//     const check = prompt('Type DELETE LOCAL DATABASE to continue:');
//     if (check !== 'DELETE LOCAL DATABASE') return;
//     await wipeEntireDatabaseClean();
//     setCart([]);
//     setProducts([]);
//     setInvoices([]);
//     setKhataList([]);
//     setRepairs([]);
//     setExpenses([]);
//     setRawMaterials([]);
//     setOrders([]);
//     setQrs([]);
//     setShowSecretCost(false);
//     setIsCatalogReady(false);
//     await refreshPublicCatalog();
//     setIsCatalogReady(true);
//     alert('The local database was cleared. Shared cloud records were not changed.');
//   };

//   const handleReloadDemoData = async () => {
//     if (!confirm('Add any missing starter products, payment QRs, and materials? Existing transactions and products will be preserved.')) return;
//     await reloadDefaultShopData();
//     await refreshAllData();
//     alert('Missing starter records were added. Existing shop data was preserved.');
//   };

//   // ================= ADD PRODUCT, QR, REPAIR =================
//   const handleAddProduct = async (e) => {
//     e.preventDefault();
//     if (!newProd.name || !newProd.displayPrice) return alert('Enter Item Name & Fixed Price!');
//     const arrivalStamp = newProd.isLegacyStock
//       ? 'Existing / Old Stock (Date Unknown)'
//       : newProd.arrivalDate
//       ? new Date(newProd.arrivalDate).toLocaleString('en-IN')
//       : new Date().toLocaleString('en-IN');

//     await db.products.add({
//       name: newProd.name,
//       hi: newProd.hi || newProd.name,
//       ur: newProd.ur || newProd.name,
//       category: newProd.category || 'Electronics',
//       keywords: newProd.keywords,
//       displayPrice: Number(newProd.displayPrice),
//       minPrice: Number(newProd.minPrice) || Number(newProd.displayPrice),
//       costPrice: Number(newProd.costPrice) || 0,
//       stock: Number(newProd.stock) || 0,
//       warranty: newProd.warranty || 'No Warranty',
//       isLegacyStock: newProd.isLegacyStock,
//       arrivalDate: arrivalStamp,
//       itemType: 'FINISHED_GOOD',
//       image: newProd.image || 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=600&q=80',
//       updatedAt: new Date().toISOString(),
//       syncStatus: 'PENDING_SYNC'
//     });
//     setNewProd({
//       name: '', hi: '', ur: '', category: 'Portable PA & Mics', keywords: '',
//       displayPrice: '', minPrice: '', costPrice: '', stock: '',
//       warranty: '6 Months Warranty', isLegacyStock: false, arrivalDate: '', image: ''
//     });
//     await refreshAllData();
//   };

//   const handleAddQr = async (e) => {
//     e.preventDefault();
//     if (!newQr.name || (!newQr.upiId && !newQr.customQrImage)) return alert('Enter Name and UPI ID!');
//     await db.qrs.add(newQr);
//     setNewQr({ name: '', upiId: '', customQrImage: '' });
//     await refreshAllData();
//   };

//   const handleAddRepair = async (e) => {
//     e.preventDefault();
//     if (!newRepair.customerName || !newRepair.itemName) return alert('Enter Customer & Repair Item!');
//     if (!/^\d{10,13}$/.test(String(newRepair.customerPhone || '').replace(/\D/g, ''))) {
//       return alert('Enter a valid customer mobile number for repair tracking.');
//     }
//     const tokenNo = `REP-${globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 20).toUpperCase()}`;
//     const now = new Date().toISOString();
//     const advancePaid = Number(newRepair.advancePaid) || 0;
//     await db.transaction('rw', db.repairs, db.repairPayments, async () => {
//       await db.repairs.add({
//         ...newRepair,
//         tokenNo,
//         estimatedCost: Number(newRepair.estimatedCost) || 0,
//         advancePaid,
//         status: 'Received',
//         createdAt: new Date().toLocaleString('en-IN'),
//         updatedAt: now,
//         syncStatus: 'PENDING_SYNC'
//       });
//       if (advancePaid > 0) {
//         await db.repairPayments.add({
//           tokenNo,
//           type: 'ADVANCE',
//           amount: advancePaid,
//           createdAt: now,
//           syncStatus: 'PENDING_SYNC'
//         });
//       }
//     });
//     setNewRepair({ ...newRepair, itemName: '', estimatedCost: '', advancePaid: '' });
//     await refreshAllData();
//   };
// // Convert a customer's public online order directly into an active POS bill
//   const handleLoadOrderIntoPos = async (order) => {
//     const loadedCart = (order.items || []).map((item) => {
//       const fullProd = products.find((p) => p.id === item.id) || {};
//       return {
//         ...fullProd,
//         id: item.id,
//         name: item.name,
//         qty: Number(item.qty) || 1,
//         displayPrice: Number(item.displayPrice) || Number(fullProd.displayPrice) || 0,
//         negotiatedPrice: Number(item.displayPrice) || Number(fullProd.displayPrice) || 0,
//         costPrice: Number(fullProd.costPrice) || 0,
//         warranty: fullProd.warranty || 'Standard'
//       };
//     });
//     setCart(loadedCart);
//     setCustName(order.customerName || 'Customer');
//     setCustPhone(order.customerPhone || '');
//     setAdminTab('pos');
//     if (order.id) {
//       await db.orders.update(order.id, {
//         status: 'CONFIRMED',
//         updatedAt: new Date().toISOString()
//       });
//       await refreshAllData();
//       scheduleAutoSync();
//     }
//   };
//   const getProductName = (p) => (lang === 'hi' && p.hi ? p.hi : lang === 'ur' && p.ur ? p.ur : p.name);

//   return (
//     <div className={`min-h-screen flex flex-col justify-between transition-colors duration-200 ${lang === 'ur' ? 'rtl' : ''}`}>
      
//       {/* ==================== TOP MULTI-DEVICE NAVBAR ==================== */}
//       <header className="app-header sticky top-0 z-40 backdrop-blur-md bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 shadow-sm">
//         <div className="app-header-inner max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          
//           {/* Brand Identity */}
//           <div
//             onClick={() => { if (isAdmin) void handleAdminLogout(); else setPublicSection('store'); }}
//             className="brand-lockup flex items-center gap-3 cursor-pointer min-w-0 max-w-full"
//           >
//             <img
//               src="/favicon.ico"
//               alt={`${SHOP_CONFIG.name} icon`}
//               className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-emerald-500/30 shadow-md shrink-0 object-cover"
//             />
//             <div className="min-w-0 flex-1">
//               <div className="flex items-center gap-2 min-w-0">
//                 <h1 className="font-black text-sm sm:text-xl tracking-tight text-slate-900 dark:text-white truncate">
//                   {SHOP_CONFIG.name}
//                 </h1>
//                 <span className="hidden md:inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
//                   {SHOP_CONFIG.tagline}
//                 </span>
//               </div>
//               <a
//                 href="https://www.google.com/maps/search/?api=1&query=Kanhaiya+Market+Hazrat+Nizamuddin+Delhi+110013"
//                 target="_blank"
//                 rel="noreferrer"
//                 className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 hover:text-emerald-500 transition min-w-0"
//               >
//                 <MapPin className="w-3 h-3 text-emerald-500 shrink-0" />
//                 <span className="truncate">{SHOP_CONFIG.address}</span>
//               </a>
//             </div>
//           </div>

//           {/* Public Navigation Links */}
//           {!isAdmin && (
//             <nav className="desktop-site-nav hidden lg:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700" aria-label="Main navigation">
//               <button
//                 onClick={() => setPublicSection('store')}
//                 className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
//                   publicSection === 'store'
//                     ? 'bg-emerald-600 text-white shadow'
//                     : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
//                 }`}
//               >
//                 <Store className="w-3.5 h-3.5" /> Catalog
//               </button>
//               <button
//                 onClick={() => setPublicSection('track')}
//                 className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
//                   publicSection === 'track'
//                     ? 'bg-emerald-600 text-white shadow'
//                     : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
//                 }`}
//               >
//                 <Wrench className="w-3.5 h-3.5" /> Track Repair / Bill
//               </button>
//               <button
//                 onClick={() => setPublicSection('about')}
//                 className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
//                   publicSection === 'about'
//                     ? 'bg-emerald-600 text-white shadow'
//                     : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
//                 }`}
//               >
//                 <Info className="w-3.5 h-3.5" /> About Shop
//               </button>
//             </nav>
//           )}

//           {/* Right Controls: Install App, Cloud Sync, Language, Theme, Admin Switch */}
//           <div className="header-controls flex items-center gap-2 flex-wrap">
//             {/* Install App on Windows / Phone Button */}
//             <button
//               onClick={handleInstallApp}
//               className="text-xs font-bold px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1 hover:bg-emerald-500/20 cursor-pointer"
//               title="Install App on Windows Desktop, Android or iPhone"
//             >
//               <Smartphone className="w-3.5 h-3.5" />
//               <span className="hidden sm:inline">Install App</span>
//             </button>

//             {/* Public Cart Button */}
//             {!isAdmin && publicCart.length > 0 && (
//               <button
//                 onClick={() => setShowPublicCartModal(true)}
//                 className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 flex items-center gap-1.5 shadow cursor-pointer"
//               >
//                 <ShoppingBag className="w-3.5 h-3.5" /> Cart ({publicCart.reduce((s, i) => s + i.qty, 0)})
//               </button>
//             )}

//             <select
//               value={lang}
//               onChange={(e) => setLang(e.target.value)}
//               className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 outline-none cursor-pointer"
//             >
//               <option value="en">🇬🇧 EN</option>
//               <option value="hi">🇮🇳 हिन्दी</option>
//               <option value="ur">🇮🇳 اردو</option>
//             </select>

//             <button
//               onClick={() => setDarkMode(!darkMode)}
//               className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 cursor-pointer"
//               title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
//               aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
//             >
//               {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
//             </button>

//             {isAdmin ? (
//               <button
//                 onClick={handleAdminLogout}
//                 className="text-xs font-bold px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 flex items-center gap-1.5 shadow cursor-pointer"
//               >
//                 <Unlock className="w-3.5 h-3.5" /> Public Store
//               </button>
//             ) : (
//               <button
//                 onClick={() => setShowLoginModal(true)}
//                 className="text-xs font-bold px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow cursor-pointer"
//               >
//                 <Lock className="w-3.5 h-3.5" /> Admin POS
//               </button>
//             )}
//           </div>
//         </div>
//       </header>

//       {/* ==================== MAIN BODY ==================== */}
//       <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1 space-y-6">
        
//         {/* ==================== VIEW 1: PUBLIC CUSTOMER WEBSITE ==================== */}
//         {!isAdmin && (
//           <>
//             {publicSection === 'store' && (
//               <div className="space-y-6">
//                 <div className="store-hero rounded-3xl bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-emerald-500/20">
//                   <div className="store-hero-copy space-y-2">
//                     <div className="inline-flex items-center gap-2 bg-white/15 px-3 py-1 rounded-full text-xs font-semibold">
//                       <ShieldCheck className="w-4 h-4 text-emerald-300" /> Official Electronics Store
//                     </div>
//                     <h2 className="store-hero-title text-2xl sm:text-3xl font-black">
//                       Portable PA Systems, Mics, Amplifiers & Home Electronics
//                     </h2>
//                     <p className="store-hero-details text-xs sm:text-sm text-emerald-100 flex flex-wrap gap-4 pt-1">
//                       <span>📍 Shop No. 2, 165, Kanhaiya Market, Hazrat Nizamuddin, Delhi-13</span>
//                       <span>📞 +91 8802572514, +91 8595431454</span>
//                     </p>
//                   </div>
//                   <div className="store-hero-actions flex flex-wrap gap-2.5">
//                     <a
//                       href={`https://wa.me/${SHOP_CONFIG.primaryWhatsApp}?text=${encodeURIComponent('Assalamu Alaikum! I want to inquire about electronics at Mujahid Electronic Goods.')}`}
//                       target="_blank"
//                       rel="noreferrer"
//                       className="bg-white text-emerald-900 font-bold px-5 py-3 rounded-2xl text-xs sm:text-sm shadow-lg flex items-center gap-2"
//                     >
//                       <Phone className="w-4 h-4" /> WhatsApp Inquiry
//                     </a>
//                   </div>
//                 </div>

//                 {featuredProducts.length > 0 && (
//                   <section className="featured-product relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700 bg-slate-900 shadow-xl" aria-label="Featured product">
//                     <div className="grid md:grid-cols-2 min-h-[230px]">
//                       <div className="relative min-h-[220px] md:min-h-0 bg-slate-800">
//                         <img
//                           src={activeFeaturedProduct.image}
//                           alt={activeFeaturedProduct.name}
//                           className="absolute inset-0 w-full h-full object-cover opacity-85"
//                         />
//                         <div className="absolute inset-0 bg-gradient-to-r from-slate-950/20 via-slate-950/20 to-slate-950/80" />
//                         <span className="absolute top-4 left-4 rounded-full bg-emerald-500 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">
//                           Featured collection
//                         </span>
//                       </div>
//                       <div className="flex flex-col justify-center p-6 sm:p-8 text-white">
//                         <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">Shop highlights</p>
//                         <h3 className="mt-2 text-2xl sm:text-3xl font-black leading-tight break-words">
//                           {getProductName(activeFeaturedProduct)}
//                         </h3>
//                         <p className="mt-2 text-sm text-slate-300">
//                           Reliable audio, home and everyday electronics with direct WhatsApp ordering.
//                         </p>
//                         <div className="mt-5 flex flex-wrap items-center gap-3">
//                           <button
//                             onClick={() => addToPublicCart(activeFeaturedProduct)}
//                             className="rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-black text-white shadow hover:bg-emerald-400 cursor-pointer"
//                           >
//                             Add to Cart
//                           </button>
//                           <button
//                             onClick={() => {
//                               setSelectedCategory(activeFeaturedProduct.category || 'ALL');
//                               setSearchQuery('');
//                             }}
//                             className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
//                           >
//                             Browse similar
//                           </button>
//                           <div className="ml-auto flex items-center gap-1">
//                             <button
//                               onClick={() => setFeaturedIndex(index => (index - 1 + featuredProducts.length) % featuredProducts.length)}
//                               aria-label="Previous featured product"
//                               className="rounded-lg bg-white/10 p-2 hover:bg-white/20 cursor-pointer"
//                             >
//                               <ChevronLeft className="h-4 w-4" />
//                             </button>
//                             <button
//                               onClick={() => setFeaturedIndex(index => (index + 1) % featuredProducts.length)}
//                               aria-label="Next featured product"
//                               className="rounded-lg bg-white/10 p-2 hover:bg-white/20 cursor-pointer"
//                             >
//                               <ChevronRight className="h-4 w-4" />
//                             </button>
//                           </div>
//                         </div>
//                         <div className="mt-4 flex gap-1.5">
//                           {featuredProducts.map((product, index) => (
//                             <button
//                               key={product.id}
//                               onClick={() => setFeaturedIndex(index)}
//                               aria-label={`Show featured product ${index + 1}`}
//                               className={`h-1.5 rounded-full transition-all cursor-pointer ${
//                                 index === featuredIndex ? 'w-8 bg-emerald-400' : 'w-2 bg-white/30'
//                               }`}
//                             />
//                           ))}
//                         </div>
//                       </div>
//                     </div>
//                   </section>
//                 )}

//                 <section className="trust-strip grid grid-cols-2 md:grid-cols-4 gap-2.5">
//                   {[
//                     { icon: ShieldCheck, title: 'Genuine products', detail: 'Trusted shop selection' },
//                     { icon: Award, title: 'Warranty support', detail: 'Clear product coverage' },
//                     { icon: Wrench, title: 'Expert repairs', detail: 'Audio and electronics service' },
//                     { icon: Send, title: 'WhatsApp ordering', detail: 'Fast local assistance' }
//                   ].map(({ icon: Icon, title, detail }) => (
//                     <div key={title} className="trust-item">
//                       <Icon className="h-5 w-5 text-cyan-400 shrink-0" />
//                       <div className="min-w-0">
//                         <strong>{title}</strong>
//                         <span>{detail}</span>
//                       </div>
//                     </div>
//                   ))}
//                 </section>

//                 {/* Search + Voice Bar */}
//                 <div className="catalog-search flex gap-2">
//                   <div className="relative flex-1">
//                     <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
//                     <input
//                       type="text"
//                       value={searchQuery}
//                       onChange={(e) => setSearchQuery(e.target.value)}
//                       placeholder="Type 2-3 letters ('ahu', 'thr', 'tar', 'shv', 'olc', 'daw') or tap Speak..."
//                       className="w-full pl-12 pr-14 py-3 rounded-2xl bg-white dark:bg-slate-800/90 border-2 border-slate-200 dark:border-slate-700 focus:border-emerald-500 outline-none text-sm sm:text-base shadow-sm"
//                     />
//                     {searchQuery && (
//                       <button
//                         onClick={() => setSearchQuery('')}
//                         className="absolute right-3.5 top-3 text-xs bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded-lg"
//                       >
//                         Clear
//                       </button>
//                     )}
//                   </div>
//                   <button
//                     onClick={handleVoiceSearch}
//                     className={`px-4 py-3 rounded-2xl font-bold text-white flex items-center gap-2 shadow cursor-pointer ${
//                       isListening ? 'bg-red-600 animate-pulse' : 'bg-emerald-600 hover:bg-emerald-700'
//                     }`}
//                   >
//                     <Mic className="w-5 h-5" />
//                     <span className="hidden sm:inline text-sm">{isListening ? 'Listening...' : 'Speak'}</span>
//                   </button>
//                 </div>

//                 {catalogNotice && <p className="catalog-notice" role="status">{catalogNotice}</p>}

//                 {/* Category Filter Pills */}
//                 <div className="catalog-categories flex w-full min-w-0 max-w-full items-center gap-2 overflow-x-auto pb-1" aria-label="Product categories">
//                   {categories.map((cat) => (
//                     <button
//                       key={cat}
//                       onClick={() => setSelectedCategory(cat)}
//                       className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
//                         selectedCategory === cat
//                           ? 'bg-emerald-600 text-white shadow'
//                           : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
//                       }`}
//                     >
//                       {cat}
//                     </button>
//                   ))}
//                 </div>

//                 {/* Product Grid */}
//                 <div className="catalog-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" aria-live="polite" aria-busy={!isCatalogReady}>
//                   {!isCatalogReady ? (
//                     Array.from({ length: 4 }, (_, index) => (
//                       <div key={index} className="catalog-card catalog-skeleton" aria-hidden="true">
//                         <div className="catalog-skeleton-media" />
//                         <div className="catalog-skeleton-copy">
//                           <span />
//                           <span />
//                           <span />
//                         </div>
//                       </div>
//                     ))
//                   ) : filteredProducts.length === 0 ? (
//                     <div className="catalog-empty col-span-full" role="status">
//                       <div className="catalog-empty-icon"><Package className="h-6 w-6" /></div>
//                       <h3>{searchQuery ? `No products found for “${searchQuery}”` : 'No products in this category yet'}</h3>
//                       <p>Try another search or browse the full catalog.</p>
//                       <button
//                         type="button"
//                         onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); }}
//                         className="catalog-empty-action"
//                       >
//                         Show all products
//                       </button>
//                     </div>
//                   ) : filteredProducts.map((prod) => (
//                     <div
//                       key={prod.id}
//                       className="catalog-card group bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700/80 overflow-hidden shadow-sm hover:shadow-xl hover:border-emerald-500/60 transition flex flex-col justify-between"
//                     >
//                       <div>
//                         <div className="catalog-card-media relative h-40 sm:h-48 w-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
//                           <img src={prod.image} alt={prod.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
//                           <span className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-1 rounded-full ${prod.available === false ? 'bg-slate-900/85 text-slate-200' : 'bg-emerald-950/90 text-emerald-200'}`}>
//                             {prod.available === false ? 'Check availability' : 'Available to inquire'}
//                           </span>
//                           <span className="absolute bottom-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950/90 text-emerald-300">
//                             🛡️ {prod.warranty || 'Standard'}
//                           </span>
//                         </div>
//                         <div className="p-4 min-w-0">
//                           <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-500">{prod.category}</span>
//                           <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mt-0.5 break-words leading-snug">{getProductName(prod)}</h3>
//                           {getProductName(prod) !== prod.name && <p className="text-xs text-slate-400 mt-1 break-words">{prod.name}</p>}
//                         </div>
//                       </div>
//                       <div className="catalog-card-footer px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-end justify-between gap-3">
//                         <div className="min-w-0">
//                           <span className="text-[11px] text-slate-400 block">Fixed Price</span>
//                           <span className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">₹{prod.displayPrice}</span>
//                         </div>
//                         <div className="flex flex-wrap items-center justify-end gap-1.5 ml-auto">
//                           <button
//                             onClick={() => addToPublicCart(prod)}
//                             className="bg-slate-100 dark:bg-slate-700 hover:bg-emerald-500/20 text-xs font-bold px-2.5 sm:px-3 py-2.5 rounded-xl cursor-pointer whitespace-nowrap"
//                             title="Add to Multi-Item Order Cart"
//                           >
//                             + Cart
//                           </button>
//                           <a
//                             href={`https://wa.me/${SHOP_CONFIG.primaryWhatsApp}?text=${encodeURIComponent(`Salam! I want to buy *${prod.name}* (Price: ₹${prod.displayPrice}).`)}`}
//                             onClick={(event) => {
//                               event.preventDefault();
//                               handlePublicBuyNow(prod);
//                             }}
//                             target="_blank"
//                             rel="noreferrer"
//                             className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 sm:px-3.5 py-2.5 rounded-xl shadow whitespace-nowrap"
//                           >
//                             Ask on WhatsApp
//                           </a>
//                         </div>
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             )}

//             {/* PUBLIC SUB-VIEW B: TRACK REPAIR OR BILL */}
//             {publicSection === 'track' && (
//               <div className="store-panel max-w-3xl mx-auto bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-lg space-y-5">
//                 <div className="flex items-center gap-3">
//                   <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500">
//                     <Wrench className="w-6 h-6" />
//                   </div>
//                   <div>
//                     <h2 className="text-xl font-black">Track Your Repair Status or Bill Warranty</h2>
//                     <p className="text-xs text-slate-400">
//                       Enter the repair token or bill number together with the mobile number used at the shop.
//                     </p>
//                   </div>
//                 </div>

//                 <form onSubmit={handlePublicTrack} className="space-y-3">
//                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
//                     <label className="block space-y-1 text-xs font-semibold text-slate-500">
//                       Repair token or bill number
//                       <input
//                         type="text"
//                         value={publicTrackQuery}
//                         onChange={(e) => setPublicTrackQuery(e.target.value)}
//                         maxLength={100}
//                         autoComplete="off"
//                         className="w-full px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 focus:border-emerald-500 outline-none text-sm"
//                       />
//                     </label>
//                     <label className="block space-y-1 text-xs font-semibold text-slate-500">
//                       Mobile number used at the shop
//                       <input
//                         type="tel"
//                         inputMode="tel"
//                         autoComplete="tel"
//                         value={publicTrackPhone}
//                         onChange={(e) => setPublicTrackPhone(e.target.value)}
//                         maxLength={18}
//                         className="w-full px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-700/80 border border-slate-200 dark:border-slate-600 focus:border-emerald-500 outline-none text-sm"
//                       />
//                     </label>
//                   </div>
//                   <button type="submit" disabled={trackingBusy} className="rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white disabled:opacity-50">
//                     {trackingBusy ? 'Checking…' : 'Find my record'}
//                   </button>
//                 </form>

//                 {trackingError && <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-500" role="alert">{trackingError}</p>}
//                 {trackingResult && (
//                   <div className="store-record rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/40 p-4" role="status">
//                     <div className="flex flex-wrap items-center justify-between gap-2">
//                       <span className="font-black text-emerald-500">{trackingResult.reference}</span>
//                       {trackingResult.type === 'repair' && <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-500">{trackingResult.status}</span>}
//                     </div>
//                     <p className="mt-2 text-sm font-semibold">{trackingResult.type === 'repair' ? trackingResult.itemName : 'Purchase bill and warranty record'}</p>
//                     {trackingResult.createdAt && <p className="mt-1 text-xs text-slate-400">Recorded: {trackingResult.createdAt}</p>}
//                     {trackingResult.type === 'bill' && (
//                       <ul className="mt-3 list-inside list-disc space-y-1 text-xs text-slate-500">
//                         {trackingResult.items.map((item, index) => <li key={`${item.name}-${index}`}>{item.name} · {item.warranty}</li>)}
//                       </ul>
//                     )}
//                   </div>
//                 )}
//               </div>
//             )}

//             {/* PUBLIC SUB-VIEW C: ABOUT SHOP */}
//             {publicSection === 'about' && (
//               <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
//                 <div className="store-panel md:col-span-7 bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-lg space-y-5">
//                   <div className="inline-flex items-center gap-2 bg-emerald-500/10 text-emerald-500 px-3 py-1 rounded-full text-xs font-bold">
//                     <Award className="w-4 h-4" /> Official Store in Hazrat Nizamuddin
//                   </div>
//                   <h2 className="text-2xl sm:text-3xl font-black">
//                     {SHOP_CONFIG.name}
//                   </h2>
//                   <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
//                     Welcome to <b>Mujahid Electronic Goods</b>, the trusted source for portable PA mic systems, custom printed leather bags, Ahuja amplifiers, vocal microphones, heavy-duty cables, Ajanta wall clocks, Milton flasks, and grooming machines.
//                   </p>
//                 </div>

//                 <div className="store-panel md:col-span-5 bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-lg space-y-4 flex flex-col justify-between">
//                   <div className="space-y-3 text-xs sm:text-sm">
//                     <h3 className="text-lg font-black flex items-center gap-2">
//                       <Compass className="w-5 h-5 text-emerald-500 map-pulse" /> Visit Our Shop
//                     </h3>
//                     <p><b>Address:</b> {SHOP_CONFIG.address}</p>
//                     <p><b>Phones:</b> {SHOP_CONFIG.phones.join(' , ')}</p>
//                     <p><b>Timings:</b> 10:00 AM – 9:30 PM (Open All Week)</p>
//                   </div>
//                   <a
//                     href="https://www.google.com/maps/search/?api=1&query=Kanhaiya+Market+Hazrat+Nizamuddin+Delhi+110013"
//                     target="_blank"
//                     rel="noreferrer"
//                     className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-2xl text-xs flex items-center justify-center gap-2 shadow transition"
//                   >
//                     <MapPin className="w-4 h-4 map-pulse" /> Open Location in Google Maps
//                   </a>
//                 </div>
//               </div>
//             )}
//           </>
//         )}

//         {/* ==================== VIEW 2: PROTECTED ADMIN SUITE ==================== */}
//         {isAdmin && (
//           <div className="admin-suite space-y-6">
            
//             {/* Admin Navigation Bar */}
//             <div className={`admin-navigation bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm ${adminNavCollapsed ? 'admin-navigation-collapsed' : ''}`}>
//               <div className="admin-nav-heading">
//                 <div>
//                   <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-500">Management workspace</p>
//                   <p className="admin-nav-subtitle text-xs text-slate-500 dark:text-slate-400 mt-1">Select a workspace to manage the shop</p>
//                 </div>
//                 <div className="flex items-center gap-2">
//                   <span className="hidden sm:inline-flex status-pill" title="Connectivity and sync completion are tracked separately">
//                     {syncingCloud
//                       ? '● Syncing…'
//                       : !isOnline
//                         ? '● Offline'
//                         : lastSuccessfulSyncAt
//                           ? `● Synced ${new Date(lastSuccessfulSyncAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
//                           : '● Online · not synced'}
//                     {pendingSyncCount > 0 ? ` · ${pendingSyncCount} pending` : ''}
//                   </span>
//                   <button
//                     onClick={handleCloudSync}
//                     disabled={syncingCloud}
//                     className="px-3 py-2 rounded-xl text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30 flex items-center gap-1 cursor-pointer"
//                   >
//                     <Cloud className="w-3.5 h-3.5" /> {syncingCloud ? 'Syncing...' : 'Sync Cloud'}
//                   </button>
//                   <button
//                     type="button"
//                     onClick={() => setAdminNavCollapsed((collapsed) => !collapsed)}
//                     className="admin-nav-toggle px-2.5 py-2 rounded-xl text-xs font-bold border border-slate-500/30 text-slate-400 cursor-pointer"
//                     aria-expanded={!adminNavCollapsed}
//                   >
//                     {adminNavCollapsed ? 'Menu' : 'Minimize'}
//                   </button>
//                 </div>
//               </div>
//               <div className="admin-nav-items" aria-hidden={adminNavCollapsed}>
//                 {[
//                   { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
//                   { id: 'pos', label: 'Billing (POS)', icon: ShoppingCart },
//                   { id: 'khata', label: `Udhaar Khata (${khataList.length})`, icon: BookOpen },
//                   { id: 'orders', label: `Online Orders (${orders.filter(o => o.status === 'NEW').length})`, icon: ShoppingBag },
//                   { id: 'hisaab', label: 'Daily Galla & Kharcha', icon: TrendingUp },
//                   { id: 'warranty', label: 'Warranty & Bills', icon: History },
//                   { id: 'stock', label: `Stock (${products.length})`, icon: Package },
//                   { id: 'raw', label: 'Raw Materials & Assembly', icon: Layers },
//                   { id: 'qrs', label: 'Shopkeeper QRs', icon: QrCode },
//                   { id: 'repairs', label: 'Repairs', icon: Wrench },
//                   { id: 'backup', label: 'Backups & local reset', icon: Database }
//                 ].map((t) => {
//                   const Icon = t.icon;
//                   return (
//                     <button
//                       key={t.id}
//                       onClick={() => selectAdminTab(t.id)}
//                       aria-current={adminTab === t.id ? 'page' : undefined}
//                       className={`admin-nav-item px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
//                         adminTab === t.id
//                           ? 'bg-cyan-500 text-slate-950 shadow'
//                           : 'bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
//                       }`}
//                     >
//                       <Icon className="w-3.5 h-3.5" /> {t.label}
//                     </button>
//                   );
//                 })}
//               </div>

//               <div className="admin-nav-tools flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
//                 <button
//                   onClick={() => setShowSecretCost(!showSecretCost)}
//                   className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 border cursor-pointer ${
//                     showSecretCost
//                       ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
//                       : 'bg-slate-100 dark:bg-slate-700 text-slate-400 border-slate-300 dark:border-slate-600'
//                   }`}
//                 >
//                   {showSecretCost ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
//                   {showSecretCost ? 'Cost Visible' : 'Cost Hidden'}
//                 </button>
//               </div>
//             </div>

//             {/* Admin Search Bar */}
//             {(adminTab === 'pos' || adminTab === 'stock') && (
//               <div className="flex gap-2">
//                 <div className="relative flex-1">
//                   <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
//                   <input
//                     type="text"
//                     value={searchQuery}
//                     onChange={(e) => setSearchQuery(e.target.value)}
//                     placeholder="Fast Search: Type 2-3 letters ('ahu', 'thr', 'tar', 'shv', 'olc')..."
//                     className="w-full pl-10 pr-12 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm outline-none"
//                   />
//                   {searchQuery && (
//                     <button onClick={() => setSearchQuery('')} className="absolute right-3 top-2.5 text-xs text-slate-400">✕</button>
//                   )}
//                 </div>
//                 <button onClick={handleVoiceSearch} className="px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
//                   <Mic className="w-4 h-4" /> Speak
//                 </button>
//               </div>
//             )}

//             {adminTab === 'dashboard' && (
//               <section className="admin-dashboard space-y-5">
//                 <div className="flex flex-wrap items-end justify-between gap-3">
//                   <div>
//                     <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">Shop management</p>
//                     <h2 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">Business Dashboard</h2>
//                     <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Live summary from your local shop records.</p>
//                   </div>
//                   <span className="status-pill">{isOnline ? '● Online sync available' : '● Offline mode'}</span>
//                 </div>

//                 <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
//                   {[
//                     { label: 'Today Sales', value: `₹${todayTotalSales.toLocaleString('en-IN')}`, detail: `${todayInvoices.length} invoices`, tone: 'cyan' },
//                     { label: 'Cash Collected', value: `₹${todayCashCollected.toLocaleString('en-IN')}`, detail: 'After cash payments', tone: 'blue' },
//                     { label: 'UPI Collected', value: `₹${todayUpiCollected.toLocaleString('en-IN')}`, detail: 'QR and UPI receipts', tone: 'violet' },
//                     { label: 'Outstanding Dues', value: `₹${totalMarketUdhaarPending.toLocaleString('en-IN')}`, detail: `${khataList.length} customers`, tone: 'amber' },
//                     { label: 'Today Expenses', value: `₹${todayTotalExpenses.toLocaleString('en-IN')}`, detail: `${todayExpensesList.length} entries`, tone: 'orange' },
//                     { label: 'Estimated Profit', value: showSecretCost ? `₹${todayNetProfit.toLocaleString('en-IN')}` : '••••', detail: showSecretCost ? 'After expenses' : 'Reveal cost view', tone: 'green' },
//                     { label: 'Pending Repairs', value: pendingRepairs.length, detail: 'Open service tickets', tone: 'blue' },
//                     { label: 'Low Stock Alerts', value: lowStockProducts.length, detail: 'At or below 3 units', tone: 'red' }
//                   ].map(metric => (
//                     <div key={metric.label} className={`metric-card metric-${metric.tone}`}>
//                       <p>{metric.label}</p>
//                       <strong>{metric.value}</strong>
//                       <span>{metric.detail}</span>
//                     </div>
//                   ))}
//                 </div>

//                 <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
//                   <div className="xl:col-span-7 premium-panel">
//                     <div className="flex items-center justify-between gap-3 mb-4">
//                       <div>
//                         <h3 className="font-black text-base">Recent invoices</h3>
//                         <p className="text-xs text-slate-400">Latest saved billing activity</p>
//                       </div>
//                       <button onClick={() => setAdminTab('pos')} className="text-xs font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer">Open POS →</button>
//                     </div>
//                     {recentInvoices.length === 0 ? (
//                       <p className="empty-state">No invoices have been saved yet.</p>
//                     ) : (
//                       <div className="space-y-2">
//                         {recentInvoices.map(invoice => (
//                           <div key={invoice.invoiceNo || invoice.id} className="activity-row">
//                             <div className="min-w-0">
//                               <strong>{invoice.invoiceNo}</strong>
//                               <span className="block truncate">{invoice.customerName || 'Customer'} · {invoice.createdAt}</span>
//                             </div>
//                             <b>₹{Number(invoice.finalPayable || 0).toLocaleString('en-IN')}</b>
//                           </div>
//                         ))}
//                       </div>
//                     )}
//                   </div>

//                   <div className="xl:col-span-5 premium-panel">
//                     <div className="flex items-center justify-between gap-3 mb-4">
//                       <div>
//                         <h3 className="font-black text-base">Stock attention</h3>
//                         <p className="text-xs text-slate-400">Products needing a review</p>
//                       </div>
//                       <button onClick={() => setAdminTab('stock')} className="text-xs font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer">Manage stock →</button>
//                     </div>
//                     {lowStockProducts.length === 0 ? (
//                       <p className="empty-state">All products have healthy stock levels.</p>
//                     ) : (
//                       <div className="space-y-2">
//                         {lowStockProducts.slice(0, 5).map(product => (
//                           <div key={product.id} className="activity-row">
//                             <span className="min-w-0 truncate">{getProductName(product)}</span>
//                             <b className={Number(product.stock) === 0 ? 'text-red-400' : 'text-amber-400'}>{product.stock} left</b>
//                           </div>
//                         ))}
//                       </div>
//                     )}
//                   </div>
//                 </div>
//               </section>
//             )}

//             {/* ==================== TAB 1: COUNTER BILLING (POS) ==================== */}
//             {adminTab === 'pos' && (
//               <div className="pos-workspace grid grid-cols-1 xl:grid-cols-12 gap-6">
//                 <section className="pos-product-column xl:col-span-7" aria-labelledby="pos-products-heading">
//                   <div className="pos-section-heading">
//                     <div>
//                       <h2 id="pos-products-heading">Products</h2>
//                       <p>Choose an item to add it to the current bill.</p>
//                     </div>
//                     <span className="pos-product-count">{filteredProducts.length} items</span>
//                   </div>
//                   <div className="admin-product-grid pos-product-list grid gap-3.5 max-h-[75vh] overflow-y-auto pr-1" aria-live="polite">
//                   {filteredProducts.length === 0 ? (
//                     <div className="pos-empty-state col-span-full" role="status">
//                       <Package className="h-6 w-6" />
//                       <h3>{searchQuery ? `No products found for "${searchQuery}"` : 'No products are available'}</h3>
//                       <p>{searchQuery ? 'Try a different name or clear the search.' : 'Add products in Stock to start billing.'}</p>
//                       {searchQuery && (
//                         <button type="button" onClick={() => setSearchQuery('')}>
//                           Clear search
//                         </button>
//                       )}
//                     </div>
//                   ) : filteredProducts.map((prod) => (
//                     <div
//                       key={prod.id}
//                       className={`admin-product-card pos-product-card bg-white dark:bg-slate-800 rounded-2xl p-3 border border-slate-200 dark:border-slate-700 hover:border-cyan-500 transition grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center shadow-sm ${cart.some(item => item.id === prod.id) ? 'pos-product-card-in-bill' : ''}`}
//                     >
//                       <button
//                         type="button"
//                         onClick={() => addToCart(prod)}
//                         className="pos-product-trigger min-w-0 grid grid-cols-[64px_minmax(0,1fr)] gap-3 items-center text-left cursor-pointer"
//                         aria-pressed={cart.some(item => item.id === prod.id)}
//                         aria-label={`Add ${getProductName(prod)} to bill`}
//                       >
//                         <img src={prod.image} alt={prod.name} className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700" />
//                         <div className="min-w-0 self-stretch flex flex-col justify-center">
//                           <h4 className="font-bold text-sm leading-snug break-words [overflow-wrap:anywhere] line-clamp-3">{getProductName(prod)}</h4>
//                           <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
//                             <span className={`font-bold ${prod.stock <= 3 ? 'text-red-500' : 'text-emerald-500'}`}>
//                               {prod.stock > 0 ? `Stock: ${prod.stock}` : 'Out of stock'}
//                             </span>
//                             <span className="text-slate-500">•</span>
//                             <span className="inline-flex items-center gap-1 min-w-0">
//                               <ShieldCheck className="w-3 h-3 shrink-0 text-cyan-400" />
//                               <span className="break-words [overflow-wrap:anywhere]">{prod.warranty || 'Standard warranty'}</span>
//                             </span>
//                           </div>
//                           <p className="text-[10px] text-slate-400 mt-1 break-words [overflow-wrap:anywhere]">
//                             {prod.isLegacyStock ? '📦 Old Stock' : `🕒 ${prod.arrivalDate || 'Arrival date not set'}`}
//                           </p>
//                           {showSecretCost && (
//                             <p className="text-[11px] font-bold text-amber-500 mt-0.5 break-words [overflow-wrap:anywhere]">
//                               Cost: ₹{Number(prod.costPrice || 0).toLocaleString('en-IN')} • Min: ₹{Number(prod.minPrice || 0).toLocaleString('en-IN')}
//                             </p>
//                           )}
//                         </div>
//                       </button>

//                       <div className="pos-product-actions min-w-[78px] flex flex-col items-end gap-2">
//                         {cart.find(item => item.id === prod.id) && (
//                           <span className="pos-in-bill">In bill ({cart.find(item => item.id === prod.id)?.qty})</span>
//                         )}
//                         <span className="text-base sm:text-lg font-black text-cyan-600 dark:text-cyan-300 whitespace-nowrap">
//                           ₹{Number(prod.displayPrice || 0).toLocaleString('en-IN')}
//                         </span>
//                         <div className="flex items-center gap-1.5">
//                           <label className="cursor-pointer p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-500 hover:text-cyan-400" title="Upload product photo">
//                             <ImageIcon className="w-3.5 h-3.5" />
//                             <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload product photo" className="hidden" onChange={(e) => handleUpdateProductImage(prod.id, e)} />
//                           </label>
//                           <button
//                             type="button"
//                             onClick={() => addToCart(prod)}
//                             className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg cursor-pointer whitespace-nowrap"
//                           >
//                             + Bill
//                           </button>
//                         </div>
//                       </div>
//                     </div>
//                   ))}
//                   </div>
//                 </section>

//                 {/* Right 5 Cols: Active Cash Memo */}
//                 <div id="printable-receipt" className="pos-invoice-panel xl:col-span-5 bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-lg flex flex-col justify-between space-y-4">
//                   <div>
//                     <div className="flex justify-between items-start border-b border-slate-200 dark:border-slate-700 pb-3">
//                       <div>
//                         <h3 className="font-black text-base uppercase">{SHOP_CONFIG.name}</h3>
//                         <p className="text-[11px] text-slate-400">{SHOP_CONFIG.address}</p>
//                         <p className="text-[11px] text-slate-400">📞 {SHOP_CONFIG.phones.join(' | ')}</p>
//                       </div>
//                       <button onClick={resetCartAfterSale} className="text-xs text-red-500 font-bold cursor-pointer">Clear</button>
//                     </div>

//                     <div className="pos-customer-fields grid grid-cols-1 sm:grid-cols-3 gap-2 my-3">
//                       <input
//                         type="text"
//                         value={custName}
//                         onChange={(e) => setCustName(e.target.value)}
//                         placeholder="Customer Name"
//                         className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700/70 text-xs font-medium outline-none"
//                       />
//                       <input
//                         type="tel"
//                         value={custPhone}
//                         onChange={(e) => setCustPhone(e.target.value)}
//                         placeholder="WhatsApp Mobile"
//                         className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700/70 text-xs font-medium outline-none"
//                       />
//                       <input
//                         type="email"
//                         value={custEmail}
//                         onChange={(e) => setCustEmail(e.target.value)}
//                         placeholder="Customer Email"
//                         className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700/70 text-xs font-medium outline-none"
//                       />
//                     </div>

//                     <div className="pos-cart-items space-y-2 max-h-52 overflow-y-auto pr-1">
//                       {cart.length === 0 ? (
//                         <div className="text-center py-8 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
//                           Tap any item on the left to add to this Cash Memo.
//                         </div>
//                       ) : (
//                         cart.map((item) => (
//                           <div key={item.id} className="pos-cart-line p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700 space-y-1.5">
//                             <div className="pos-cart-line-header flex justify-between items-center text-xs">
//                               <span className="pos-cart-line-name font-bold">{item.name} <span className="text-slate-400">(Fixed: ₹{item.displayPrice})</span></span>
//                               <button type="button" onClick={() => removeFromCart(item.id)} className="pos-remove-item text-red-400 cursor-pointer" aria-label={`Remove ${item.name} from bill`}><Trash2 className="w-3.5 h-3.5" /></button>
//                             </div>
//                             <div className="pos-cart-controls flex items-center justify-between gap-2 text-xs">
//                               <div className="pos-cart-quantity flex items-center gap-1">
//                                 <span>Qty:</span>
//                                 <input
//                                   type="number"
//                                   min="1"
//                                   value={item.qty}
//                                   onChange={(e) => updateCartItem(item.id, 'qty', e.target.value)}
//                                   className="w-14 px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 font-bold"
//                                 />
//                               </div>
//                               <div className="pos-cart-price flex items-center gap-1">
//                                 <span>Bargain ₹:</span>
//                                 <input
//                                   type="number"
//                                   value={item.negotiatedPrice}
//                                   onChange={(e) => updateCartItem(item.id, 'negotiatedPrice', e.target.value)}
//                                   className="w-20 px-2 py-1 rounded bg-white dark:bg-slate-800 border-2 border-emerald-500 font-bold text-emerald-500"
//                                 />
//                               </div>
//                               <span className="pos-cart-line-total font-black">₹{item.qty * item.negotiatedPrice}</span>
//                             </div>
//                           </div>
//                         ))
//                       )}
//                     </div>
//                   </div>

//                   <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-2.5">
//                     <div className="pos-discount-row flex justify-between items-center text-xs">
//                       <span className="text-amber-500 font-semibold">Extra Lump-Sum Bargain Discount (₹):</span>
//                       <input
//                         type="number"
//                         min="0"
//                         value={extraDiscount}
//                         onChange={(e) => setExtraDiscount(e.target.value)}
//                         className="w-24 px-2 py-1 text-right rounded bg-slate-100 dark:bg-slate-700 font-bold"
//                       />
//                     </div>

//                     <div className="flex justify-between items-center text-xl font-black text-emerald-600 dark:text-emerald-400">
//                       <span>FINAL BILL:</span>
//                       <span>₹{finalPayable}</span>
//                     </div>

//                     {showSecretCost && cart.length > 0 && (
//                       <div className="text-xs font-bold text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-lg flex justify-between">
//                         <span>🔒 Secret Cost: ₹{totalSecretCost}</span>
//                         <span>Net Profit: ₹{estimatedBillProfit}</span>
//                       </div>
//                     )}

//                     <div className="pos-payment-summary grid grid-cols-3 gap-2 bg-slate-100 dark:bg-slate-700/40 p-2.5 rounded-xl text-xs">
//                       <div className="pos-payment-mode">
//                         <label className="text-[10px] text-slate-400 block">Mode</label>
//                         <select
//                           value={paymentMode}
//                           onChange={(e) => setPaymentMode(e.target.value)}
//                           className="w-full mt-1 px-2 py-1.5 rounded bg-white dark:bg-slate-800 font-bold"
//                         >
//                           <option value="UPI">UPI QR</option>
//                           <option value="CASH">Cash</option>
//                           <option value="SPLIT">Split Cash + UPI</option>
//                           <option value="UDHAAR">Full Udhaar</option>
//                         </select>
//                       </div>
//                       <div className={`pos-payment-paid ${paymentMode === 'SPLIT' ? 'col-span-2' : ''}`}>
//                         <label className="text-[10px] text-slate-400 block">Paid Now (₹)</label>
//                         {paymentMode === 'SPLIT' ? (
//                           <div className="grid grid-cols-3 gap-1 mt-1">
//                             <input type="number" min="0" placeholder="Cash" value={cashPaidInput} onChange={(e) => setCashPaidInput(e.target.value)} className="w-full px-2 py-1.5 rounded bg-white dark:bg-slate-800 font-bold text-emerald-500" />
//                             <input type="number" min="0" placeholder="UPI" value={upiPaidInput} onChange={(e) => setUpiPaidInput(e.target.value)} className="w-full px-2 py-1.5 rounded bg-white dark:bg-slate-800 font-bold text-emerald-500" />
//                             <input type="number" min="0" placeholder="Other" value={otherPaidInput} onChange={(e) => setOtherPaidInput(e.target.value)} className="w-full px-2 py-1.5 rounded bg-white dark:bg-slate-800 font-bold text-emerald-500" />
//                           </div>
//                         ) : (
//                           <input type="number" min="0" placeholder={String(finalPayable)} value={paidAmountInput} onChange={(e) => setPaidAmountInput(e.target.value)} className="w-full mt-1 px-2 py-1.5 rounded bg-white dark:bg-slate-800 font-bold text-emerald-500" />
//                         )}
//                       </div>
//                       <div className="pos-payment-due">
//                         <label className="text-[10px] text-slate-400 block">Udhaar Due (₹)</label>
//                         <div className={`mt-1 px-2 py-1.5 rounded font-black ${udhaarAmount > 0 ? 'bg-red-500/20 text-red-400' : 'bg-white dark:bg-slate-800 text-slate-400'}`}>
//                           ₹{udhaarAmount}
//                         </div>
//                       </div>
//                     </div>

//                     <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-700 space-y-2">
//                       <div className="pos-qr-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 min-w-0">
//                         <span className="text-[11px] font-bold uppercase text-slate-400">Receive UPI On QR:</span>
//                         <select
//                           value={selectedQrId}
//                           onChange={(e) => setSelectedQrId(Number(e.target.value))}
//                           className="pos-qr-select w-full sm:w-auto max-w-full min-w-0 text-xs font-bold bg-white dark:bg-slate-800 rounded px-2 py-1"
//                         >
//                           {qrs.map((q) => (
//                             <option key={q.id} value={q.id}>{q.name}</option>
//                           ))}
//                         </select>
//                       </div>
//                       <div className="flex items-center justify-between bg-white dark:bg-slate-800 p-2 rounded-lg">
//                         <div>
//                           <p className="text-xs font-bold">{activeQr.name}</p>
//                           <p className="text-[11px] text-emerald-500">{activeQr.upiId}</p>
//                         </div>
//                         <img src={dynamicQrUrl} alt="QR" className="w-16 h-16 rounded bg-white p-1 border" />
//                       </div>
//                     </div>

//                     <div className="grid grid-cols-2 gap-2 pt-1">
//                       <button
//                         onClick={handleSaveAndWhatsApp}
//                         className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow cursor-pointer"
//                       >
//                         <Send className="w-3.5 h-3.5" /> Save & WhatsApp
//                       </button>
//                       <button
//                         onClick={handleSaveAndEmail}
//                         disabled={sendingEmail}
//                         className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow cursor-pointer"
//                       >
//                         <Mail className="w-3.5 h-3.5" /> {sendingEmail ? 'Sending...' : 'Save & Email Bill'}
//                       </button>
//                       <button
//                         onClick={handleSaveAndPDF}
//                         className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
//                       >
//                         <FileText className="w-3.5 h-3.5" /> Save & PDF Receipt
//                       </button>
//                       <button
//                         onClick={() => window.print()}
//                         className="bg-slate-200 dark:bg-slate-700 font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
//                       >
//                         <Printer className="w-3.5 h-3.5" /> Print Receipt
//                       </button>
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             )}

//             {/* ==================== TAB 2: UDHAAR KHATA LEDGER ==================== */}
//             {adminTab === 'khata' && (
//               <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
//                 <div className="flex flex-wrap justify-between items-center gap-2">
//                   <div>
//                     <h3 className="font-black text-lg">📒 Customer Udhaar / Khata Ledger</h3>
//                     <p className="text-xs text-slate-400">Automatically tracks customers with pending balance.</p>
//                   </div>
//                   <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-2 rounded-xl font-black text-sm">
//                     Total Pending Udhaar: ₹{totalMarketUdhaarPending}
//                   </div>
//                 </div>

//                 {khataList.length === 0 ? (
//                   <p className="text-xs text-slate-400 py-6 text-center">🎉 Zero pending Udhaar! All customers are settled.</p>
//                 ) : (
//                   <div className="space-y-2.5">
//                     {khataList.map((k) => (
//                       <div key={k.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700 flex flex-wrap justify-between items-center gap-3">
//                         <div>
//                           <h4 className="font-bold text-sm">{k.customerName} <span className="text-emerald-500">({k.customerPhone})</span></h4>
//                           <p className="text-xs text-slate-400">Updated: {k.updatedAt}</p>
//                         </div>
//                         <div className="flex items-center gap-2">
//                           <span className="text-lg font-black text-red-500 mr-2">Due: ₹{k.totalUdhaar}</span>
//                           <a
//                             href={`https://wa.me/91${k.customerPhone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(
//                               `Assalamu Alaikum *${k.customerName}*,\nReminder from *${SHOP_CONFIG.name}*.\nYour pending Khata balance is *₹${k.totalUdhaar}*.\nPay via UPI: *${activeQr.upiId}*`
//                             )}`}
//                             target="_blank"
//                             rel="noreferrer"
//                             className="bg-emerald-600 text-white text-xs font-bold px-3 py-2 rounded-xl"
//                           >
//                             💬 WhatsApp Reminder
//                           </a>
//                           <button
//                             onClick={() => handleSettleKhata(k)}
//                             className="bg-amber-500 text-slate-950 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
//                           >
//                             ✓ Receive Cash/UPI
//                           </button>
//                         </div>
//                       </div>
//                     ))}
//                   </div>
//                 )}

//               </div>
//             )}

//             {adminTab === 'orders' && (
//                   <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
//                     <div>
//                       <h3 className="font-black text-lg">🛍️ Online Customer Orders</h3>
//                       <p className="text-xs text-slate-400">Orders submitted from the public catalog are saved locally before WhatsApp opens.</p>
//                     </div>
//                     {orders.length === 0 ? (
//                       <p className="text-xs text-slate-400 py-6 text-center">No online orders yet.</p>
//                     ) : (
//                       <div className="space-y-3">
//                         {orders.map((order) => (
//                           <div key={order.id || order.orderNo} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700">
//                             <div className="flex flex-wrap justify-between gap-3">
//                               <div>
//                                 <p className="font-black text-emerald-500">{order.orderNo}</p>
//                                 <p className="text-sm font-bold">{order.customerName} <span className="text-emerald-500">({order.customerPhone})</span></p>
//                                 <p className="text-xs text-slate-400">{order.address || 'No address/note'} | {new Date(order.createdAt).toLocaleString('en-IN')}</p>
//                               </div>
//                               <div className="text-right">
//                                 <p className="font-black text-base">₹{order.total}</p>
//                                 <select
//                                   value={order.status}
//                                   onChange={async (event) => {
//                                     await db.orders.update(order.id, {
//                                       status: event.target.value,
//                                       updatedAt: new Date().toISOString(),
//                                       syncStatus: 'PENDING_SYNC'
//                                     });
//                                     await refreshAllData();
//                                   }}
//                                   className="mt-1 bg-white dark:bg-slate-800 rounded px-2 py-1 text-xs font-bold"
//                                 >
//                                   <option value="NEW">New</option>
//                                   <option value="CONFIRMED">Confirmed</option>
//                                   <option value="READY">Ready for Pickup</option>
//                                   <option value="DELIVERED">Delivered</option>
//                                   <option value="CANCELLED">Cancelled</option>
//                                 </select>
//                                 <button
//   type="button"
//   onClick={() => handleLoadOrderIntoPos(order)}
//   className="mt-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg block ml-auto cursor-pointer"
// >
//   🧾 Load into POS Bill
// </button>
//                               </div>
//                             </div>
//                             <div className="mt-3 space-y-1 text-xs">
//                               {order.items?.map((item) => (
//                                 <p key={item.id}><b>{item.qty}x</b> {item.name} — ₹{item.displayPrice * item.qty}</p>
//                               ))}
//                             </div>
//                           </div>
//                         ))}
//                       </div>
//                     )}
//                   </div>
//             )}

//             {/* ==================== TAB 3: DAILY GALLA, KHARCHA & SECRET PROFIT ==================== */}
//             {adminTab === 'hisaab' && (
//               <div className="space-y-6">
//                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
//                   <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
//                     <span className="text-xs text-slate-400">Today Sales ({todayStr})</span>
//                     <p className="text-xl font-black text-emerald-500 mt-1">₹{todayTotalSales}</p>
//                   </div>
//                   <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
//                     <span className="text-xs text-slate-400">Net Cash in Galla</span>
//                     <p className="text-xl font-black text-blue-400 mt-1">₹{netCashInGalla}</p>
//                     <span className="text-[10px] text-slate-400">Cash ₹{todayCashCollected} - Kharcha ₹{todayTotalExpenses}</span>
//                   </div>
//                   <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
//                     <span className="text-xs text-slate-400">UPI QR Received</span>
//                     <p className="text-xl font-black text-purple-400 mt-1">₹{todayUpiCollected}</p>
//                   </div>
//                   <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
//                     <span className="text-xs text-slate-400">Today Shop Kharcha</span>
//                     <p className="text-xl font-black text-orange-400 mt-1">₹{todayTotalExpenses}</p>
//                   </div>
//                   <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
//                     <span className="text-xs text-slate-400">Today Udhaar Given</span>
//                     <p className="text-xl font-black text-red-400 mt-1">₹{todayUdhaarGiven}</p>
//                   </div>
//                   <div className="bg-amber-500/10 p-4 rounded-2xl border border-amber-500/30">
//                     <span className="text-xs text-amber-300 font-bold">🔒 Net Profit (After Kharcha)</span>
//                     <p className="text-xl font-black text-amber-400 mt-1">
//                       {showSecretCost ? `₹${todayNetProfit}` : '•••• (Hidden)'}
//                     </p>
//                   </div>
//                 </div>

//                 <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
//                   <form onSubmit={handleAddExpense} className="lg:col-span-5 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 h-fit">
//                     <h4 className="font-bold text-sm flex items-center gap-2">
//                       <Wallet className="w-4 h-4 text-orange-400" /> Log Daily Shop Kharcha (Tea, Rickshaw, Packing)
//                     </h4>
//                     <input
//                       type="text"
//                       placeholder="Expense Detail (e.g. Tea & Water, Auto Fare)"
//                       value={newExpense.title}
//                       onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
//                       className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs outline-none"
//                     />
//                     <input
//                       type="number"
//                       placeholder="Amount Spent (₹)"
//                       value={newExpense.amount}
//                       onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
//                       className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs outline-none"
//                     />
//                     <button type="submit" className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
//                       + Deduct from Cash Galla
//                     </button>
//                   </form>

//                   <div className="lg:col-span-7 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
//                     <h4 className="font-bold text-sm">Today&apos;s Kharcha Log</h4>
//                     {todayExpensesList.length === 0 ? (
//                       <p className="text-xs text-slate-400">No shop expenses logged today.</p>
//                     ) : (
//                       todayExpensesList.map(exp => (
//                         <div key={exp.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex justify-between items-center text-xs">
//                           <span><b>{exp.title}</b> ({exp.createdAt})</span>
//                           <span className="font-black text-orange-400">-₹{exp.amount}</span>
//                         </div>
//                       ))
//                     )}
//                   </div>
//                 </div>
//               </div>
//             )}

//             {/* ==================== TAB 4: WARRANTY & BILL HISTORY ==================== */}
//             {adminTab === 'warranty' && (
//               <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
//                 <h3 className="font-bold text-base">🛡️ Customer Warranty & Past Bill Checker</h3>
//                 <input
//                   type="text"
//                   value={warrantySearchPhone}
//                   onChange={(e) => setWarrantySearchPhone(e.target.value)}
//                   placeholder="Search by Customer Mobile (9625035483), Name, or Bill No..."
//                   className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-sm outline-none"
//                 />
//                 <div className="space-y-3">
//                   {invoices
//                     .filter(inv =>
//                       !warrantySearchPhone ||
//                       inv.customerPhone?.includes(warrantySearchPhone) ||
//                       inv.customerName?.toLowerCase().includes(warrantySearchPhone.toLowerCase()) ||
//                       inv.invoiceNo?.toLowerCase().includes(warrantySearchPhone.toLowerCase())
//                     )
//                     .map(inv => (
//                       <div key={inv.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700 flex flex-wrap justify-between items-center gap-3 text-xs">
//                         <div>
//                           <span className="font-black text-emerald-500 text-sm">{inv.invoiceNo}</span> — <b>{inv.customerName}</b> ({inv.customerPhone})
//                           <p className="text-slate-400 mt-0.5">Date: <b>{inv.createdAt}</b> | QR: {inv.qrUsed}</p>
//                           <div className="mt-2 space-y-1">
//                             {inv.items?.map((it, idx) => (
//                               <span key={idx} className="inline-block mr-2 px-2 py-1 rounded bg-slate-200 dark:bg-slate-800">
//                                 {it.name} ({it.qty}x ₹{it.negotiatedPrice}) — <b>🛡️ {it.warranty || 'Standard'}</b>
//                               </span>
//                             ))}
//                           </div>
//                         </div>
//                         <div className="text-right space-y-1">
//                           <span className="text-base font-black text-emerald-500 block">Bill: ₹{inv.finalPayable}</span>
//                           <button
//                             onClick={() => generateInvoicePDF(inv)}
//                             className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg font-bold cursor-pointer"
//                           >
//                             📥 Download PDF
//                           </button>
//                         </div>
//                       </div>
//                     ))}
//                 </div>
//               </div>
//             )}

//             {/* ==================== TAB 5: STOCK, QUICK-EDIT & REAL PHOTOS ==================== */}
//             {adminTab === 'stock' && (
//               <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
//                 <form onSubmit={handleAddProduct} className="lg:col-span-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 h-fit">
//                   <h3 className="font-bold text-base">➕ Add Product, Warranty & Photo</h3>
//                   <input
//                     type="text"
//                     placeholder="Product Name"
//                     value={newProd.name}
//                     onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
//                     className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                   />
//                   <input
//                     type="text"
//                     placeholder="Category (e.g. Amplifiers, Mics, Cables)"
//                     value={newProd.category}
//                     onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
//                     className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                   />
//                   <input
//                     type="text"
//                     placeholder="2-3 Letter Search Tags (e.g. ahu, nb15, tar)"
//                     value={newProd.keywords}
//                     onChange={(e) => setNewProd({ ...newProd, keywords: e.target.value })}
//                     className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                   />
//                   <div className="grid grid-cols-3 gap-2">
//                     <input
//                       type="number"
//                       placeholder="Fixed ₹"
//                       value={newProd.displayPrice}
//                       onChange={(e) => setNewProd({ ...newProd, displayPrice: e.target.value })}
//                       className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold"
//                     />
//                     <input
//                       type="number"
//                       placeholder="Min ₹"
//                       value={newProd.minPrice}
//                       onChange={(e) => setNewProd({ ...newProd, minPrice: e.target.value })}
//                       className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                     />
//                     <input
//                       type="number"
//                       placeholder="Secret Cost ₹"
//                       value={newProd.costPrice}
//                       onChange={(e) => setNewProd({ ...newProd, costPrice: e.target.value })}
//                       className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                     />
//                   </div>
//                   <div className="grid grid-cols-2 gap-2">
//                     <input
//                       type="number"
//                       placeholder="Stock Qty"
//                       value={newProd.stock}
//                       onChange={(e) => setNewProd({ ...newProd, stock: e.target.value })}
//                       className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                     />
//                     <input
//                       type="text"
//                       placeholder="Warranty (e.g. 6 Months)"
//                       value={newProd.warranty}
//                       onChange={(e) => setNewProd({ ...newProd, warranty: e.target.value })}
//                       className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                     />
//                   </div>

//                   <div className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-center">
//                     <label className="cursor-pointer flex flex-col items-center text-xs text-emerald-500 font-bold">
//                       <Upload className="w-4 h-4 mb-1" />
//                       <span>Upload Real Product Photo</span>
//                       <input
//                         type="file"
//                         accept="image/*"
//                         className="hidden"
//                         onChange={async (e) => {
//                           const file = e.target.files?.[0];
//                           if (file) setNewProd({ ...newProd, image: await fileToBase64(file) });
//                         }}
//                       />
//                     </label>
//                   </div>

//                   <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
//                     <input
//                       type="checkbox"
//                       checked={newProd.isLegacyStock}
//                       onChange={(e) => setNewProd({ ...newProd, isLegacyStock: e.target.checked })}
//                       className="w-4 h-4 accent-emerald-600"
//                     />
//                     <span>Existing / Old Stock (Date Unknown)</span>
//                   </label>

//                   {!newProd.isLegacyStock && (
//                     <input
//                       type="datetime-local"
//                       value={newProd.arrivalDate}
//                       onChange={(e) => setNewProd({ ...newProd, arrivalDate: e.target.value })}
//                       className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                     />
//                   )}

//                   <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
//                     + Save Product
//                   </button>
//                 </form>

//                 <div className="lg:col-span-8 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5 max-h-[75vh] overflow-y-auto">
//                   <h3 className="font-bold text-base">Inventory, Quick Stock Adjust & Photo Manager</h3>
//                   {filteredProducts.map((p) => (
//                     <div key={p.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
//                       <div className="flex items-center gap-3">
//                         <img src={p.image} alt={p.name} className="w-14 h-14 rounded-xl object-cover border" />
//                         <div>
//                           <h4 className="font-bold text-sm">{p.name}</h4>
//                           <p className="text-xs text-slate-400">Arrival: <span className="text-emerald-500 font-semibold">{p.arrivalDate}</span></p>
//                           <p className="text-xs text-slate-400">
//                             Fixed: <b>₹{p.displayPrice}</b> | 🛡️ {p.warranty}
//                             {showSecretCost && ` | 🔒 Cost: ₹${p.costPrice}`}
//                           </p>
//                         </div>
//                       </div>

//                       <div className="flex items-center gap-2 flex-wrap">
//                         <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-xl border border-slate-300 dark:border-slate-600 text-xs">
//                           <button onClick={() => handleQuickStockAdjust(p, -1)} className="px-2 font-black text-red-500 cursor-pointer">−</button>
//                           <span className="font-bold px-1">Stock: {p.stock}</span>
//                           <button onClick={() => handleQuickStockAdjust(p, 1)} className="px-2 font-black text-emerald-500 cursor-pointer">+</button>
//                         </div>

//                         <button
//                           onClick={() => handleEditProductPrice(p)}
//                           className="bg-slate-200 dark:bg-slate-700 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
//                         >
//                           ✏️ Price
//                         </button>

//                         <label className="cursor-pointer bg-emerald-600/10 text-emerald-500 border border-emerald-500/30 px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1">
//                           <Upload className="w-3.5 h-3.5" /> Photo
//                           <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload product photo" className="hidden" onChange={(e) => handleUpdateProductImage(p.id, e)} />
//                         </label>

//                         <button
//                           onClick={() => handleDeleteSingleProduct(p)}
//                           className="p-1.5 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 cursor-pointer"
//                           title="Delete Item"
//                         >
//                           <Trash2 className="w-4 h-4" />
//                         </button>
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             )}

//             {/* ==================== TAB 6: WORKING RAW MATERIALS & KIT ASSEMBLY ==================== */}
//             {adminTab === 'raw' && (
//               <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
//                 <form onSubmit={handleAddRawMaterial} className="lg:col-span-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 h-fit">
//                   <h3 className="font-bold text-base">⚙️ Add Spare Part / Raw Material</h3>
//                   <p className="text-xs text-slate-400">
//                     Track bags, mic capsules, chargers, and batteries used to assemble complete sets.
//                   </p>
//                   <input
//                     type="text"
//                     placeholder="Part Name (e.g. Dawat Leather Bag)"
//                     value={newRaw.name}
//                     onChange={(e) => setNewRaw({ ...newRaw, name: e.target.value })}
//                     className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                   />
//                   <div className="grid grid-cols-3 gap-2">
//                     <input
//                       type="number"
//                       placeholder="Stock Qty"
//                       value={newRaw.stock}
//                       onChange={(e) => setNewRaw({ ...newRaw, stock: e.target.value })}
//                       className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                     />
//                     <input
//                       type="number"
//                       placeholder="Unit Cost ₹"
//                       value={newRaw.unitCost}
//                       onChange={(e) => setNewRaw({ ...newRaw, unitCost: e.target.value })}
//                       className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                     />
//                     <input
//                       type="number"
//                       placeholder="Used/Kit"
//                       value={newRaw.qtyPerKit}
//                       onChange={(e) => setNewRaw({ ...newRaw, qtyPerKit: e.target.value })}
//                       className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                     />
//                   </div>
//                   <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
//                     + Save Raw Material
//                   </button>
//                 </form>

//                 <div className="lg:col-span-8 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
//                   <div className="flex flex-wrap justify-between items-center gap-2">
//                     <div>
//                       <h3 className="font-bold text-base">Spare Parts Stock & 1-Click Dawat Kit Assembler</h3>
//                       <p className="text-xs text-slate-400">Assembling a kit automatically deducts spare parts and adds +1 to Dawat Mic Complete Set.</p>
//                     </div>
//                     <button
//                       onClick={handleAssembleDawatKit}
//                       className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow cursor-pointer"
//                     >
//                       ⚡ Assemble Dawat Mic Set
//                     </button>
//                   </div>

//                   <div className="space-y-2">
//                     {rawMaterials.map((rm) => (
//                       <div key={rm.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
//                         <div>
//                           <span className="font-bold text-sm">{rm.name}</span>
//                           <p className="text-slate-400">Used per Kit: {rm.qtyPerKit} | Unit Cost: ₹{rm.unitCost}</p>
//                         </div>
//                         <div className="flex items-center gap-2">
//                           <button
//                             onClick={async () => { await db.rawMaterials.update(rm.id, { stock: Math.max(0, rm.stock - 1), updatedAt: new Date().toISOString() }); await refreshAllData(); }}
//                             className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 font-bold cursor-pointer"
//                           >−</button>
//                           <span className="font-black text-emerald-500 text-sm px-2">Stock: {rm.stock}</span>
//                           <button
//                             onClick={async () => { await db.rawMaterials.update(rm.id, { stock: rm.stock + 1, updatedAt: new Date().toISOString() }); await refreshAllData(); }}
//                             className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 font-bold cursor-pointer"
//                           >+</button>
//                         </div>
//                       </div>
//                     ))}
//                   </div>
//                 </div>
//               </div>
//             )}

//             {/* ==================== TAB 7: SHOPKEEPER QRS ==================== */}
//             {adminTab === 'qrs' && (
//               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//                 <form onSubmit={handleAddQr} className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 h-fit">
//                   <h3 className="font-bold text-base">➕ Add Shopkeeper / Partner UPI QR</h3>
//                   <input
//                     type="text"
//                     placeholder="Shopkeeper Name"
//                     value={newQr.name}
//                     onChange={(e) => setNewQr({ ...newQr, name: e.target.value })}
//                     className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                   />
//                   <input
//                     type="text"
//                     placeholder="UPI ID (e.g. 9625035483@ybl)"
//                     value={newQr.upiId}
//                     onChange={(e) => setNewQr({ ...newQr, upiId: e.target.value })}
//                     className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                   />
//                   <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
//                     Save Shopkeeper QR
//                   </button>
//                 </form>
//                 <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
//                   <h3 className="font-bold text-base">Saved QRs</h3>
//                   {qrs.map((q) => (
//                     <div key={q.id} className="p-3 rounded-xl bg-slate-100 dark:bg-slate-700/50 flex justify-between items-center text-xs">
//                       <div>
//                         <p className="font-bold">{q.name}</p>
//                         <p className="text-emerald-500">{q.upiId}</p>
//                       </div>
//                       <button
//                         onClick={async () => { await db.qrs.delete(q.id); await refreshAllData(); }}
//                         className="text-red-400 hover:text-red-500 cursor-pointer"
//                       >
//                         <Trash2 className="w-4 h-4" />
//                       </button>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             )}

//             {/* ==================== TAB 8: REPAIRS ==================== */}
//             {adminTab === 'repairs' && (
//               <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
//                 <h3 className="font-bold text-base">🛠️ Repair Job Sheets</h3>
//                 <form onSubmit={handleAddRepair} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
//                   <input
//                     type="text"
//                     placeholder="Customer Name"
//                     value={newRepair.customerName}
//                     onChange={(e) => setNewRepair({ ...newRepair, customerName: e.target.value })}
//                     className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                   />
//                   <input
//                     type="tel"
//                     placeholder="Mobile"
//                     value={newRepair.customerPhone}
//                     onChange={(e) => setNewRepair({ ...newRepair, customerPhone: e.target.value })}
//                     className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                   />
//                   <input
//                     type="text"
//                     placeholder="Item & Fault Description"
//                     value={newRepair.itemName}
//                     onChange={(e) => setNewRepair({ ...newRepair, itemName: e.target.value })}
//                     className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs sm:col-span-2"
//                   />
//                   <input
//                     type="number"
//                     placeholder="Est. Cost ₹"
//                     value={newRepair.estimatedCost}
//                     onChange={(e) => setNewRepair({ ...newRepair, estimatedCost: e.target.value })}
//                     className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs"
//                   />
//                   <button type="submit" className="sm:col-span-5 bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
//                     + Create Repair Ticket
//                   </button>
//                 </form>
//                 <div className="space-y-2">
//                   {repairs.map((r) => (
//                     <div key={r.id} className="p-3 rounded-xl bg-slate-100 dark:bg-slate-700/50 flex justify-between items-center text-xs">
//                       <div>
//                         <span className="font-black text-emerald-500">{r.tokenNo}</span> — <b>{r.customerName}</b> ({r.customerPhone})
//                         <p className="text-slate-400">{r.itemName} | {r.createdAt}</p>
//                       </div>
//                       <div className="flex items-center gap-2">
//                         <span className="font-bold">₹{r.estimatedCost}</span>
//                         <select
//                           value={r.status}
//                           onChange={async (e) => { await db.repairs.update(r.id, { status: e.target.value, updatedAt: new Date().toISOString(), syncStatus: 'PENDING_SYNC' }); await refreshAllData(); }}
//                           className="bg-white dark:bg-slate-800 rounded px-2 py-1 font-bold"
//                         >
//                           <option value="Received">Received</option>
//                           <option value="In Repair">In Repair</option>
//                           <option value="Ready">Ready</option>
//                           <option value="Delivered">Delivered</option>
//                         </select>
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             )}

//             {/* ==================== TAB 9: DELETE ALL DB (HANDOVER) & CLOUD BACKUP ==================== */}
//             {adminTab === 'backup' && (
//               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//                 <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border-2 border-red-500/40 space-y-4">
//                   <div className="flex items-center gap-2 text-red-500">
//                     <AlertTriangle className="w-6 h-6" />
//                     <h3 className="font-black text-base">Local data maintenance</h3>
//                   </div>
//                   <p className="text-xs text-slate-400 leading-relaxed">
//                     These actions affect this device only. Download a backup before clearing records. Shared cloud data is never replaced by these buttons.
//                   </p>
//                   <div className="space-y-2.5 pt-1">
//                     <button
//                       onClick={handleClearTestBillsOnly}
//                       className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow cursor-pointer"
//                     >
//                       🧹 Clear local transaction history (keep products & QRs)
//                     </button>
//                     <button
//                       onClick={handleWipeEverythingForHandover}
//                       className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow cursor-pointer"
//                     >
//                       <Trash2 className="w-4 h-4" /> Clear local database
//                     </button>
//                     <button
//                       onClick={handleReloadDemoData}
//                       className="w-full bg-slate-200 dark:bg-slate-700 hover:opacity-90 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer"
//                     >
//                       <RotateCcw className="w-3.5 h-3.5" /> Add missing starter catalog and materials
//                     </button>
//                   </div>
//                 </div>

//                 <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
//                   <h3 className="font-bold text-base flex items-center gap-2">
//                     <Database className="w-5 h-5 text-emerald-500" /> 1-Click Backup, Restore & Cloud Sync
//                   </h3>
//                   <p className="text-xs text-slate-400 leading-relaxed">
//                     Download a full JSON backup to your laptop/phone or sync with Supabase PostgreSQL Cloud.
//                   </p>
//                   <div className="flex flex-col gap-2.5 pt-1">
//                     <button
//                       onClick={handleCloudSync}
//                       disabled={syncingCloud}
//                       className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-2 shadow cursor-pointer"
//                     >
//                       <Cloud className="w-4 h-4" /> {syncingCloud ? 'Syncing with Cloud...' : 'Sync Device with Cloud Now'}
//                     </button>
//                     <div className="flex flex-col sm:flex-row gap-2.5">
//                       <button
//                         onClick={handleDownloadBackup}
//                         className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-3 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer"
//                       >
//                         <Download className="w-4 h-4" /> Download Backup (.JSON)
//                       </button>
//                       <label className="flex-1 bg-slate-200 dark:bg-slate-700 font-bold px-4 py-3 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer">
//                         <Upload className="w-4 h-4" /> Restore Backup File
//                         <input type="file" accept=".json" className="hidden" onChange={handleRestoreBackup} />
//                       </label>
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             )}

//           </div>
//         )}
//       </main>

//       {/* ==================== PUBLIC CUSTOMER MULTI-ITEM CART MODAL ==================== */}
//       {showPublicCartModal && (
//         <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
//           <section className="dialog-panel bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4" role="dialog" aria-modal="true" aria-labelledby="public-order-title">
//             <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-3">
//               <h3 className="font-black text-lg flex items-center gap-2">
//                 <ShoppingBag className="w-5 h-5 text-emerald-500" />
//                 <span id="public-order-title">Order request</span>
//               </h3>
//               <button type="button" onClick={() => setShowPublicCartModal(false)} className="p-1 text-slate-400 cursor-pointer" aria-label="Close order request">
//                 <X className="w-5 h-5" />
//               </button>
//             </div>

//             <div className="space-y-2 max-h-60 overflow-y-auto">
//               {publicCart.map((item) => (
//                 <div key={item.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/50 flex justify-between items-center text-xs">
//                   <div>
//                     <p className="font-bold">{item.name}</p>
//                     <p className="text-slate-400">₹{item.displayPrice} x {item.qty}</p>
//                   </div>
//                   <div className="flex items-center gap-2">
//                     <span className="font-black text-emerald-500">₹{item.qty * item.displayPrice}</span>
//                     <button
//                       type="button"
//                       onClick={() => setPublicCart(prev => prev.filter(i => i.id !== item.id))}
//                       className="text-red-400 cursor-pointer"
//                       aria-label={`Remove ${item.name} from cart`}
//                     >
//                       ✕
//                     </button>
//                   </div>
//                 </div>
//               ))}
//             </div>

//             <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
//               <label className="block space-y-1 text-xs font-semibold text-slate-500">
//                 Name
//                 <input type="text" maxLength={100} autoComplete="name" value={publicCustomerName} onChange={(e) => setPublicCustomerName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs outline-none" />
//               </label>
//               <label className="block space-y-1 text-xs font-semibold text-slate-500">
//                 Mobile number
//                 <input type="tel" inputMode="tel" autoComplete="tel" maxLength={18} value={publicCustomerPhone} onChange={(e) => setPublicCustomerPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs outline-none" />
//               </label>
//               <label className="block space-y-1 text-xs font-semibold text-slate-500">
//                 Delivery note (optional)
//                 <input type="text" maxLength={300} value={publicCustomerAddress} onChange={(e) => setPublicCustomerAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs outline-none" />
//               </label>
//               <div className="flex justify-between items-center text-base font-black pt-1">
//                 <span>Estimated total:</span>
//                 <span className="text-emerald-500">₹{publicCartTotal}</span>
//               </div>
//               <p className="text-[11px] text-slate-400">This is a request for shop confirmation, not a payment or confirmed sale.</p>
//               {publicOrderError && <p className="rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-400" role="alert">{publicOrderError}</p>}
//               {publicOrderConfirmation && <p className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-500" role="status">{publicOrderConfirmation}</p>}
//               {whatsappFollowupUrl && (
//                 <a href={whatsappFollowupUrl} target="_blank" rel="noreferrer" className="block rounded-xl border border-emerald-500/30 px-3 py-2 text-center text-xs font-bold text-emerald-500">
//                   Continue to WhatsApp
//                 </a>
//               )}
//               <button
//                 type="button"
//                 onClick={sendPublicCartToWhatsApp}
//                 disabled={publicCart.length === 0 || sendingPublicOrder}
//                 className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs shadow cursor-pointer"
//               >
//                 {sendingPublicOrder ? 'Saving request…' : 'Save request & open WhatsApp'}
//               </button>
//               {publicOrderError && publicCart.length > 0 && (
//                 <a
//                   href={`https://wa.me/${SHOP_CONFIG.primaryWhatsApp}?text=${encodeURIComponent(`Hello, I would like to ask about: ${publicCart.map((item) => `${item.qty} × ${item.name}`).join(', ')}.`)}`}
//                   target="_blank"
//                   rel="noreferrer"
//                   className="block text-center text-xs font-semibold text-slate-500 underline"
//                 >
//                   Message the shop instead (not saved as an order)
//                 </a>
//               )}
//             </div>
//           </section>
//         </div>
//       )}

//       {!isAdmin && (
//         <nav className="public-bottom-nav mobile-dock fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-[0_-8px_24px_rgba(15,23,42,0.12)] lg:hidden" aria-label="Mobile navigation">
//           <div className="max-w-xl mx-auto px-3 py-2 flex items-center justify-around gap-1">
//             <img
//               src="/favicon.ico"
//               alt={`${SHOP_CONFIG.name} icon`}
//               className="w-8 h-8 rounded-lg border border-emerald-500/30 shrink-0 object-cover"
//             />
//             {[
//               { id: 'store', label: 'Catalog', icon: Store },
//               { id: 'track', label: 'Track', icon: Wrench },
//               { id: 'about', label: 'About', icon: Info }
//             ].map(({ id, label, icon: Icon }) => (
//               <button
//                 key={id}
//                 onClick={() => setPublicSection(id)}
//                 className={`flex-1 max-w-28 flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
//                   publicSection === id
//                     ? 'bg-emerald-600 text-white'
//                     : 'text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
//                 }`}
//               >
//                 <Icon className="w-4 h-4" />
//                 {label}
//               </button>
//             ))}
//             <button
//               onClick={() => publicCart.length > 0 && setShowPublicCartModal(true)}
//               className={`flex-1 max-w-28 flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-bold transition cursor-pointer ${
//                 publicCart.length > 0 ? 'text-amber-500 hover:bg-amber-500/10' : 'text-slate-400'
//               }`}
//               aria-label="Open cart"
//             >
//               <ShoppingBag className="w-4 h-4" />
//               Cart{publicCart.length > 0 ? ` (${publicCart.reduce((s, i) => s + i.qty, 0)})` : ''}
//             </button>
//           </div>
//         </nav>
//       )}

//       {/* ==================== FOOTER ==================== */}
//       <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-6 mt-12">
//         <div className="max-w-7xl mx-auto w-full min-w-0 px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
//           <div className="flex w-full max-w-full items-center gap-3 min-w-0">
//             <img
//               src="/favicon.ico"
//               alt={`${SHOP_CONFIG.name} icon`}
//               className="w-9 h-9 rounded-lg border border-emerald-500/30 shrink-0 object-cover"
//             />
//             <div className="min-w-0 max-w-full">
//               <span className="font-bold text-slate-800 dark:text-slate-200">{SHOP_CONFIG.name} ({SHOP_CONFIG.tagline})</span>
//               <p className="truncate">{SHOP_CONFIG.address}</p>
//             </div>
//           </div>
//           <div className="w-full min-w-0 max-w-full text-center sm:text-right">
//             <p>📞 {SHOP_CONFIG.phones.join(' | ')}</p>
//             <p className="text-[11px] text-slate-400 mt-0.5">Offline-First Cross-Platform Suite (Windows • Android • iOS)</p>
//           </div>
//         </div>
//       </footer>

//       {/* ==================== ADMIN LOGIN MODAL ==================== */}
//       {showLoginModal && (
//         <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
//           <form
//             onSubmit={handleAdminLogin}
//             className="dialog-panel bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-sm w-full border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4"
//           >
//             <div className="flex justify-between items-center">
//               <h3 className="font-black text-lg">🔒 Owner / Son Admin Login</h3>
//               <button type="button" onClick={() => setShowLoginModal(false)} className="text-xs text-slate-400 cursor-pointer">Close</button>
//             </div>
//             <div>
//               <label className="text-xs text-slate-400">Admin Email</label>
//               <input
//                 type="email"
//                 value={loginEmail}
//                 onChange={(e) => setLoginEmail(e.target.value)}
//                 className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold mt-1 outline-none"
//               />
//             </div>
//             <div>
//               <label className="text-xs text-slate-400">Admin Password</label>
//               <input
//                 type="password"
//                 value={loginPin}
//                 onChange={(e) => setLoginPin(e.target.value)}
//                 className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold mt-1 outline-none"
//               />
//             </div>
//             {loginError && <p className="text-xs font-semibold text-red-500">{loginError}</p>}
//             <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl text-xs shadow cursor-pointer">
//               Unlock Admin Suite
//             </button>
//           </form>
//         </div>
//       )}
//     </div>
//   );
// }
// src/app/page.js
'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Fuse from 'fuse.js';
import {
  Search, Mic, Sun, Moon, Lock, Unlock, Eye, EyeOff, ShoppingCart,
  Trash2, Upload, Printer, Send, Mail, Wrench,
  Package, QrCode, Layers, ShieldCheck, Phone, MapPin, Image as ImageIcon,
  BookOpen, TrendingUp, FileText, Download, Database, History,
  Store, Info, Compass, AlertTriangle, RotateCcw, Wallet, Award,
  Cloud, Smartphone, ShoppingBag, X, ChevronLeft, ChevronRight,
  LayoutDashboard, Tag, Star, User
} from 'lucide-react';
import {
  db,
  initDatabase,
  SHOP_CONFIG,
  clearTestTransactionsOnly,
  wipeEntireDatabaseClean,
  reloadDefaultShopData
} from '@/lib/db';
import { generateInvoicePDF } from '@/lib/pdfGenerator';
import { syncDeviceWithCloud } from '@/lib/cloudSync';
import { calculatePayment } from '@/lib/finance';
import { compressImageFile } from '@/lib/imageUtils';
import {
  ProductDetailModal,
  CustomerAuthWalletModal,
  getPricingMeta
} from '@/components/StorefrontModals';

export default function MujahidElectronicApp() {
  // Navigation & Theme State
  const [darkMode, setDarkMode] = useState(true);
  const [lang, setLang] = useState('en');
  const [publicSection, setPublicSection] = useState('store'); // 'store' | 'track' | 'about'
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [priceFilter, setPriceFilter] = useState('ALL'); // 'ALL' | 'UNDER_500' | '500_1500' | 'ABOVE_1500'
  const [sortBy, setSortBy] = useState('FEATURED'); // 'FEATURED' | 'PRICE_ASC' | 'PRICE_DESC' | 'DISCOUNT'
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Admin & Auth State
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminTab, setAdminTab] = useState('pos');
  const [adminNavCollapsed, setAdminNavCollapsed] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isOnline, setIsOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [sendingEmail, setSendingEmail] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [todayStr, setTodayStr] = useState('');
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const autoSyncTimer = useRef(null);
  const syncInFlight = useRef(false);
  const isAdminRef = useRef(false);
  const isOnlineRef = useRef(isOnline);

  // Customer Account & Wallet State
  const [currentCustomer, setCurrentCustomer] = useState(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);

  // Public Website Customer Multi-Item Cart + Coupon + Wallet
  const [publicCart, setPublicCart] = useState([]);
  const [showPublicCartModal, setShowPublicCartModal] = useState(false);
  const [publicCustomerName, setPublicCustomerName] = useState('');
  const [publicCustomerPhone, setPublicCustomerPhone] = useState('');
  const [publicCustomerAddress, setPublicCustomerAddress] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [useWalletInCart, setUseWalletInCart] = useState(false);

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

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [publicTrackQuery, setPublicTrackQuery] = useState('');
  const [warrantySearchPhone, setWarrantySearchPhone] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showSecretCost, setShowSecretCost] = useState(false);

  // Admin POS Cart & Checkout States
  const [cart, setCart] = useState([]);
  const [custName, setCustName] = useState(SHOP_CONFIG.defaultTestCustomer.name);
  const [custPhone, setCustPhone] = useState(SHOP_CONFIG.defaultTestCustomer.phone);
  const [custEmail, setCustEmail] = useState(SHOP_CONFIG.defaultTestCustomer.email);
  const [extraDiscount, setExtraDiscount] = useState(0);
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [cashPaidInput, setCashPaidInput] = useState('');
  const [upiPaidInput, setUpiPaidInput] = useState('');
  const [otherPaidInput, setOtherPaidInput] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [selectedQrId, setSelectedQrId] = useState(1);

  // Admin Forms
  const [newProd, setNewProd] = useState({
    name: '', hi: '', ur: '', category: 'Portable PA & Mics', keywords: '',
    displayPrice: '', mrp: '', minPrice: '', costPrice: '', stock: '',
    warranty: '6 Months Warranty', description: '',
    isLegacyStock: false, arrivalDate: '', image: '', images: []
  });
  const [newQr, setNewQr] = useState({ name: '', upiId: '', customQrImage: '' });
  const [newRepair, setNewRepair] = useState({
    customerName: 'Test Customer',
    customerPhone: '9625035483',
    customerEmail: 'pluakalu@gmail.com',
    itemName: '',
    estimatedCost: '',
    advancePaid: ''
  });
  const [newExpense, setNewExpense] = useState({ title: '', amount: '', category: 'Shop Kharcha' });
  const [newRaw, setNewRaw] = useState({ name: '', stock: '', unitCost: '', qtyPerKit: '1' });
  const [newCoupon, setNewCoupon] = useState({ code: '', type: 'PERCENT', value: '10', minOrder: '300' });

  const refreshAllData = useCallback(async () => {
    const [p, q, r, inv, kh, exp, raw, ord, cp, rv, rd] = await Promise.all([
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
      db.redeemRequests.reverse().toArray()
    ]);
    setProducts(p);
    setQrs(q);
    setRepairs(r);
    setInvoices(inv);
    setKhataList(kh);
    setExpenses(exp);
    setRawMaterials(raw);
    setOrders(ord);
    setCoupons(cp);
    setReviewRequests(rv);
    setRedeemRequests(rd);
    if (q.length > 0 && !selectedQrId) setSelectedQrId(q[0].id);

    // Refresh logged-in customer wallet balance if active
    const savedPhone = typeof window !== 'undefined' ? localStorage.getItem('meg_customer_phone') : null;
    if (savedPhone) {
      const cust = await db.customers.where('phone').equals(savedPhone).first();
      if (cust) setCurrentCustomer(cust);
    }
  }, [selectedQrId]);

  const runCloudSync = useCallback(async ({ replaceCloud = false, notify = false } = {}) => {
    if (syncInFlight.current || !isAdminRef.current || !isOnlineRef.current) return { success: false };
    syncInFlight.current = true;
    setSyncingCloud(true);
    try {
      const result = await syncDeviceWithCloud({ replaceCloud });
      if (result.success) await refreshAllData();
      if (notify) alert(result.message);
      return result;
    } finally {
      syncInFlight.current = false;
      setSyncingCloud(false);
    }
  }, [refreshAllData]);

  const scheduleAutoSync = useCallback(() => {
    if (!isAdminRef.current || !isOnlineRef.current || syncInFlight.current) return;
    window.clearTimeout(autoSyncTimer.current);
    autoSyncTimer.current = window.setTimeout(() => {
      runCloudSync();
    }, 1200);
  }, [runCloudSync]);

  // Client Initialization + Offline Service Worker + Install App Prompt
  useEffect(() => {
    const todayTimer = window.setTimeout(() => setTodayStr(new Date().toISOString().slice(0, 10)), 0);

    const setup = async () => {
      try {
        await initDatabase();
        await refreshAllData();
      } catch (error) {
        console.error('Shop data could not be loaded:', error);
      } finally {
        setIsCatalogReady(true);
      }
      try {
        const response = await fetch('/api/auth/session');
        const session = await response.json();
        setIsAdmin(session.authenticated === true);
        isAdminRef.current = session.authenticated === true;
        if (session.authenticated === true) scheduleAutoSync();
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
  }, [refreshAllData, scheduleAutoSync]);

  useEffect(() => {
    isAdminRef.current = isAdmin;
    if (!isAdmin) return undefined;
    scheduleAutoSync();
    const interval = window.setInterval(scheduleAutoSync, 15000);
    return () => window.clearInterval(interval);
  }, [isAdmin, scheduleAutoSync]);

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
        '• On Windows Laptop (Chrome/Edge): Click the Install icon in the right side of the address bar.\n' +
        '• On Android Chrome: Tap ⋮ (Menu) -> "Add to Home screen / Install app".\n' +
        '• On iPhone (Safari): Tap Share -> "Add to Home Screen".'
      );
    }
  };

  const handleCloudSync = async () => {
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

    if (!isAdmin && priceFilter !== 'ALL') {
      baseList = baseList.filter((p) => {
        const price = Number(p.displayPrice) || 0;
        if (priceFilter === 'UNDER_500') return price < 500;
        if (priceFilter === '500_1500') return price >= 500 && price <= 1500;
        if (priceFilter === 'ABOVE_1500') return price > 1500;
        return true;
      });
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const fuse = new Fuse(baseList, {
        keys: ['name', 'hi', 'ur', 'keywords', 'category'],
        threshold: 0.45,
        ignoreLocation: true,
        minMatchCharLength: 2
      });
      const fuseResults = fuse.search(q).map(r => r.item);

      const subResults = baseList.filter(p => {
        const hay = `${p.name} ${p.hi || ''} ${p.ur || ''} ${p.keywords || ''}`.toLowerCase();
        if (hay.includes(q)) return true;
        const tokens = q.split(/\s+/);
        return tokens.every(token => {
          let tIdx = 0;
          for (let i = 0; i < hay.length && tIdx < token.length; i++) {
            if (hay[i] === token[tIdx]) tIdx++;
          }
          return tIdx === token.length;
        });
      });

      const combined = [...fuseResults];
      subResults.forEach(item => {
        if (!combined.some(c => c.id === item.id)) combined.push(item);
      });
      baseList = combined;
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

  const featuredProducts = useMemo(
    () => products.filter(product => product.image).slice(0, 6),
    [products]
  );
  const activeFeaturedProduct = featuredProducts.length
    ? featuredProducts[featuredIndex % featuredProducts.length]
    : null;

  useEffect(() => {
    if (featuredProducts.length < 2) return undefined;
    const carouselTimer = window.setInterval(() => {
      setFeaturedIndex(index => (index + 1) % featuredProducts.length);
    }, 5000);
    return () => window.clearInterval(carouselTimer);
  }, [featuredProducts.length]);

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

  // ================= CUSTOMER AUTH, GOOGLE REVIEW ₹50 WALLET & REDEEM =================
  const handleCustomerSignup = async ({ name, phone, email, password }) => {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length < 10) return alert('Please enter a valid 10-digit mobile number.');
    const existing = await db.customers.where('phone').equals(cleanPhone).first();
    if (existing) return alert('Account already exists for this mobile number. Please login!');
    const now = new Date().toISOString();
    const customer = {
      name: name.trim(),
      phone: cleanPhone,
      email: email.trim(),
      password,
      walletBalance: 0,
      createdAt: now,
      updatedAt: now
    };
    await db.customers.add(customer);
    localStorage.setItem('meg_customer_phone', cleanPhone);
    setCurrentCustomer(customer);
    setPublicCustomerName(customer.name);
    setPublicCustomerPhone(customer.phone);
    alert('✅ Account created! Leave a Google Maps review to earn ₹50 in your wallet.');
    await refreshAllData();
  };

  const handleCustomerLogin = async ({ phone, password }) => {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    const cust = await db.customers.where('phone').equals(cleanPhone).first();
    if (!cust || cust.password !== password) {
      return alert('Invalid mobile number or password.');
    }
    localStorage.setItem('meg_customer_phone', cleanPhone);
    setCurrentCustomer(cust);
    setPublicCustomerName(cust.name);
    setPublicCustomerPhone(cust.phone);
    setShowCustomerModal(false);
  };

  const handleCustomerLogout = () => {
    localStorage.removeItem('meg_customer_phone');
    setCurrentCustomer(null);
    setUseWalletInCart(false);
    setShowCustomerModal(false);
  };

  const handleSubmitGoogleReview = async (reviewerName) => {
    if (!currentCustomer) return;
    if (!reviewerName.trim()) return alert('Enter the name you used on Google Maps.');
    await db.reviewRequests.add({
      customerPhone: currentCustomer.phone,
      customerName: currentCustomer.name,
      reviewerName: reviewerName.trim(),
      rewardAmount: 50,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    await refreshAllData();
    alert('✅ Review submitted! Once verified by Mujahid Electronic Goods, ₹50 will be credited to your wallet.');
  };

  const handleRequestRedeem = async (upiId) => {
    if (!currentCustomer || (currentCustomer.walletBalance || 0) < 50) return;
    if (!upiId.trim()) return alert('Please enter your UPI ID.');
    await db.redeemRequests.add({
      customerPhone: currentCustomer.phone,
      customerName: currentCustomer.name,
      upiId: upiId.trim(),
      amount: currentCustomer.walletBalance,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    await refreshAllData();
    alert(`✅ Redeem request for ₹${currentCustomer.walletBalance} to ${upiId.trim()} submitted!`);
  };

  // ================= PUBLIC CUSTOMER MULTI-ITEM CART + COUPON + WALLET =================
  const addToPublicCart = (prod) => {
    setPublicCart(prev => {
      const exists = prev.find(i => i.id === prod.id);
      const requestedQty = (exists?.qty || 0) + 1;
      const availableStock = Number(prod.stock) || 0;
      if (requestedQty > availableStock) {
        alert(
          availableStock > 0
            ? `Only ${availableStock} unit${availableStock === 1 ? '' : 's'} of "${prod.name}" are currently available.`
            : `"${prod.name}" is currently unavailable.`
        );
        return prev;
      }
      if (exists) return prev.map(i => i.id === prod.id ? { ...i, qty: requestedQty } : i);
      return [...prev, { ...prod, qty: 1 }];
    });
  };

  const publicCartSubtotal = publicCart.reduce((sum, i) => sum + i.qty * i.displayPrice, 0);

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (publicCartSubtotal < (appliedCoupon.minOrder || 0)) return 0;
    if (appliedCoupon.type === 'PERCENT') {
      return Math.round((publicCartSubtotal * appliedCoupon.value) / 100);
    }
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
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.active !== false);
    if (!found) return alert('Invalid or expired coupon code.');
    if (publicCartSubtotal < (found.minOrder || 0)) {
      return alert(`Minimum order of ₹${found.minOrder} required for coupon ${found.code}.`);
    }
    setAppliedCoupon(found);
  };

  const handlePublicBuyNow = (prod) => {
    if ((Number(prod.stock) || 0) < 1) {
      alert(`"${prod.name}" is currently unavailable. Please contact us for availability.`);
      return;
    }
    const message = `Salam! I want to buy *${prod.name}* (Price: ₹${prod.displayPrice}).`;
    window.open(`https://wa.me/${SHOP_CONFIG.primaryWhatsApp}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const sendPublicCartToWhatsApp = async () => {
    if (publicCart.length === 0) return;
    const finalName = (publicCustomerName || currentCustomer?.name || '').trim();
    const finalPhone = (publicCustomerPhone || currentCustomer?.phone || '').trim();
    if (!finalName || !finalPhone) {
      alert('Please enter your name and mobile number before placing the order.');
      return;
    }
    const now = new Date();
    const orderNo = `ORD-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${now.getTime().toString().slice(-6)}`;
    const order = {
      orderNo,
      customerName: finalName,
      customerPhone: finalPhone,
      address: publicCustomerAddress.trim(),
      items: publicCart.map(({ id, name, qty, displayPrice }) => ({ id, name, qty, displayPrice })),
      subtotal: publicCartSubtotal,
      couponCode: appliedCoupon?.code || '',
      couponDiscount,
      walletUsed: walletDiscount,
      total: publicCartFinalTotal,
      status: 'NEW',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
    };
    await db.orders.add(order);

    if (walletDiscount > 0 && currentCustomer) {
      const updatedBal = Math.max(0, (currentCustomer.walletBalance || 0) - walletDiscount);
      await db.customers.update(currentCustomer.id, { walletBalance: updatedBal, updatedAt: now.toISOString() });
    }

    let msg = `Assalamu Alaikum *${SHOP_CONFIG.name} (${SHOP_CONFIG.brand})*!\n`;
    msg += `Order No: *${orderNo}*\n`;
    msg += `--------------------------------\n`;
    publicCart.forEach((item, idx) => {
      msg += `${idx + 1}. *${item.name}* (${item.qty} x ₹${item.displayPrice}) = *₹${item.qty * item.displayPrice}*\n`;
    });
    msg += `--------------------------------\n`;
    if (couponDiscount > 0) msg += `Coupon (${appliedCoupon.code}): -₹${couponDiscount}\n`;
    if (walletDiscount > 0) msg += `Wallet Applied: -₹${walletDiscount}\n`;
    msg += `*FINAL ORDER TOTAL: ₹${publicCartFinalTotal}*\n`;
    msg += `Customer: ${finalName} (${finalPhone})\n`;
    if (publicCustomerAddress) msg += `Address / Note: ${publicCustomerAddress}\n`;
    window.open(`https://wa.me/${SHOP_CONFIG.primaryWhatsApp}?text=${encodeURIComponent(msg)}`, '_blank');

    setPublicCart([]);
    setAppliedCoupon(null);
    setCouponInput('');
    setUseWalletInCart(false);
    setShowPublicCartModal(false);
    await refreshAllData();
  };

  // ================= COMPRESSED IMAGE & INLINE STOCK HANDLERS =================
  const handleUpdateProductImage = async (productId, event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    const compressedList = await Promise.all(files.slice(0, 4).map((f) => compressImageFile(f)));
    const existing = await db.products.get(productId);
    const mergedGallery = Array.from(new Set([...compressedList, ...(existing?.images || [])])).slice(0, 5);
    await db.products.update(productId, {
      image: compressedList[0],
      images: mergedGallery,
      updatedAt: new Date().toISOString()
    });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleQuickStockAdjust = async (prod, delta) => {
    const nextStock = Math.max(0, (Number(prod.stock) || 0) + delta);
    const now = new Date().toISOString();
    await db.transaction('rw', db.products, db.stockMovements, db.auditLogs, async () => {
      await db.products.update(prod.id, { stock: nextStock, updatedAt: now });
      await db.stockMovements.add({
        productId: prod.id,
        type: 'ADJUSTMENT',
        quantity: nextStock - (Number(prod.stock) || 0),
        previousStock: Number(prod.stock) || 0,
        newStock: nextStock,
        createdAt: now,
        syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
      });
      await db.auditLogs.add({
        action: 'ADJUST_STOCK',
        entityType: 'product',
        entityId: prod.id,
        createdAt: now,
        syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
      });
    });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleEditProductPrice = async (prod) => {
    const newFixed = prompt(`Enter Fixed Selling Price for "${prod.name}":`, prod.displayPrice);
    if (newFixed === null) return;
    const newMrp = prompt(`Enter MRP (Strikethrough Price) for "${prod.name}":`, prod.mrp || getPricingMeta(prod).mrp);
    const newCost = prompt(`Enter Secret Cost Price for "${prod.name}":`, prod.costPrice);
    await db.products.update(prod.id, {
      displayPrice: Number(newFixed) || prod.displayPrice,
      mrp: newMrp !== null ? Number(newMrp) : prod.mrp,
      costPrice: newCost !== null ? Number(newCost) : prod.costPrice,
      updatedAt: new Date().toISOString()
    });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleDeleteSingleProduct = async (prod) => {
    if (!confirm(`Delete "${prod.name}" from stock?`)) return;
    await db.products.delete(prod.id);
    await refreshAllData();
    scheduleAutoSync();
  };

  // ================= ADMIN COUPON & WALLET APPROVAL HANDLERS =================
  const handleAddCoupon = async (e) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return alert('Enter Coupon Code!');
    await db.coupons.put({
      code: newCoupon.code.trim().toUpperCase(),
      type: newCoupon.type,
      value: Number(newCoupon.value) || 0,
      minOrder: Number(newCoupon.minOrder) || 0,
      active: true,
      updatedAt: new Date().toISOString()
    });
    setNewCoupon({ code: '', type: 'PERCENT', value: '10', minOrder: '300' });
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
  const handleAddRawMaterial = async (e) => {
    e.preventDefault();
    if (!newRaw.name) return alert('Enter Raw Material / Spare Part Name!');
    await db.rawMaterials.add({
      name: newRaw.name,
      stock: Number(newRaw.stock) || 0,
      unitCost: Number(newRaw.unitCost) || 0,
      qtyPerKit: Number(newRaw.qtyPerKit) || 1,
      updatedAt: new Date().toISOString()
    });
    setNewRaw({ name: '', stock: '', unitCost: '', qtyPerKit: '1' });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleAssembleDawatKit = async () => {
    const kitsToBuild = Number(prompt('How many complete "Dawat Mic Sets" do you want to assemble?', '1')) || 0;
    if (kitsToBuild <= 0) return;
    for (const rm of rawMaterials) {
      const needed = (rm.qtyPerKit || 1) * kitsToBuild;
      if (rm.stock < needed) return alert(`Not enough "${rm.name}"! Needed: ${needed}, Available: ${rm.stock}`);
    }
    for (const rm of rawMaterials) {
      const needed = (rm.qtyPerKit || 1) * kitsToBuild;
      await db.rawMaterials.update(rm.id, { stock: rm.stock - needed, updatedAt: new Date().toISOString() });
    }
    const dawatProd = products.find(p => p.name.toLowerCase().includes('dawat mic'));
    if (dawatProd) {
      await db.products.update(dawatProd.id, {
        stock: (Number(dawatProd.stock) || 0) + kitsToBuild,
        arrivalDate: `Assembled on ${new Date().toLocaleString('en-IN')}`,
        updatedAt: new Date().toISOString()
      });
    }
    await refreshAllData();
    scheduleAutoSync();
    alert(`✅ Assembled ${kitsToBuild} Dawat Mic Set(s)!`);
  };

  // ================= ADMIN LOGIN =================
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPin })
      });
      const result = await response.json();
      if (!response.ok) {
        setLoginError(result.message || 'Unable to sign in.');
        return;
      }
      setIsAdmin(true);
      setShowLoginModal(false);
      setLoginPin('');
    } catch {
      setLoginError('Unable to reach the authentication service.');
    }
  };

  const handleAdminLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setIsAdmin(false);
    setShowSecretCost(false);
    setCart([]);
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

  const activeQr = qrs.find(q => Number(q.id) === Number(selectedQrId)) || qrs[0] || {
    name: 'Mujahid Electronic Goods',
    upiId: '9625035483@ybl',
    customQrImage: ''
  };

  const dynamicQrUrl = activeQr.customQrImage
    ? activeQr.customQrImage
    : `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
        `upi://pay?pa=${activeQr.upiId}&pn=${encodeURIComponent(activeQr.name)}&am=${paidAmount > 0 ? paidAmount : finalPayable}&cu=INR`
      )}`;

  // ================= SAVE INVOICE + KHATA LEDGER =================
  const saveInvoiceToDb = async () => {
    if (cart.length === 0) {
      alert('Add at least 1 product to the bill first!');
      return null;
    }
    const now = new Date();
    const invoiceNo = `MEG-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${now.getTime().toString().slice(-6)}-${Math.floor(Math.random() * 100).toString().padStart(2, '0')}`;
    const createdAt = now.toLocaleString('en-IN');
    const dateOnly = now.toLocaleDateString('en-IN');
    const dateKey = now.toISOString().slice(0, 10);
    const updatedAt = now.toISOString();

    const invoiceData = {
      invoiceNo,
      customerName: custName || 'Walk-in Customer',
      customerPhone: custPhone || '9625035483',
      customerEmail: custEmail || 'pluakalu@gmail.com',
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
      qrUsed: activeQr.name,
      upiIdUsed: activeQr.upiId,
      createdAt,
      createdAtIso: now.toISOString(),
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
              productId: item.id,
              type: 'SALE',
              quantity: -item.qty,
              previousStock: availableStock,
              newStock,
              referenceId: invoiceNo,
              createdAt: updatedAt,
              syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
            });
          }

          if (udhaarAmount > 0) {
            const cleanPhone = (custPhone || '9625035483').trim();
            const existingKhata = await db.khata.where('customerPhone').equals(cleanPhone).first();
            if (existingKhata) {
              await db.khata.update(existingKhata.id, {
                customerName: custName || existingKhata.customerName,
                totalUdhaar: (existingKhata.totalUdhaar || 0) + udhaarAmount,
                updatedAt
              });
            } else {
              await db.khata.add({
                customerName: custName || 'Customer',
                customerPhone: cleanPhone,
                customerEmail: custEmail || 'pluakalu@gmail.com',
                totalUdhaar: udhaarAmount,
                updatedAt
              });
            }
            await db.khataTransactions.add({
              customerPhone: cleanPhone,
              customerName: custName || 'Customer',
              type: 'CREDIT',
              amount: udhaarAmount,
              invoiceNo,
              createdAt: updatedAt,
              syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
            });
          }

          await db.auditLogs.add({
            action: 'CREATE',
            entityType: 'invoice',
            entityId: invoiceNo,
            createdAt: updatedAt,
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
    setExtraDiscount(0);
    setPaidAmountInput('');
    setCashPaidInput('');
    setUpiPaidInput('');
    setOtherPaidInput('');
  };

  const buildBillText = (inv) => {
    let text = `*${SHOP_CONFIG.name} (${SHOP_CONFIG.brand})*\n`;
    text += `${SHOP_CONFIG.address}\n`;
    text += `Phone: ${SHOP_CONFIG.phones.join(', ')}\n`;
    text += `--------------------------------\n`;
    text += `Bill No: *${inv.invoiceNo}* | Date: ${inv.createdAt}\n`;
    text += `Customer: ${inv.customerName} (${inv.customerPhone})\n`;
    text += `--------------------------------\n`;
    inv.items.forEach((item, idx) => {
      text += `${idx + 1}. *${item.name}* (${item.warranty || 'Standard'})\n   ${item.qty} x ₹${item.negotiatedPrice} = *₹${item.qty * item.negotiatedPrice}*\n`;
    });
    text += `--------------------------------\n`;
    text += `*FINAL BILL: ₹${inv.finalPayable}*\n`;
    text += `Paid Now: *₹${inv.paidAmount}* (${inv.paymentMode})\n`;
    if (inv.udhaarAmount > 0) text += `*BALANCE UDHAAR (DUE): ₹${inv.udhaarAmount}*\n`;
    text += `Pay via UPI: *${inv.upiIdUsed}* (${inv.qrUsed})\n`;
    text += `Thank you for shopping at Mujahid Electronic Goods!`;
    return text;
  };

  const handleSaveAndWhatsApp = async () => {
    const inv = await saveInvoiceToDb();
    if (!inv) return;
    const msg = buildBillText(inv);
    const cleanPhone = (custPhone || '9625035483').replace(/\D/g, '').slice(-10);
    window.open(`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    resetCartAfterSale();
  };

  const handleSaveAndEmail = async () => {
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
          `mailto:${inv.customerEmail}?cc=saqib29abubakar@gmail.com&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`,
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

  // ================= KHATA & EXPENSES =================
  const handleSettleKhata = async (khataItem) => {
    const amountStr = prompt(`Enter amount received from ${khataItem.customerName} (Due: ₹${khataItem.totalUdhaar}):`, khataItem.totalUdhaar);
    if (!amountStr) return;
    const received = Number(amountStr) || 0;
    if (received <= 0) return alert('Enter an amount greater than zero.');
    const newBalance = Math.max(0, khataItem.totalUdhaar - received);
    const now = new Date();
    await db.transaction('rw', db.khata, db.khataTransactions, async () => {
      if (newBalance === 0) await db.khata.delete(khataItem.id);
      else await db.khata.update(khataItem.id, { totalUdhaar: newBalance, updatedAt: now.toISOString() });
      await db.khataTransactions.add({
        customerPhone: khataItem.customerPhone,
        customerName: khataItem.customerName,
        type: 'PAYMENT',
        amount: Math.min(received, khataItem.totalUdhaar),
        paymentMode: 'CASH_OR_UPI',
        createdAt: now.toISOString(),
        syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
      });
    });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!newExpense.title || !newExpense.amount) return alert('Enter Expense Reason & Amount!');
    const now = new Date();
    await db.expenses.add({
      title: newExpense.title,
      amount: Number(newExpense.amount) || 0,
      category: newExpense.category,
      dateOnly: now.toLocaleDateString('en-IN'),
      dateKey: now.toISOString().slice(0, 10),
      createdAt: now.toLocaleString('en-IN'),
      createdAtIso: now.toISOString(),
      updatedAt: now.toISOString(),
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
  const todayExpensesList = expenses.filter(exp => todayStr && (exp.dateKey === todayStr || exp.dateOnly === todayDisplayStr));
  const todayTotalSales = todayInvoices.reduce((s, i) => s + (i.finalPayable || 0), 0);
  const todayCashCollected = todayInvoices.reduce((s, i) => s + (i.paymentBreakdown?.cash ?? (i.paymentMode === 'CASH' ? i.paidAmount || 0 : 0)), 0);
  const todayUpiCollected = todayInvoices.reduce((s, i) => s + (i.paymentBreakdown?.upi ?? (i.paymentMode === 'UPI' ? i.paidAmount || 0 : 0)), 0);
  const todayUdhaarGiven = todayInvoices.reduce((s, i) => s + (i.udhaarAmount || 0), 0);
  const todayTotalExpenses = todayExpensesList.reduce((s, e) => s + (e.amount || 0), 0);
  const netCashInGalla = todayCashCollected - todayTotalExpenses;
  const todayNetProfit = todayInvoices.reduce((s, i) => s + (i.secretProfit || 0), 0) - todayTotalExpenses;
  const totalMarketUdhaarPending = khataList.reduce((s, k) => s + (k.totalUdhaar || 0), 0);
  const lowStockProducts = products.filter(product => Number(product.stock) <= 3);
  const pendingRepairs = repairs.filter(repair => !['Delivered', 'Collected', 'Completed'].includes(repair.status));
  const recentInvoices = invoices.slice(0, 5);
  const pendingWalletActions = reviewRequests.filter(r => r.status === 'PENDING').length + redeemRequests.filter(r => r.status === 'PENDING').length;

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
      redeemRequests: await db.redeemRequests.toArray()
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
      if (data.products) { await db.products.clear(); await db.products.bulkPut(data.products); }
      if (data.invoices) { await db.invoices.clear(); await db.invoices.bulkPut(data.invoices); }
      if (data.khata) { await db.khata.clear(); await db.khata.bulkPut(data.khata); }
      if (data.repairs) { await db.repairs.clear(); await db.repairs.bulkPut(data.repairs); }
      if (data.expenses) { await db.expenses.clear(); await db.expenses.bulkPut(data.expenses); }
      if (data.rawMaterials) { await db.rawMaterials.clear(); await db.rawMaterials.bulkPut(data.rawMaterials); }
      if (data.qrs) { await db.qrs.clear(); await db.qrs.bulkPut(data.qrs); }
      if (data.orders) { await db.orders.clear(); await db.orders.bulkPut(data.orders); }
      if (data.customers) { await db.customers.clear(); await db.customers.bulkPut(data.customers); }
      if (data.coupons) { await db.coupons.clear(); await db.coupons.bulkPut(data.coupons); }
      await refreshAllData();
      scheduleAutoSync();
      alert('✅ Full Shop Database Restored Successfully!');
    } catch {
      alert('Invalid backup file.');
    }
  };

  const handleClearTestBillsOnly = async () => {
    if (!confirm('Clear all test Bills, Udhaar Khata, Repairs, and Expenses while keeping your Products and UPI QRs?')) return;
    await clearTestTransactionsOnly();
    await refreshAllData();
    alert('✅ Test transactions cleared!');
  };

  const handleWipeEverythingForHandover = async () => {
    const check = prompt('⚠️ DANGER: Type DELETE to wipe 100% of the database to start from complete zero:');
    if (check !== 'DELETE') return;
    await wipeEntireDatabaseClean();
    setCart([]);
    await refreshAllData();
    await replaceCloudWithLocalData();
    alert('🧹 Database 100% wiped clean!');
  };

  const handleReloadDemoData = async () => {
    if (!confirm('Reload the default shop products and QRs?')) return;
    await reloadDefaultShopData();
    await refreshAllData();
    await replaceCloudWithLocalData();
    alert('✅ Default shop products restored!');
  };

  // ================= ADD PRODUCT (WITH MULTI-IMAGE + MRP), QR, REPAIR =================
  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newProd.name || !newProd.displayPrice) return alert('Enter Item Name & Fixed Price!');
    const arrivalStamp = newProd.isLegacyStock
      ? 'Existing / Old Stock (Date Unknown)'
      : newProd.arrivalDate
      ? new Date(newProd.arrivalDate).toLocaleString('en-IN')
      : new Date().toLocaleString('en-IN');

    await db.products.add({
      name: newProd.name,
      hi: newProd.hi || newProd.name,
      ur: newProd.ur || newProd.name,
      category: newProd.category || 'Electronics',
      keywords: newProd.keywords,
      displayPrice: Number(newProd.displayPrice),
      mrp: Number(newProd.mrp) || Math.ceil((Number(newProd.displayPrice) * 1.25) / 10) * 10,
      minPrice: Number(newProd.minPrice) || Number(newProd.displayPrice),
      costPrice: Number(newProd.costPrice) || 0,
      stock: Number(newProd.stock) || 0,
      warranty: newProd.warranty || 'No Warranty',
      description: newProd.description || '',
      isLegacyStock: newProd.isLegacyStock,
      arrivalDate: arrivalStamp,
      itemType: 'FINISHED_GOOD',
      image: newProd.image || 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=600&q=80',
      images: newProd.images?.length ? newProd.images : [],
      updatedAt: new Date().toISOString(),
      syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
    });
    setNewProd({
      name: '', hi: '', ur: '', category: 'Portable PA & Mics', keywords: '',
      displayPrice: '', mrp: '', minPrice: '', costPrice: '', stock: '',
      warranty: '6 Months Warranty', description: '', isLegacyStock: false, arrivalDate: '', image: '', images: []
    });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleAddQr = async (e) => {
    e.preventDefault();
    if (!newQr.name || (!newQr.upiId && !newQr.customQrImage)) return alert('Enter Name and UPI ID!');
    await db.qrs.add({ ...newQr, updatedAt: new Date().toISOString() });
    setNewQr({ name: '', upiId: '', customQrImage: '' });
    await refreshAllData();
    scheduleAutoSync();
  };

  const handleAddRepair = async (e) => {
    e.preventDefault();
    if (!newRepair.customerName || !newRepair.itemName) return alert('Enter Customer & Repair Item!');
    const tokenNo = `REP-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date().toISOString();
    const advancePaid = Number(newRepair.advancePaid) || 0;
    await db.transaction('rw', db.repairs, db.repairPayments, async () => {
      await db.repairs.add({
        ...newRepair,
        tokenNo,
        estimatedCost: Number(newRepair.estimatedCost) || 0,
        advancePaid,
        status: 'Received',
        createdAt: new Date().toLocaleString('en-IN'),
        updatedAt: now,
        syncStatus: isOnline ? 'SYNCED' : 'PENDING_SYNC'
      });
      if (advancePaid > 0) {
        await db.repairPayments.add({
          tokenNo,
          type: 'ADVANCE',
          amount: advancePaid,
          createdAt: now,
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
    setAdminTab('pos');
    if (order.id) {
      await db.orders.update(order.id, { status: 'CONFIRMED', updatedAt: new Date().toISOString() });
      await refreshAllData();
      scheduleAutoSync();
    }
  };

  const getProductName = (p) => (lang === 'hi' && p.hi ? p.hi : lang === 'ur' && p.ur ? p.ur : p.name);

  return (
    <div className={`min-h-screen flex flex-col justify-between transition-colors duration-200 ${lang === 'ur' ? 'rtl' : ''}`}>

      {/* ==================== TOP MULTI-DEVICE NAVBAR ==================== */}
      <header className="app-header sticky top-0 z-40 backdrop-blur-md bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="app-header-inner max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div
            onClick={() => { setIsAdmin(false); setPublicSection('store'); }}
            className="brand-lockup flex items-center gap-3 cursor-pointer min-w-0 max-w-full"
          >
            <img
              src="/favicon.ico"
              alt={`${SHOP_CONFIG.name} icon`}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-emerald-500/30 shadow-md shrink-0 object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-black text-sm sm:text-xl tracking-tight text-slate-900 dark:text-white truncate">
                  {SHOP_CONFIG.name}
                </h1>
                <span className="hidden md:inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {SHOP_CONFIG.tagline}
                </span>
              </div>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Kanhaiya+Market+Hazrat+Nizamuddin+Delhi+110013"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 hover:text-emerald-500 transition min-w-0"
              >
                <MapPin className="w-3 h-3 text-emerald-500 shrink-0" />
                <span className="truncate">{SHOP_CONFIG.address}</span>
              </a>
            </div>
          </div>

          {!isAdmin && (
            <nav className="desktop-site-nav hidden lg:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setPublicSection('store')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  publicSection === 'store' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Store className="w-3.5 h-3.5" /> Catalog
              </button>
              <button
                onClick={() => setPublicSection('track')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  publicSection === 'track' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" /> Track Repair / Bill
              </button>
              <button
                onClick={() => setPublicSection('about')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  publicSection === 'about' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Info className="w-3.5 h-3.5" /> About Shop
              </button>
            </nav>
          )}

          <div className="header-controls flex items-center gap-2 flex-wrap">
            {!isAdmin && (
              <button
                onClick={() => setShowCustomerModal(true)}
                className="text-xs font-bold px-2.5 py-1.5 rounded-xl bg-cyan-500/10 text-cyan-500 border border-cyan-500/30 flex items-center gap-1.5 cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
                {currentCustomer ? `${currentCustomer.name.split(' ')[0]} (₹${currentCustomer.walletBalance || 0})` : 'Login / Wallet'}
              </button>
            )}

            <button
              onClick={handleInstallApp}
              className="text-xs font-bold px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1 cursor-pointer"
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
                className="text-xs font-bold px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" /> Admin
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ==================== MAIN BODY ==================== */}
      <main className="max-w-7xl w-full mx-auto px-4 py-5 flex-1 space-y-6">

        {/* ==================== VIEW 1: PUBLIC CUSTOMER WEBSITE ==================== */}
        {!isAdmin && (
          <>
            {publicSection === 'store' && (
              <div className="space-y-5">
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
                        className="w-full pl-10 pr-14 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-emerald-500 outline-none text-sm"
                      />
                      {searchQuery && (
                        <button onClick={() => setSearchQuery('')} className="absolute right-3 top-2.5 text-xs text-slate-400">Clear</button>
                      )}
                    </div>
                    <button
                      onClick={handleVoiceSearch}
                      className={`px-3.5 py-2.5 rounded-xl font-bold text-white text-xs flex items-center gap-1.5 cursor-pointer ${
                        isListening ? 'bg-red-600 animate-pulse' : 'bg-emerald-600 hover:bg-emerald-700'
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

                  {/* Category Pills */}
                  <div className="catalog-categories flex items-center gap-2 overflow-x-auto pb-0.5">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                          selectedCategory === cat
                            ? 'bg-emerald-600 text-white shadow'
                            : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Google Maps ₹50 Wallet Promo Banner */}
                <div className="rounded-2xl bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 p-4 sm:p-5 text-white shadow-lg flex flex-wrap items-center justify-between gap-3 border border-emerald-500/20">
                  <div className="flex items-center gap-3">
                    <Star className="w-7 h-7 text-amber-400 fill-amber-400 shrink-0" />
                    <div>
                      <p className="font-black text-sm sm:text-base">Get ₹50 Cashback in Your Shop Wallet!</p>
                      <p className="text-xs text-emerald-100">Review Mujahid Electronic Goods on Google Maps, verify in your account & use ₹50 in Cart or Redeem via UPI.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowCustomerModal(true)}
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-4 py-2 rounded-xl text-xs cursor-pointer"
                  >
                    🎁 Claim ₹50 Wallet
                  </button>
                </div>

                {/* Product Grid with MRP Strikethrough, % Off & Click-to-View Detail */}
                <div className="catalog-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {!isCatalogReady ? (
                    Array.from({ length: 4 }, (_, index) => (
                      <div key={index} className="catalog-card catalog-skeleton" />
                    ))
                  ) : filteredProducts.length === 0 ? (
                    <div className="catalog-empty col-span-full">
                      <Package className="h-6 w-6 text-emerald-500 mb-2" />
                      <h3>No matching products found</h3>
                      <button
                        onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); setPriceFilter('ALL'); }}
                        className="catalog-empty-action"
                      >
                        Reset Filters
                      </button>
                    </div>
                  ) : filteredProducts.map((prod) => {
                    const { price, mrp, discountPct } = getPricingMeta(prod);
                    return (
                      <div
                        key={prod.id}
                        className="catalog-card group bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700/80 overflow-hidden shadow-sm hover:shadow-xl hover:border-emerald-500/60 transition flex flex-col justify-between"
                      >
                        <div className="cursor-pointer" onClick={() => setSelectedProduct(prod)}>
                          <div className="catalog-card-media relative h-44 w-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
                            <img src={prod.image} alt={prod.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                            {discountPct > 0 && (
                              <span className="absolute top-2.5 left-2.5 text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white shadow">
                                {discountPct}% OFF
                              </span>
                            )}
                            <span className="absolute bottom-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950/90 text-emerald-300">
                              🛡️ {prod.warranty || 'Standard'}
                            </span>
                          </div>
                          <div className="p-4">
                            <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-500">{prod.category}</span>
                            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mt-0.5 line-clamp-2">{getProductName(prod)}</h3>
                            <p className="text-[11px] text-cyan-500 mt-1 font-semibold">Tap for more photos & details →</p>
                          </div>
                        </div>

                        <div className="catalog-card-footer px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-end justify-between gap-2">
                          <div>
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">₹{price}</span>
                              <span className="text-xs text-slate-400 line-through">₹{mrp}</span>
                            </div>
                            {discountPct > 0 && (
                              <span className="text-[10px] font-bold text-emerald-500">{discountPct}% off · Save ₹{mrp - price}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 ml-auto">
                            <button
                              onClick={() => addToPublicCart(prod)}
                              className="bg-slate-100 dark:bg-slate-700 hover:bg-emerald-500/20 text-xs font-bold px-2.5 py-2 rounded-xl cursor-pointer"
                            >
                              + Cart
                            </button>
                            <button
                              onClick={() => handlePublicBuyNow(prod)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-xl shadow cursor-pointer"
                            >
                              Buy Now
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PUBLIC SUB-VIEW B: TRACK REPAIR OR BILL */}
            {publicSection === 'track' && (
              <div className="store-panel max-w-3xl mx-auto bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-lg space-y-5">
                <h2 className="text-xl font-black">Track Your Repair Status or Bill Warranty</h2>
                <input
                  type="text"
                  value={publicTrackQuery}
                  onChange={(e) => setPublicTrackQuery(e.target.value)}
                  placeholder="Enter Mobile Number or Token Number (e.g. 9625035483 or REP-101)..."
                  className="w-full px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-700/80 border-2 border-slate-200 dark:border-slate-600 outline-none text-sm"
                />
                {publicTrackQuery.trim().length >= 3 && (
                  <div className="space-y-3">
                    {repairs
                      .filter(r => r.customerPhone?.includes(publicTrackQuery.trim()) || r.tokenNo?.toLowerCase().includes(publicTrackQuery.trim().toLowerCase()))
                      .map(r => (
                        <div key={r.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 flex justify-between items-center text-xs">
                          <div>
                            <span className="font-black text-emerald-500">{r.tokenNo}</span> — <b>{r.customerName}</b>
                            <p className="text-slate-400">{r.itemName}</p>
                          </div>
                          <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">{r.status}</span>
                        </div>
                      ))}
                    {invoices
                      .filter(inv => inv.customerPhone?.includes(publicTrackQuery.trim()) || inv.invoiceNo?.toLowerCase().includes(publicTrackQuery.trim().toLowerCase()))
                      .map(inv => (
                        <div key={inv.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 flex justify-between items-center text-xs">
                          <div>
                            <span className="font-black text-emerald-500">{inv.invoiceNo}</span> — {inv.createdAt}
                          </div>
                          <button onClick={() => generateInvoicePDF(inv)} className="bg-emerald-600 text-white px-3 py-1.5 rounded-xl font-bold cursor-pointer">
                            📥 PDF
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* PUBLIC SUB-VIEW C: ABOUT SHOP */}
            {publicSection === 'about' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="store-panel md:col-span-7 bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-lg space-y-4">
                  <h2 className="text-2xl font-black">{SHOP_CONFIG.name} ({SHOP_CONFIG.brand})</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Trusted electronics & audio equipment store at {SHOP_CONFIG.address}. Specialized in Dawat Mic complete sets, Ahuja amplifiers, vocal mics, cables, Ajanta clocks, Milton flasks & repairs.
                  </p>
                </div>
                <div className="store-panel md:col-span-5 bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-lg space-y-3 text-xs sm:text-sm">
                  <h3 className="text-lg font-black flex items-center gap-2"><Compass className="w-5 h-5 text-emerald-500" /> Visit Us</h3>
                  <p><b>Address:</b> {SHOP_CONFIG.address}</p>
                  <p><b>Phones:</b> {SHOP_CONFIG.phones.join(' , ')}</p>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Kanhaiya+Market+Hazrat+Nizamuddin+Delhi+110013"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full bg-emerald-600 text-white font-bold py-3 rounded-2xl text-xs flex items-center justify-center gap-2 mt-3"
                  >
                    <MapPin className="w-4 h-4" /> Open in Google Maps
                  </a>
                </div>
              </div>
            )}
          </>
        )}

        {/* ==================== VIEW 2: PROTECTED ADMIN SUITE (SCROLL GAP FIXED!) ==================== */}
        {isAdmin && (
          <div className="admin-suite">

            {/* LEFT SIDEBAR NAVIGATION */}
            <div className={`admin-navigation bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm ${adminNavCollapsed ? 'admin-navigation-collapsed' : ''}`}>
              <div className="admin-nav-heading">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-500">Management workspace</p>
                  <p className="admin-nav-subtitle text-xs text-slate-400 mt-0.5">Mujahid Electronic Goods</p>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={handleCloudSync}
                    disabled={syncingCloud}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30 flex items-center gap-1 cursor-pointer"
                  >
                    <Cloud className="w-3.5 h-3.5" /> {syncingCloud ? 'Syncing...' : 'Sync'}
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
                  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                  { id: 'pos', label: 'Billing (POS)', icon: ShoppingCart },
                  { id: 'khata', label: `Udhaar Khata (${khataList.length})`, icon: BookOpen },
                  { id: 'orders', label: `Online Orders (${orders.filter(o => o.status === 'NEW').length})`, icon: ShoppingBag },
                  { id: 'coupons', label: `Coupons & Wallet (${pendingWalletActions})`, icon: Tag },
                  { id: 'hisaab', label: 'Daily Galla & Kharcha', icon: TrendingUp },
                  { id: 'warranty', label: 'Warranty & Bills', icon: History },
                  { id: 'stock', label: `Stock (${products.length})`, icon: Package },
                  { id: 'raw', label: 'Raw Materials', icon: Layers },
                  { id: 'qrs', label: 'Shopkeeper QRs', icon: QrCode },
                  { id: 'repairs', label: 'Repairs', icon: Wrench },
                  { id: 'backup', label: 'Reset DB & Cloud', icon: Database }
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => selectAdminTab(t.id)}
                      aria-current={adminTab === t.id ? 'page' : undefined}
                      className={`admin-nav-item px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                        adminTab === t.id
                          ? 'bg-cyan-500 text-slate-950 shadow'
                          : 'bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {t.label}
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

            {/* RIGHT MAIN CONTENT WRAPPER (FIXES THE BLANK SCROLL GAP!) */}
            <div className="admin-main-content space-y-5 min-w-0">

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
                  <button onClick={handleVoiceSearch} className="px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <Mic className="w-4 h-4" /> Speak
                  </button>
                </div>
              )}

              {/* TAB: DASHBOARD */}
              {adminTab === 'dashboard' && (
                <section className="space-y-5">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { label: 'Today Sales', value: `₹${todayTotalSales.toLocaleString('en-IN')}`, detail: `${todayInvoices.length} invoices`, tone: 'cyan' },
                      { label: 'Cash Collected', value: `₹${todayCashCollected.toLocaleString('en-IN')}`, detail: 'Cash drawer', tone: 'blue' },
                      { label: 'UPI Collected', value: `₹${todayUpiCollected.toLocaleString('en-IN')}`, detail: 'QR payments', tone: 'violet' },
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
                </section>
              )}

              {/* TAB: POS */}
              {adminTab === 'pos' && (
                <div className="pos-workspace grid grid-cols-1 xl:grid-cols-12 gap-5">
                  <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[75vh] overflow-y-auto pr-1">
                    {filteredProducts.map((prod) => (
                      <div key={prod.id} className="admin-product-card bg-white dark:bg-slate-800 rounded-2xl p-3 border border-slate-200 dark:border-slate-700 flex gap-3 items-center justify-between">
                        <div className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer" onClick={() => addToCart(prod)}>
                          <img src={prod.image} alt={prod.name} className="w-14 h-14 rounded-xl object-cover shrink-0" />
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs sm:text-sm truncate">{getProductName(prod)}</h4>
                            <p className="text-[11px] text-slate-400">Stock: <b className="text-emerald-500">{prod.stock}</b></p>
                            {showSecretCost && <p className="text-[10px] text-amber-500 font-bold">Cost: ₹{prod.costPrice} | Min: ₹{prod.minPrice}</p>}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-base font-black text-cyan-400 block">₹{prod.displayPrice}</span>
                          <button onClick={() => addToCart(prod)} className="bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg mt-1 cursor-pointer">+ Bill</button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Active Bill Panel */}
                  <div id="printable-receipt" className="xl:col-span-5 bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 shadow-lg space-y-3">
                    <div className="flex justify-between items-center border-b border-slate-700 pb-2">
                      <h3 className="font-black text-sm">{SHOP_CONFIG.name}</h3>
                      <button onClick={resetCartAfterSale} className="text-xs text-red-500 font-bold cursor-pointer">Clear</button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="Name" className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs" />
                      <input value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="Phone" className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs" />
                      <input value={custEmail} onChange={(e) => setCustEmail(e.target.value)} placeholder="Email" className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs" />
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {cart.map((item) => (
                        <div key={item.id} className="p-2 rounded-xl bg-slate-50 dark:bg-slate-700/40 text-xs space-y-1">
                          <div className="flex justify-between">
                            <span className="font-bold">{item.name}</span>
                            <button onClick={() => removeFromCart(item.id)} className="text-red-400 cursor-pointer">✕</button>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <input type="number" min="1" value={item.qty} onChange={(e) => updateCartItem(item.id, 'qty', e.target.value)} className="w-12 px-1.5 py-1 rounded bg-slate-800 font-bold" />
                            <input type="number" value={item.negotiatedPrice} onChange={(e) => updateCartItem(item.id, 'negotiatedPrice', e.target.value)} className="w-20 px-1.5 py-1 rounded bg-slate-800 border border-emerald-500 font-bold text-emerald-400" />
                            <span className="font-black">₹{item.qty * item.negotiatedPrice}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between text-lg font-black text-emerald-400 pt-2 border-t border-slate-700">
                      <span>FINAL BILL:</span>
                      <span>₹{finalPayable}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-xs">
                      <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="px-2 py-1.5 rounded bg-slate-700 font-bold">
                        <option value="UPI">UPI</option>
                        <option value="CASH">Cash</option>
                        <option value="SPLIT">Split</option>
                        <option value="UDHAAR">Udhaar</option>
                      </select>
                      <input type="number" placeholder={String(finalPayable)} value={paidAmountInput} onChange={(e) => setPaidAmountInput(e.target.value)} className="px-2 py-1.5 rounded bg-slate-700 font-bold text-emerald-400" />
                      <div className="px-2 py-1.5 rounded bg-red-500/20 text-red-400 font-black">Due: ₹{udhaarAmount}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={handleSaveAndWhatsApp} className="bg-emerald-600 text-white font-bold py-2 rounded-xl text-xs cursor-pointer">💬 WhatsApp</button>
                      <button onClick={handleSaveAndEmail} className="bg-blue-600 text-white font-bold py-2 rounded-xl text-xs cursor-pointer">📧 Email</button>
                      <button onClick={handleSaveAndPDF} className="bg-purple-600 text-white font-bold py-2 rounded-xl text-xs cursor-pointer">📄 PDF</button>
                      <button onClick={() => window.print()} className="bg-slate-700 text-white font-bold py-2 rounded-xl text-xs cursor-pointer">🖨️ Print</button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: COUPONS & GOOGLE REVIEW ₹50 WALLET APPROVALS */}
              {adminTab === 'coupons' && (
                <div className="space-y-6">
                  {/* Coupons Manager */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <form onSubmit={handleAddCoupon} className="lg:col-span-5 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                      <h3 className="font-black text-base flex items-center gap-2"><Tag className="w-4 h-4 text-emerald-500" /> Create Coupon Code</h3>
                      <input
                        type="text"
                        placeholder="Coupon Code (e.g. EID15, DAWAT10)"
                        value={newCoupon.code}
                        onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs uppercase font-bold"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <select value={newCoupon.type} onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })} className="px-2 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold">
                          <option value="PERCENT">% Off</option>
                          <option value="FLAT">Flat ₹ Off</option>
                        </select>
                        <input type="number" placeholder="Value" value={newCoupon.value} onChange={(e) => setNewCoupon({ ...newCoupon, value: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                        <input type="number" placeholder="Min Order ₹" value={newCoupon.minOrder} onChange={(e) => setNewCoupon({ ...newCoupon, minOrder: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                      </div>
                      <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">+ Save Coupon</button>
                    </form>

                    <div className="lg:col-span-7 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                      <h3 className="font-black text-base">Active Coupons</h3>
                      {coupons.map((c) => (
                        <div key={c.code} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex justify-between items-center text-xs">
                          <div>
                            <span className="font-black text-emerald-500 text-sm">{c.code}</span>
                            <p className="text-slate-400">{c.type === 'PERCENT' ? `${c.value}% OFF` : `₹${c.value} FLAT OFF`} · Min Order ₹{c.minOrder}</p>
                          </div>
                          <button
                            onClick={async () => { await db.coupons.delete(c.id); await refreshAllData(); scheduleAutoSync(); }}
                            className="text-red-400 hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Google Maps Review ₹50 Verification Queue */}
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
                            <button onClick={() => handleApproveReview(req, true)} className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg font-bold cursor-pointer">✓ Verify & Credit ₹50</button>
                            <button onClick={() => handleApproveReview(req, false)} className="bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg font-bold cursor-pointer">✕ Reject</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Wallet UPI Redeem Requests */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                    <h3 className="font-black text-base flex items-center gap-2"><Wallet className="w-4 h-4 text-cyan-400" /> Customer Wallet Redeem Requests (UPI Payout)</h3>
                    {redeemRequests.length === 0 ? (
                      <p className="text-xs text-slate-400">No redeem requests yet.</p>
                    ) : redeemRequests.map((req) => (
                      <div key={req.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex flex-wrap justify-between items-center gap-2 text-xs">
                        <div>
                          <p className="font-bold">{req.customerName} ({req.customerPhone}) — UPI: <b className="text-emerald-400">{req.upiId}</b></p>
                          <p className="text-slate-400">Amount: <b>₹{req.amount}</b> | Status: <b>{req.status}</b></p>
                        </div>
                        {req.status === 'PENDING' && (
                          <div className="flex gap-2">
                            <button onClick={() => handleApproveRedeem(req, true)} className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg font-bold cursor-pointer">✓ Mark Paid</button>
                            <button onClick={() => handleApproveRedeem(req, false)} className="bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg font-bold cursor-pointer">✕ Reject</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB: STOCK (NO MORE BLANK GAP + MULTI-IMAGE + MRP) */}
              {adminTab === 'stock' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <form onSubmit={handleAddProduct} className="lg:col-span-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5 h-fit">
                    <h3 className="font-bold text-base">➕ Add Product (MRP + Multi-Photos)</h3>
                    <input type="text" placeholder="Product Name" value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <input type="text" placeholder="Category" value={newProd.category} onChange={(e) => setNewProd({ ...newProd, category: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <input type="text" placeholder="Search Tags (ahu, nb15, tar)" value={newProd.keywords} onChange={(e) => setNewProd({ ...newProd, keywords: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    <div className="grid grid-cols-2 gap-2">
                      <input type="number" placeholder="Selling Price ₹ (e.g. 1500)" value={newProd.displayPrice} onChange={(e) => setNewProd({ ...newProd, displayPrice: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold" />
                      <input type="number" placeholder="MRP ₹ (e.g. 2000)" value={newProd.mrp} onChange={(e) => setNewProd({ ...newProd, mrp: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input type="number" placeholder="Min ₹" value={newProd.minPrice} onChange={(e) => setNewProd({ ...newProd, minPrice: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                      <input type="number" placeholder="Cost ₹" value={newProd.costPrice} onChange={(e) => setNewProd({ ...newProd, costPrice: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                      <input type="number" placeholder="Stock Qty" value={newProd.stock} onChange={(e) => setNewProd({ ...newProd, stock: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
                    </div>
                    <textarea rows={2} placeholder="Product Description (Optional)" value={newProd.description} onChange={(e) => setNewProd({ ...newProd, description: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />

                    <div className="p-3 rounded-xl border border-dashed border-slate-500 text-center">
                      <label className="cursor-pointer flex flex-col items-center text-xs text-emerald-500 font-bold">
                        <Upload className="w-4 h-4 mb-1" />
                        <span>Upload 1–4 Product Photos (Auto-Compressed)</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length > 0) {
                              const compressed = await Promise.all(files.slice(0, 4).map((f) => compressImageFile(f)));
                              setNewProd({ ...newProd, image: compressed[0], images: compressed });
                            }
                          }}
                        />
                      </label>
                      {newProd.images?.length > 0 && <p className="text-[11px] text-emerald-400 mt-1">✓ {newProd.images.length} photo(s) ready</p>}
                    </div>

                    <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">+ Save Product</button>
                  </form>

                  <div className="lg:col-span-8 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2.5 max-h-[75vh] overflow-y-auto">
                    <h3 className="font-bold text-base">Inventory ({filteredProducts.length} Items)</h3>
                    {filteredProducts.map((p) => {
                      const { price, mrp, discountPct } = getPricingMeta(p);
                      return (
                        <div key={p.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <img src={p.image} alt={p.name} className="w-14 h-14 rounded-xl object-cover border" />
                            <div>
                              <h4 className="font-bold text-sm">{p.name}</h4>
                              <p className="text-xs text-slate-400">
                                Sell: <b className="text-emerald-400">₹{price}</b> · MRP: <span className="line-through">₹{mrp}</span> ({discountPct}% off)
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-xl border border-slate-600 text-xs">
                              <button onClick={() => handleQuickStockAdjust(p, -1)} className="px-2 font-black text-red-500 cursor-pointer">−</button>
                              <span className="font-bold">Stock: {p.stock}</span>
                              <button onClick={() => handleQuickStockAdjust(p, 1)} className="px-2 font-black text-emerald-500 cursor-pointer">+</button>
                            </div>
                            <button onClick={() => handleEditProductPrice(p)} className="bg-slate-700 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer">✏️ Price/MRP</button>
                            <label className="cursor-pointer bg-emerald-600/10 text-emerald-500 border border-emerald-500/30 px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1">
                              <Upload className="w-3.5 h-3.5" /> + Photos
                              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleUpdateProductImage(p.id, e)} />
                            </label>
                            <button onClick={() => handleDeleteSingleProduct(p)} className="p-1.5 rounded-xl bg-red-500/10 text-red-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB: ONLINE ORDERS */}
              {adminTab === 'orders' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <h3 className="font-black text-lg">🛍️ Online Customer Orders</h3>
                  {orders.map((order) => (
                    <div key={order.id || order.orderNo} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-700/40 flex flex-wrap justify-between gap-3 text-xs">
                      <div>
                        <p className="font-black text-emerald-500">{order.orderNo}</p>
                        <p className="font-bold">{order.customerName} ({order.customerPhone})</p>
                        {order.couponCode && <p className="text-emerald-400">Coupon {order.couponCode}: -₹{order.couponDiscount}</p>}
                        {order.walletUsed > 0 && <p className="text-amber-400">Wallet Used: -₹{order.walletUsed}</p>}
                      </div>
                      <div className="text-right">
                        <p className="font-black text-base">₹{order.total}</p>
                        <button onClick={() => handleLoadOrderIntoPos(order)} className="mt-1 bg-emerald-600 text-white px-3 py-1.5 rounded-lg font-bold cursor-pointer">🧾 Load into POS</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB: KHATA */}
              {adminTab === 'khata' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <h3 className="font-black text-lg">📒 Udhaar Khata (Pending: ₹{totalMarketUdhaarPending})</h3>
                  {khataList.map((k) => (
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
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
                  <h3 className="font-black text-base">Daily Galla: Cash ₹{netCashInGalla} | UPI ₹{todayUpiCollected} | Kharcha ₹{todayTotalExpenses}</h3>
                  <form onSubmit={handleAddExpense} className="flex gap-2">
                    <input placeholder="Expense Detail" value={newExpense.title} onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })} className="flex-1 px-3 py-2 rounded-xl bg-slate-700 text-xs" />
                    <input type="number" placeholder="₹" value={newExpense.amount} onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })} className="w-24 px-3 py-2 rounded-xl bg-slate-700 text-xs" />
                    <button type="submit" className="bg-orange-500 text-white font-bold px-4 rounded-xl text-xs cursor-pointer">+ Add</button>
                  </form>
                </div>
              )}

              {adminTab === 'warranty' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <input value={warrantySearchPhone} onChange={(e) => setWarrantySearchPhone(e.target.value)} placeholder="Search phone or bill no..." className="w-full px-3 py-2 rounded-xl bg-slate-700 text-xs" />
                  {invoices.filter(i => !warrantySearchPhone || i.customerPhone?.includes(warrantySearchPhone) || i.invoiceNo?.includes(warrantySearchPhone)).map(inv => (
                    <div key={inv.id} className="p-3 rounded-xl bg-slate-700/40 flex justify-between items-center text-xs">
                      <span><b>{inv.invoiceNo}</b> · {inv.customerName} ({inv.customerPhone}) · ₹{inv.finalPayable}</span>
                      <button onClick={() => generateInvoicePDF(inv)} className="bg-emerald-600 text-white px-3 py-1 rounded-lg font-bold cursor-pointer">PDF</button>
                    </div>
                  ))}
                </div>
              )}

              {adminTab === 'raw' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-base">Raw Materials & Dawat Kit Assembler</h3>
                    <button onClick={handleAssembleDawatKit} className="bg-emerald-600 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer">⚡ Assemble Kit</button>
                  </div>
                  {rawMaterials.map(rm => (
                    <div key={rm.id} className="p-3 rounded-xl bg-slate-700/40 flex justify-between text-xs">
                      <span><b>{rm.name}</b></span>
                      <span className="font-black text-emerald-400">Stock: {rm.stock}</span>
                    </div>
                  ))}
                </div>
              )}

              {adminTab === 'qrs' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <form onSubmit={handleAddQr} className="flex gap-2">
                    <input placeholder="Shopkeeper Name" value={newQr.name} onChange={(e) => setNewQr({ ...newQr, name: e.target.value })} className="flex-1 px-3 py-2 rounded-xl bg-slate-700 text-xs" />
                    <input placeholder="UPI ID" value={newQr.upiId} onChange={(e) => setNewQr({ ...newQr, upiId: e.target.value })} className="flex-1 px-3 py-2 rounded-xl bg-slate-700 text-xs" />
                    <button type="submit" className="bg-emerald-600 text-white font-bold px-4 rounded-xl text-xs cursor-pointer">+ Add</button>
                  </form>
                  {qrs.map(q => (
                    <div key={q.id} className="p-3 rounded-xl bg-slate-700/40 flex justify-between text-xs">
                      <span><b>{q.name}</b> ({q.upiId})</span>
                      <button onClick={async () => { await db.qrs.delete(q.id); await refreshAllData(); scheduleAutoSync(); }} className="text-red-400 cursor-pointer">Delete</button>
                    </div>
                  ))}
                </div>
              )}

              {adminTab === 'repairs' && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <form onSubmit={handleAddRepair} className="grid grid-cols-4 gap-2">
                    <input placeholder="Name" value={newRepair.customerName} onChange={(e) => setNewRepair({ ...newRepair, customerName: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-700 text-xs" />
                    <input placeholder="Phone" value={newRepair.customerPhone} onChange={(e) => setNewRepair({ ...newRepair, customerPhone: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-700 text-xs" />
                    <input placeholder="Item & Fault" value={newRepair.itemName} onChange={(e) => setNewRepair({ ...newRepair, itemName: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-700 text-xs" />
                    <button type="submit" className="bg-emerald-600 text-white font-bold rounded-xl text-xs cursor-pointer">+ Ticket</button>
                  </form>
                  {repairs.map(r => (
                    <div key={r.id} className="p-3 rounded-xl bg-slate-700/40 flex justify-between text-xs">
                      <span><b>{r.tokenNo}</b> · {r.customerName} · {r.itemName}</span>
                      <span className="font-bold text-emerald-400">{r.status}</span>
                    </div>
                  ))}
                </div>
              )}

              {adminTab === 'backup' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border-2 border-red-500/40 space-y-2.5">
                    <h3 className="font-black text-red-500 text-sm">Reset Testing DB</h3>
                    <button onClick={handleClearTestBillsOnly} className="w-full bg-amber-500 text-slate-950 font-bold py-2.5 rounded-xl text-xs cursor-pointer">🧹 Clear Test Bills Only</button>
                    <button onClick={handleWipeEverythingForHandover} className="w-full bg-red-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">🗑️ Delete 100% All DB</button>
                    <button onClick={handleReloadDemoData} className="w-full bg-slate-700 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">↺ Reload Default Products</button>
                  </div>
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-2.5">
                    <h3 className="font-black text-sm">Cloud Sync & JSON Backup</h3>
                    <button onClick={handleCloudSync} className="w-full bg-blue-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">☁️ Sync Cloud Now</button>
                    <button onClick={handleDownloadBackup} className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">📥 Download Backup (.JSON)</button>
                    <label className="block text-center w-full bg-slate-700 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer">
                      📤 Restore Backup File
                      <input type="file" accept=".json" className="hidden" onChange={handleRestoreBackup} />
                    </label>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}
      </main>

      {/* ==================== PRODUCT DETAIL MODAL (MULTI-IMAGE + SIMILAR PRODUCTS) ==================== */}
      <ProductDetailModal
        product={selectedProduct}
        allProducts={products}
        onClose={() => setSelectedProduct(null)}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onAddToCart={addToPublicCart}
        onBuyNow={handlePublicBuyNow}
        getProductName={getProductName}
      />

      {/* ==================== CUSTOMER AUTH & ₹50 WALLET MODAL ==================== */}
      {showCustomerModal && (
        <CustomerAuthWalletModal
          customer={currentCustomer}
          onClose={() => setShowCustomerModal(false)}
          onLogin={handleCustomerLogin}
          onSignup={handleCustomerSignup}
          onLogout={handleCustomerLogout}
          onSubmitGoogleReview={handleSubmitGoogleReview}
          onRequestRedeem={handleRequestRedeem}
        />
      )}

      {/* ==================== PUBLIC CART MODAL (WITH COUPON & WALLET) ==================== */}
      {showPublicCartModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-700 pb-3">
              <h3 className="font-black text-lg flex items-center gap-2"><ShoppingBag className="w-5 h-5 text-emerald-500" /> Your Order Bag</h3>
              <button onClick={() => setShowPublicCartModal(false)} className="text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {publicCart.map((item) => (
                <div key={item.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/50 flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold">{item.name}</p>
                    <p className="text-slate-400">₹{item.displayPrice} x {item.qty}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-emerald-500">₹{item.qty * item.displayPrice}</span>
                    <button onClick={() => setPublicCart(prev => prev.filter(i => i.id !== item.id))} className="text-red-400 cursor-pointer">✕</button>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon Code Box */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Coupon Code (e.g. DAWAT10)"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs uppercase font-bold outline-none"
              />
              <button onClick={handleApplyCoupon} className="bg-emerald-600 text-white font-bold px-3.5 py-2 rounded-xl text-xs cursor-pointer">Apply</button>
            </div>
            {appliedCoupon && (
              <p className="text-xs text-emerald-400 font-bold">✓ Coupon {appliedCoupon.code} applied (-₹{couponDiscount})</p>
            )}

            {/* Wallet Option in Cart */}
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-700/50 flex items-center justify-between text-xs">
              {currentCustomer ? (
                <label className="flex items-center gap-2 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={useWalletInCart}
                    disabled={(currentCustomer.walletBalance || 0) <= 0}
                    onChange={(e) => setUseWalletInCart(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span>Use Wallet Balance (₹{currentCustomer.walletBalance || 0})</span>
                </label>
              ) : (
                <button onClick={() => { setShowPublicCartModal(false); setShowCustomerModal(true); }} className="text-amber-400 font-bold cursor-pointer">
                  🎁 Login to use ₹50 Google Review Wallet →
                </button>
              )}
              {walletDiscount > 0 && <span className="text-emerald-400 font-black">-₹{walletDiscount}</span>}
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-700">
              <input type="text" placeholder="Your Name" value={publicCustomerName} onChange={(e) => setPublicCustomerName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
              <input type="tel" placeholder="Mobile Number" value={publicCustomerPhone} onChange={(e) => setPublicCustomerPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
              <input type="text" placeholder="Address / Note (Optional)" value={publicCustomerAddress} onChange={(e) => setPublicCustomerAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs" />
              <div className="flex justify-between items-center text-base font-black pt-1">
                <span>Final Total:</span>
                <span className="text-emerald-500">₹{publicCartFinalTotal}</span>
              </div>
              <button onClick={sendPublicCartToWhatsApp} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs shadow cursor-pointer">
                💬 Send Complete Order on WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ADMIN LOGIN MODAL ==================== */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAdminLogin} className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-sm w-full border border-slate-700 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-lg">🔒 Owner / Son Admin Login</h3>
              <button type="button" onClick={() => setShowLoginModal(false)} className="text-xs text-slate-400 cursor-pointer">Close</button>
            </div>
            <input type="email" placeholder="Admin Email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold outline-none" />
            <input type="password" placeholder="Admin Password" value={loginPin} onChange={(e) => setLoginPin(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-xs font-bold outline-none" />
            {loginError && <p className="text-xs font-semibold text-red-500">{loginError}</p>}
            <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl text-xs shadow cursor-pointer">Unlock Admin Suite</button>
          </form>
        </div>
      )}
    </div>
  );
}