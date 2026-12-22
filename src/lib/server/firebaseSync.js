// src/lib/server/firebaseSync.js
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
  // Android app stores full JSON inside fields.payload.stringValue
  if (typeof fields?.payload?.stringValue === 'string') {
    try {
      const parsed = JSON.parse(fields.payload.stringValue);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      // Fall through to raw field parsing
    }
  }
  const obj = {};
  for (const [k, v] of Object.entries(fields)) {
    obj[k] = fromFirestoreValue(v);
  }
  const parts = String(doc?.name || '').split('/');
  if (!obj.id && parts.length > 0) {
    const tail = parts[parts.length - 1];
    const num = Number(tail);
    obj.id = Number.isFinite(num) && num > 0 ? num : tail;
  }
  return obj;
}

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFirestoreValue) } };
  }
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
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

export async function fetchFirestoreProductsPublic() {
  const docs = await fetchFirestoreCollection('products');
  return docs
    .filter((p) => p && !p.isDeleted && p.isActive !== false && p.name)
    .map((p) => {
      const resImg = p.imageRes ? `/images/${p.imageRes}.jpg` : '';
      const galleryResImgs = Array.isArray(p.galleryRes)
        ? p.galleryRes.filter((x) => typeof x === 'string' && x.length > 0).map((x) => `/images/${x}.jpg`)
        : [];
      const primaryImg = String(p.imageBase64 || p.image || resImg || '');
      const allImgs = [
        p.imageBase64 || p.image,
        ...(Array.isArray(p.extraImagesBase64) ? p.extraImagesBase64 : []),
        resImg,
        ...galleryResImgs
      ]
        .filter((x) => typeof x === 'string' && x.length > 0);
      return {
        id: Number(p.id) || Date.now(),
        name: String(p.name || ''),
        hi: String(p.hi || p.name || ''),
        ur: String(p.ur || p.name || ''),
        brand: String(p.brand || 'Mujahid'),
        category: String(p.category || 'Audio & Electronics'),
        keywords: String(p.keywords || `${p.name || ''} ${p.brand || ''} ${p.category || ''}`),
        displayPrice: Number(p.displayPrice) || 0,
        mrp: Number(p.mrp) || Number(p.displayPrice) || 0,
        stock: Number(p.stock) || 0,
        available: p.available !== false && (Number(p.stock) || 0) > 0,
        warranty: String(p.warranty || '6 Months Warranty'),
        description: String(p.description || ''),
        image: primaryImg,
        images: Array.from(new Set(allImgs)).slice(0, 8),
        colorVariants: Array.isArray(p.colorVariants) ? p.colorVariants : [],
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
