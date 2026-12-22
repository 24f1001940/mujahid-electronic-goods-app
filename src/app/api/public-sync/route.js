// src/app/api/public-sync/route.js
import { NextResponse } from 'next/server';
import { getAdminSupabase, isSharedDatabaseConfigured } from '@/lib/server/supabase';
import { ensureMegSchema, getCloudSyncState, isMissingTableError, isPostgresConfigured } from '@/lib/server/schemaManager';
import { cookies } from 'next/headers';
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from '@/lib/auth';
import { hashCustomerPassword, isCustomerPasswordHash, verifyCustomerPassword } from '@/lib/customerPassword';
import { fetchFirestoreCollection, fetchFirestoreOrders, fetchFirestoreProductsPublic, upsertFirestoreOrder } from '@/lib/server/firebaseSync';

const NO_STORE = { 'Cache-Control': 'no-store' };

async function resetInProgressResponse(expectedEpoch) {
  const state = await getCloudSyncState();
  if (state.resetting || state.epoch !== expectedEpoch) {
    return NextResponse.json(
      { success: false, offline: true, syncEpoch: state.epoch, error: 'The shop database is resetting. Retry shortly.' },
      { status: 503, headers: NO_STORE }
    );
  }
  return null;
}

function normalizePhone(value) {
  return String(value || '').replace(/\D/g, '').slice(-10);
}

function sanitizeCustomer(cust) {
  if (!cust || typeof cust !== 'object') return null;
  const { password: _password, passwordHash: _passwordHash, ...safe } = cust;
  return safe;
}

async function fetchCustomerRecords(supabase, lookupPhone, lookupRef) {
  const [custRes, ordRes, repRes, invRes, topupRes, revRes, redRes] = await Promise.all([
    lookupPhone.length === 10
      ? supabase.from('meg_customers').select('payload').eq('phone', lookupPhone).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from('meg_orders').select('payload'),
    supabase.from('meg_repairs').select('payload'),
    supabase.from('meg_invoices').select('payload'),
    lookupPhone.length === 10 ? supabase.from('meg_wallet_topups').select('payload') : Promise.resolve({ data: [] }),
    lookupPhone.length === 10 ? supabase.from('meg_review_requests').select('payload') : Promise.resolve({ data: [] }),
    lookupPhone.length === 10 ? supabase.from('meg_redeem_requests').select('payload') : Promise.resolve({ data: [] })
  ]);

  const matchesPhone = (val) => lookupPhone.length === 10 && normalizePhone(val) === lookupPhone;
  const matchesRef = (val) => lookupRef && String(val || '').trim().toLowerCase() === lookupRef;

  const customer = sanitizeCustomer(custRes.data?.payload);

  const orders = (ordRes.data || [])
    .map((r) => r.payload)
    .filter((o) => o && !o.isDeleted && (matchesPhone(o.customerPhone) || matchesRef(o.orderNo)));

  const repairs = (repRes.data || [])
    .map((r) => r.payload)
    .filter((r) => r && !r.isDeleted && (matchesPhone(r.customerPhone) || matchesRef(r.tokenNo)));

  const invoices = (invRes.data || [])
    .map((r) => r.payload)
    .filter((i) => i && !i.isDeleted && (matchesPhone(i.customerPhone) || matchesRef(i.invoiceNo)));

  const walletTopups = (topupRes.data || [])
    .map((r) => r.payload)
    .filter((t) => t && !t.isDeleted && matchesPhone(t.customerPhone));

  const reviewRequests = (revRes.data || [])
    .map((r) => r.payload)
    .filter((rv) => rv && !rv.isDeleted && matchesPhone(rv.customerPhone));

  const redeemRequests = (redRes.data || [])
    .map((r) => r.payload)
    .filter((rd) => rd && !rd.isDeleted && matchesPhone(rd.customerPhone));

  return { customer, orders, repairs, invoices, walletTopups, reviewRequests, redeemRequests };
}

