// src/lib/server/firebaseSync.js
import { resolveSmartProductImage } from '@/lib/productImageMap';

const FIREBASE_PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'mujahid-electronic-goods';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents`;

function fromFirestoreValue(val) {
  if (!val || typeof val !== 'object') return null;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue?.values || []).map(fromFirestoreValue);
  }
  if ('mapValue' in val) {
    const out = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function docToObject(doc) {
  const fields = doc?.fields || {};
  const parts = String(doc?.name || '').split('/');
  const docId = parts.length > 0 ? parts[parts.length - 1] : '';
  // Android app stores full JSON inside fields.payload.stringValue
  if (typeof fields?.payload?.stringValue === 'string') {
    try {
      const parsed = JSON.parse(fields.payload.stringValue);
      if (parsed && typeof parsed === 'object') {
        return { ...parsed, _docId: docId };
      }
    } catch {
      // Fall through to raw field parsing
    }
  }
  const obj = { _docId: docId };
  for (const [k, v] of Object.entries(fields)) {
    obj[k] = fromFirestoreValue(v);
  }
  if (!obj.id && docId) {
    const num = Number(docId);
    obj.id = Number.isFinite(num) && num > 0 ? num : docId;
  }
  return obj;
}

export async function fetchFirestoreCollection(collectionName) {
  try {
    const res = await fetch(`${FIRESTORE_BASE}/${encodeURIComponent(collectionName)}?pageSize=200`, {
      method: 'GET',
      cache: 'no-store'
    });
    if (!res.ok) return [];
    const data = await res.json().catch(() => ({}));
    return (data.documents || []).map(docToObject);
  } catch {
    return [];
  }
}

export async function fetchFirestoreStoreMeta() {
  const docs = await fetchFirestoreCollection('categories');
  const categories = [];
  const combos = [];
  const banners = [];
  const posQrs = [];
  for (const d of docs) {
    if (!d) continue;
    const docId = String(d._docId || '');
    const recType = String(d.recordType || '').toUpperCase();
    if (recType === 'QR' || docId.startsWith('qr_')) {
      posQrs.push({
        id: Number(d.id) || (docId === 'qr_2' ? 2 : 1),
        label: String(d.label || d.title || (Number(d.id) === 2 ? 'Other QR' : 'Shopkeeper QR')),
        upiId: String(d.upiId || ''),
        imageBase64: String(d.imageBase64 || d.customQrImage || ''),
        updatedAt: String(d.updatedAt || '')
      });
    } else if (recType === 'COMBO' || docId.startsWith('combo_')) {
      combos.push({
        id: Number(d.id) || 0,
        title: String(d.title || d.name || ''),
        description: String(d.description || ''),
        badge: String(d.badge || 'COMBO'),
        itemsSummary: String(d.itemsSummary || ''),
        comboPrice: Number(d.comboPrice) || 0,
        mrp: Number(d.mrp) || Number(d.comboPrice) || 0,
        imageBase64: String(d.imageBase64 || d.image || ''),
        comboActive: d.comboActive !== false,
        updatedAt: String(d.updatedAt || '')
      });
    } else if (recType === 'BANNER' || docId.startsWith('banner_')) {
      banners.push({
        id: Number(d.id) || 0,
        title: String(d.title || d.name || ''),
        subtitle: String(d.subtitle || ''),
        badge: String(d.badge || 'FEATURED'),
        imageBase64: String(d.imageBase64 || d.image || ''),
        targetQuery: String(d.targetQuery || ''),
        sortOrder: Number(d.sortOrder) || Number(d.id) || 0,
        bannerActive: d.bannerActive !== false,
        updatedAt: String(d.updatedAt || '')
      });
    } else if (d.isActive !== false && d.name) {
      categories.push({
        id: Number(d.id) || 0,
        name: String(d.name || ''),
        iconKey: String(d.iconKey || 'devices'),
        imageBase64: String(d.imageBase64 || d.image || ''),
        subCategories: Array.isArray(d.subCategories)
          ? d.subCategories.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim())
          : [],
        sortOrder: Number(d.sortOrder) || Number(d.id) || 0,
        isActive: d.isActive !== false
      });
    }
  }
  categories.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  combos.sort((a, b) => b.id - a.id);
  banners.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  posQrs.sort((a, b) => a.id - b.id);
  return { categories, combos, banners, posQrs };
}

export async function upsertFirestoreMetaDoc(docId, payloadObj) {
  try {
    const updatedAt = payloadObj.updatedAt || new Date().toISOString();
    const res = await fetch(`${FIRESTORE_BASE}/categories/${encodeURIComponent(docId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          payload: { stringValue: JSON.stringify({ ...payloadObj, updatedAt }) },
          updatedAt: { stringValue: updatedAt }
        }
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteFirestoreMetaDoc(docId) {
  try {
    const res = await fetch(`${FIRESTORE_BASE}/categories/${encodeURIComponent(docId)}`, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchFirestoreProductsPublicWithStatus() {
  try {
    const res = await fetch(`${FIRESTORE_BASE}/products?pageSize=200`, {
      method: 'GET',
      cache: 'no-store'
    });
    if (!res.ok) return { ok: false, products: [] };
    const data = await res.json().catch(() => ({}));
    const docs = (data.documents || []).map(docToObject);
    return { ok: true, products: mapFirestoreProducts(docs) };
  } catch {
    return { ok: false, products: [] };
  }
}

export async function fetchFirestoreProductsPublic() {
  const docs = await fetchFirestoreCollection('products');
  return mapFirestoreProducts(docs);
}

function mapFirestoreProducts(docs) {
  return docs
    .filter((p) => p && !p.isDeleted && p.isActive !== false && p.name)
    .map((p) => {
      const resImg = p.imageRes ? `/images/${p.imageRes}.jpg` : '';
      const galleryResImgs = Array.isArray(p.galleryRes)
        ? p.galleryRes.filter((x) => typeof x === 'string' && x.length > 0).map((x) => `/images/${x}.jpg`)
        : [];
      const rawPrimaryImg = String(p.imageBase64 || p.image || resImg || '');
      const primaryImg = resolveSmartProductImage({ name: p.name, image: rawPrimaryImg });
      const allImgs = [
        primaryImg,
        ...(Array.isArray(p.extraImagesBase64) ? p.extraImagesBase64 : []),
        resImg,
        ...galleryResImgs
      ]
        .filter((x) => typeof x === 'string' && x.length > 0 && x !== '/images/shop_banner.jpg');
      return {
        id: Number(p.id) || Date.now(),
        name: String(p.name || ''),
        hi: String(p.hi || p.name || ''),
        ur: String(p.ur || p.name || ''),
        brand: String(p.brand || 'Mujahid'),
        category: String(p.category || 'Audio & Electronics'),
        subCategory: String(p.subCategory || p.brand || ''),
        keywords: String(p.keywords || `${p.name || ''} ${p.brand || ''} ${p.category || ''}`),
        displayPrice: Number(p.displayPrice) || 0,
        mrp: Number(p.mrp) || Number(p.displayPrice) || 0,
        costPrice: Number(p.costPrice) || 0,
        minPrice: Number(p.minPrice) || 0,
        stock: Number(p.stock) || 0,
        available: p.available !== false && (Number(p.stock) || 0) > 0,
        warranty: String(p.warranty || '').trim(),
        description: String(p.description || ''),
        image: primaryImg,
        images: Array.from(new Set(allImgs)).slice(0, 8),
        colorVariants: Array.isArray(p.colorVariants) ? p.colorVariants : [],
        is99Store: Boolean(p.is99Store),
        videoUrl: String(p.videoUrl || ''),
        rating: Number(p.rating) || 4.6,
        featured: Boolean(p.featured),
        arrivalDateKey: String(p.arrivalDateKey || ''),
        updatedAt: String(p.updatedAt || new Date().toISOString())
      };
    });
}

export async function upsertFirestoreOrder(order) {
  if (!order?.orderNo) return false;
  try {
    const updatedAt = order.updatedAt || new Date().toISOString();
    const res = await fetch(`${FIRESTORE_BASE}/orders/${encodeURIComponent(order.orderNo)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          payload: { stringValue: JSON.stringify(order) },
          updatedAt: { stringValue: updatedAt }
        }
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchFirestoreOrders() {
  const docs = await fetchFirestoreCollection('orders');
  return docs
    .filter((o) => o && o.orderNo && !o.isDeleted)
    .map((o) => ({
      ...o,
      orderNo: String(o.orderNo),
      customerName: String(o.customerName || 'Customer'),
      customerPhone: String(o.customerPhone || ''),
      customerEmail: String(o.customerEmail || ''),
      address: String(o.address || ''),
      mapUrl: String(o.mapUrl || ''),
      latitude: Number(o.latitude) || 0,
      longitude: Number(o.longitude) || 0,
      items: Array.isArray(o.items) ? o.items : [],
      total: Number(o.total) || 0,
      subtotal: Number(o.subtotal) || Number(o.total) || 0,
      discount: Number(o.discount) || 0,
      status: String(o.status || 'NEW'),
      payMethod: String(o.payMethod || 'Razorpay Online'),
      paymentMethod: String(o.paymentMethod || o.payMethod || 'RAZORPAY'),
      utrRef: String(o.utrRef || o.paymentUtr || ''),
      paymentUtr: String(o.paymentUtr || o.utrRef || ''),
      paymentVerified: Boolean(o.paymentVerified),
      createdAt: String(o.createdAt || o.updatedAt || new Date().toISOString()),
      updatedAt: String(o.updatedAt || o.createdAt || new Date().toISOString())
    }));
}

export async function upsertFirestoreProduct(prod) {
  if (!prod?.id) return false;
  try {
    const updatedAt = prod.updatedAt || new Date().toISOString();
    const docId = `prod_${String(prod.id).replace(/[^A-Za-z0-9_-]/g, '_')}`;
    const res = await fetch(`${FIRESTORE_BASE}/products/${encodeURIComponent(docId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          payload: { stringValue: JSON.stringify(prod) },
          updatedAt: { stringValue: updatedAt }
        }
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}