export async function GET(request) {
  if (!isSharedDatabaseConfigured()) {
    return NextResponse.json({ success: false, offline: true, syncEpoch: 0, error: 'Database not configured' }, { status: 200, headers: NO_STORE });
  }

  try {
    const { searchParams } = new URL(request.url);
    const phone = normalizePhone(searchParams.get('phone'));
    const rawQuery = (searchParams.get('query') || '').trim();
    const queryPhone = normalizePhone(rawQuery);
    const queryRef = /^(ord|rep|meg)-/i.test(rawQuery) && rawQuery.length >= 6 ? rawQuery.toLowerCase() : '';
    const lookupPhone = queryPhone.length === 10 ? queryPhone : phone.length === 10 ? phone : '';

    const syncState = await getCloudSyncState();
    if (syncState.resetting) {
      return NextResponse.json({ success: false, offline: true, syncEpoch: syncState.epoch, error: 'The shop database is resetting. Retry shortly.' }, { status: 503, headers: NO_STORE });
    }
    const supabase = getAdminSupabase();

    let [prodRes, couponRes, qrRes] = await Promise.all([
      supabase.from('meg_products').select('payload'),
      supabase.from('meg_coupons').select('payload'),
      supabase.from('meg_qrs').select('payload')
    ]);

    if (
      (isMissingTableError(prodRes.error) || isMissingTableError(couponRes.error) || isMissingTableError(qrRes.error)) &&
      isPostgresConfigured()
    ) {
      await ensureMegSchema();
      [prodRes, couponRes, qrRes] = await Promise.all([
        supabase.from('meg_products').select('payload'),
        supabase.from('meg_coupons').select('payload'),
        supabase.from('meg_qrs').select('payload')
      ]);
    }

    const warnings = [];
    if (prodRes.error) warnings.push(`meg_products: ${prodRes.error.message}`);
    if (couponRes.error) warnings.push(`meg_coupons: ${couponRes.error.message}`);
    if (qrRes.error) warnings.push(`meg_qrs: ${qrRes.error.message}`);

    // Strip private costPrice/minPrice and pass soft-delete flags cleanly
    const supabaseProducts = (prodRes.data || []).map((r) => {
      const { costPrice: _cost, minPrice: _min, ...publicProd } = r.payload || {};
      return publicProd;
    });
    // Also merge live products from Firebase Cloud Firestore so products added on Android appear immediately on the website!
    const firestoreProducts = await fetchFirestoreProductsPublic();
    const firestoreCategories = await fetchFirestoreCollection('categories');
    const mergedById = new Map();
    for (const p of supabaseProducts) {
      if (p?.id != null) mergedById.set(String(p.id), p);
    }
    for (const fp of firestoreProducts) {
      if (fp?.id != null) {
        const existing = mergedById.get(String(fp.id));
        const fpTs = Date.parse(fp.updatedAt || '') || 0;
        const exTs = Date.parse(existing?.updatedAt || '') || 0;
        if (!existing || fpTs >= exTs) {
          mergedById.set(String(fp.id), fp);
        }
      }
    }
    const products = Array.from(mergedById.values());
    const coupons = (couponRes.data || [])
      .map((r) => r.payload)
      .filter((c) => c && c.code);
    const qrs = (qrRes.data || [])
      .map((r) => r.payload)
      .filter((q) => q && !q.isDeleted);

    let customerData = {
      customer: null,
      orders: [],
      repairs: [],
      invoices: [],
      walletTopups: [],
      reviewRequests: [],
      redeemRequests: []
    };

    if (lookupPhone.length === 10 || queryRef) {
      customerData = await fetchCustomerRecords(supabase, lookupPhone, queryRef);
    }

    // Merge live Firebase Firestore orders so Phone 2 orders appear on Website Admin & matching Customer Profiles!
    const cookieStore = await cookies();
    const isAdminReq = verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
    const lookupEmail = String(searchParams.get('email') || '').trim().toLowerCase();
    const firestoreOrders = await fetchFirestoreOrders();
    const visibleFirestoreOrders = firestoreOrders.filter((o) => {
      if (isAdminReq) return true;
      const ordPhone = normalizePhone(o.customerPhone);
      const ordEmail = String(o.customerEmail || '').trim().toLowerCase();
      if (lookupPhone.length === 10 && ordPhone === lookupPhone) return true;
      if (lookupEmail && ordEmail && ordEmail === lookupEmail) return true;
      if (queryRef && String(o.orderNo || '').trim().toLowerCase() === queryRef) return true;
      return false;
    });
    const mergedOrdersMap = new Map();
    for (const o of [...(customerData.orders || []), ...visibleFirestoreOrders]) {
      if (o?.orderNo) {
        const prev = mergedOrdersMap.get(o.orderNo);
        const tsNew = Date.parse(o.updatedAt || '') || 0;
        const tsPrev = Date.parse(prev?.updatedAt || '') || 0;
        if (!prev || tsNew >= tsPrev) mergedOrdersMap.set(o.orderNo, o);
      }
    }
    customerData.orders = Array.from(mergedOrdersMap.values());
    const currentSyncState = await getCloudSyncState();
    if (currentSyncState.resetting || currentSyncState.epoch !== syncState.epoch) {
      return NextResponse.json({ success: false, offline: true, syncEpoch: currentSyncState.epoch, error: 'The shop database is resetting. Retry shortly.' }, { status: 503, headers: NO_STORE });
    }

    return NextResponse.json(
      {
        syncEpoch: syncState.epoch,
        success: !prodRes.error,
        offline: Boolean(prodRes.error),
        error: prodRes.error ? prodRes.error.message : undefined,
        warnings: warnings.length > 0 ? warnings : undefined,
        productsSynced: !prodRes.error || firestoreProducts.length > 0,
        couponsSynced: !couponRes.error,
        qrsSynced: !qrRes.error,
        products,
        categories: firestoreCategories.filter((c) => c && c.isActive !== false),
        coupons,
        qrs,
        ...customerData
      },
      { headers: NO_STORE }
    );
  } catch (err) {
    return NextResponse.json({ success: false, offline: true, error: err.message }, { status: 200, headers: NO_STORE });
  }
}

export async function POST(request) {
  if (!isSharedDatabaseConfigured()) {
    return NextResponse.json({ success: false, offline: true, error: 'Database not configured' }, { status: 503, headers: NO_STORE });
  }

  try {
    const syncState = await getCloudSyncState();
    if (syncState.resetting) {
      return NextResponse.json({ success: false, offline: true, syncEpoch: syncState.epoch, error: 'The shop database is resetting. Retry shortly.' }, { status: 503, headers: NO_STORE });
    }
    const body = await request.json();
    const { action, data } = body || {};
    const supabase = getAdminSupabase();
    const now = new Date().toISOString();

    if (action === 'customer_signup') {
      const cleanPhone = normalizePhone(data?.phone);
      const name = typeof data?.name === 'string' ? data.name.trim() : '';
      const password = typeof data?.password === 'string' && data.password.length <= 256 ? data.password : '';
      const suppliedPasswordHash = isCustomerPasswordHash(data?.passwordHash) ? data.passwordHash : '';
      if (cleanPhone.length !== 10 || !name || (!password && !suppliedPasswordHash)) {
        return NextResponse.json({ success: false, error: 'Valid name, 10-digit mobile number, and password are required.' }, { status: 400, headers: NO_STORE });
      }
      const { data: existing, error: readErr } = await supabase
        .from('meg_customers')
        .select('phone')
        .eq('phone', cleanPhone)
        .maybeSingle();
      if (readErr) {
        return NextResponse.json({ success: false, error: readErr.message }, { status: 503, headers: NO_STORE });
      }
      if (existing) {
        return NextResponse.json({ success: false, error: 'Account already exists for this mobile number. Please login!' }, { status: 409, headers: NO_STORE });
      }
      const customerRecord = {
        id: Number(data?.id) || Date.now() * 1000 + Math.floor(Math.random() * 1000),
        name: name.slice(0, 100),
        phone: cleanPhone,
        email: typeof data?.email === 'string' ? data.email.trim().slice(0, 140) : '',
        address: typeof data?.address === 'string' ? data.address.trim().slice(0, 300) : '',
        passwordHash: password ? await hashCustomerPassword(password) : suppliedPasswordHash,
        walletBalance: 0,
        createdAt: now,
        updatedAt: now
      };
      const resetFailure = await resetInProgressResponse(syncState.epoch);
      if (resetFailure) return resetFailure;
      const { error } = await supabase.from('meg_customers').insert({
        phone: cleanPhone,
        payload: customerRecord,
        updated_at: now
      });
      if (error?.code === '23505') {
        return NextResponse.json({ success: false, error: 'Account already exists for this mobile number. Please login!' }, { status: 409, headers: NO_STORE });
      }
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500, headers: NO_STORE });
      return NextResponse.json({ success: true, customer: sanitizeCustomer(customerRecord) }, { headers: NO_STORE });
    }

    if (action === 'customer_login') {
      const cleanPhone = normalizePhone(data?.phone);
      const password = typeof data?.password === 'string' ? data.password : '';
      if (cleanPhone.length !== 10 || !password) {
        return NextResponse.json({ success: false, error: 'Enter a valid 10-digit mobile number and password.' }, { status: 400, headers: NO_STORE });
      }
      const { data: row, error: readErr } = await supabase
        .from('meg_customers')
        .select('payload')
        .eq('phone', cleanPhone)
        .maybeSingle();
      if (readErr) {
        return NextResponse.json({ success: false, error: readErr.message }, { status: 503, headers: NO_STORE });
      }
      const storedHash = row?.payload?.passwordHash;
      const legacyPassword = row?.payload?.password;
      const matchesStoredPassword = isCustomerPasswordHash(storedHash)
        ? await verifyCustomerPassword(password, storedHash)
        : typeof legacyPassword === 'string' && legacyPassword === password;
      if (!row?.payload || !matchesStoredPassword) {
        return NextResponse.json({ success: false, error: 'Invalid mobile number or password.' }, { status: 401, headers: NO_STORE });
      }
      if (legacyPassword !== undefined || !isCustomerPasswordHash(storedHash)) {
        const resetFailure = await resetInProgressResponse(syncState.epoch);
        if (resetFailure) return resetFailure;
        const migrated = { ...row.payload, passwordHash: isCustomerPasswordHash(storedHash) ? storedHash : await hashCustomerPassword(password), updatedAt: now };
        delete migrated.password;
        const { error: migrationError } = await supabase.from('meg_customers').upsert({
          phone: cleanPhone,
          payload: migrated,
          updated_at: now
        });
        if (migrationError) return NextResponse.json({ success: false, error: migrationError.message }, { status: 503, headers: NO_STORE });
      }
      const customerData = await fetchCustomerRecords(supabase, cleanPhone, '');
      const resetFailure = await resetInProgressResponse(syncState.epoch);
      if (resetFailure) return resetFailure;
      return NextResponse.json({ success: true, ...customerData }, { headers: NO_STORE });
    }

    if (action === 'customer_upsert') {
      const cleanPhone = normalizePhone(data?.phone);
      if (cleanPhone.length !== 10) {
        return NextResponse.json({ success: false, error: 'Valid 10-digit mobile number is required.' }, { status: 400, headers: NO_STORE });
      }
      const { data: existingRow, error: readErr } = await supabase
        .from('meg_customers')
        .select('payload')
        .eq('phone', cleanPhone)
        .maybeSingle();
      if (readErr) {
        return NextResponse.json({ success: false, error: readErr.message }, { status: 503, headers: NO_STORE });
      }
      const existing = existingRow?.payload || {};
      const passwordHash = isCustomerPasswordHash(existing.passwordHash)
        ? existing.passwordHash
        : isCustomerPasswordHash(data?.passwordHash)
          ? data.passwordHash
          : typeof existing.password === 'string' && existing.password
            ? await hashCustomerPassword(existing.password)
            : typeof data?.password === 'string' && data.password
              ? await hashCustomerPassword(data.password)
              : '';
      const merged = {
        ...existing,
        id: existing.id || Number(data?.id) || Date.now() * 1000 + Math.floor(Math.random() * 1000),
        phone: cleanPhone,
        name: typeof data?.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 100) : existing.name || 'Customer',
        email: typeof data?.email === 'string' ? data.email.trim().slice(0, 140) : existing.email || '',
        address: typeof data?.address === 'string' ? data.address.trim().slice(0, 300) : existing.address || '',
        // Never allow public profile updates to overwrite the account password or inflate walletBalance.
        ...(passwordHash ? { passwordHash } : {}),
        walletBalance: typeof existing.walletBalance === 'number' ? existing.walletBalance : 0,
        createdAt: existing.createdAt || data?.createdAt || now,
        updatedAt: now
      };
      delete merged.password;
      if (!passwordHash) delete merged.passwordHash;
      const resetFailure = await resetInProgressResponse(syncState.epoch);
      if (resetFailure) return resetFailure;
      const { error } = await supabase.from('meg_customers').upsert({ phone: cleanPhone, payload: merged, updated_at: now });
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500, headers: NO_STORE });
      return NextResponse.json({ success: true, customer: sanitizeCustomer(merged) }, { headers: NO_STORE });
    }

    if (action === 'order_create') {
      const cleanPhone = normalizePhone(data?.customerPhone);
      const orderNo = typeof data?.orderNo === 'string' ? data.orderNo.trim() : '';
      const items = Array.isArray(data?.items) ? data.items : [];
      if (!orderNo || cleanPhone.length !== 10 || items.length === 0) {
        return NextResponse.json({ success: false, error: 'Invalid order details or mobile number.' }, { status: 400, headers: NO_STORE });
      }

      let walletUsed = Math.max(0, Number(data?.walletUsed) || 0);
      let updatedCustomer = null;
      if (walletUsed > 0) {
        const { data: custRow, error: custErr } = await supabase
          .from('meg_customers')
          .select('payload')
          .eq('phone', cleanPhone)
          .maybeSingle();
        if (custErr) return NextResponse.json({ success: false, error: custErr.message }, { status: 503, headers: NO_STORE });
        const cust = custRow?.payload;
        if (!cust || (Number(cust.walletBalance) || 0) < walletUsed) {
          return NextResponse.json({ success: false, error: 'Insufficient wallet balance.' }, { status: 409, headers: NO_STORE });
        }
        const nextCust = {
          ...cust,
          walletBalance: Math.max(0, (Number(cust.walletBalance) || 0) - walletUsed),
          updatedAt: now
        };
        const resetFailure = await resetInProgressResponse(syncState.epoch);
        if (resetFailure) return resetFailure;
        const { error: custUpdateErr } = await supabase.from('meg_customers').upsert({
          phone: cleanPhone,
          payload: nextCust,
          updated_at: now
        });
        if (custUpdateErr) return NextResponse.json({ success: false, error: custUpdateErr.message }, { status: 500, headers: NO_STORE });
        updatedCustomer = sanitizeCustomer(nextCust);
      }

      const orderPayload = {
        ...data,
        orderNo,
        customerPhone: cleanPhone,
        walletUsed,
        syncStatus: 'SYNCED',
        updatedAt: now
      };
      const resetFailure = await resetInProgressResponse(syncState.epoch);
      if (resetFailure) return resetFailure;
      const { error } = await supabase.from('meg_orders').upsert({ order_no: orderNo, payload: orderPayload, updated_at: now });
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500, headers: NO_STORE });
      // Also mirror order directly into Firebase Firestore so Android Admin receives website orders instantly!
      upsertFirestoreOrder(orderPayload).catch(() => {});
      return NextResponse.json({ success: true, order: orderPayload, customer: updatedCustomer }, { headers: NO_STORE });
    }

    if (action === 'wallet_topup_create') {
      const cleanPhone = normalizePhone(data?.customerPhone);
      const amount = Number(data?.amount) || 0;
      const utr = typeof data?.utr === 'string' ? data.utr.trim() : '';
      if (!data?.id || cleanPhone.length !== 10 || amount < 10 || !utr) {
        return NextResponse.json({ success: false, error: 'Enter valid amount (min ₹10) and UTR.' }, { status: 400, headers: NO_STORE });
      }
      const payload = { ...data, customerPhone: cleanPhone, amount, utr, status: 'PENDING', updatedAt: now };
      const resetFailure = await resetInProgressResponse(syncState.epoch);
      if (resetFailure) return resetFailure;
      const { error } = await supabase.from('meg_wallet_topups').upsert({ id: data.id, payload, updated_at: now });
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500, headers: NO_STORE });
      return NextResponse.json({ success: true, record: payload }, { headers: NO_STORE });
    }

    if (action === 'review_request_create') {
      const cleanPhone = normalizePhone(data?.customerPhone);
      const reviewerName = typeof data?.reviewerName === 'string' ? data.reviewerName.trim() : '';
      if (!data?.id || cleanPhone.length !== 10 || !reviewerName) {
        return NextResponse.json({ success: false, error: 'Enter your Google Maps reviewer name.' }, { status: 400, headers: NO_STORE });
      }
      const payload = { ...data, customerPhone: cleanPhone, reviewerName, status: 'PENDING', updatedAt: now };
      const resetFailure = await resetInProgressResponse(syncState.epoch);
      if (resetFailure) return resetFailure;
      const { error } = await supabase.from('meg_review_requests').upsert({ id: data.id, payload, updated_at: now });
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500, headers: NO_STORE });
      return NextResponse.json({ success: true, record: payload }, { headers: NO_STORE });
    }

    if (action === 'redeem_request_create') {
      const cleanPhone = normalizePhone(data?.customerPhone);
      const upiId = typeof data?.upiId === 'string' ? data.upiId.trim() : '';
      const amount = Number(data?.amount) || 0;
      if (!data?.id || cleanPhone.length !== 10 || !upiId || amount < 50) {
        return NextResponse.json({ success: false, error: 'Valid UPI ID and minimum ₹50 balance required.' }, { status: 400, headers: NO_STORE });
      }
      const payload = { ...data, customerPhone: cleanPhone, upiId, amount, status: 'PENDING', updatedAt: now };
      const resetFailure = await resetInProgressResponse(syncState.epoch);
      if (resetFailure) return resetFailure;
      const { error } = await supabase.from('meg_redeem_requests').upsert({ id: data.id, payload, updated_at: now });
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500, headers: NO_STORE });
      return NextResponse.json({ success: true, record: payload }, { headers: NO_STORE });
    }

    return NextResponse.json({ success: false, error: 'Unsupported public-sync action.' }, { status: 400, headers: NO_STORE });
  } catch (err) {
    return NextResponse.json({ success: false, offline: true, error: err.message }, { status: 500, headers: NO_STORE });
  }
}
