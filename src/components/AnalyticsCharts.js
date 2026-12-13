// src/components/AnalyticsCharts.js
'use client';

import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { TrendingUp, ArrowUpRight, ArrowDownRight, PackageCheck } from 'lucide-react';
import { getIstDateKey } from '@/lib/db';

const COLORS = ['#10b981', '#06b6d4', '#f59e0b', '#8b5cf6'];

export default function AnalyticsCharts({
  invoices = [],
  orders = [],
  products = [],
  stockMovements = [],
  showSecretCost = false
}) {
  const [ledgerFilter, setLedgerFilter] = useState('ALL');

  const activeInvoices = useMemo(() => invoices.filter((i) => !i.isDeleted), [invoices]);
  const activeOrders = useMemo(() => orders.filter((o) => !o.isDeleted), [orders]);
  const activeProducts = useMemo(() => products.filter((p) => !p.isDeleted), [products]);
  const activeMovements = useMemo(() => stockMovements.filter((m) => !m.isDeleted), [stockMovements]);

  // 1. Last 7 Days Sales & Profit Data (IST Asia/Kolkata business dates)
  const sevenDayData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const isoKey = getIstDateKey(d);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata' });

      const dayInv = activeInvoices.filter((inv) => {
        const key = inv.dateKey || (inv.createdAtIso ? getIstDateKey(inv.createdAtIso) : '');
        return key === isoKey;
      });
      const dayOrd = activeOrders.filter((o) => (o.createdAt ? getIstDateKey(o.createdAt) : '') === isoKey);

      const posSales = dayInv.reduce((s, x) => s + (Number(x.finalPayable) || 0), 0);
      const onlineSales = dayOrd.reduce((s, x) => s + (Number(x.total) || 0), 0);
      const profit = dayInv.reduce((s, x) => s + (Number(x.secretProfit) || 0), 0);

      days.push({
        date: label,
        Sales: posSales + onlineSales,
        Online: onlineSales,
        Profit: showSecretCost ? profit : 0
      });
    }
    return days;
  }, [activeInvoices, activeOrders, showSecretCost]);

  // 2. Payment Mode Breakdown
  const paymentData = useMemo(() => {
    let cash = 0;
    let upi = 0;
    let udhaar = 0;
    let other = 0;
    activeInvoices.forEach((inv) => {
      cash += inv.paymentBreakdown?.cash ?? (inv.paymentMode === 'CASH' ? inv.paidAmount || 0 : 0);
      upi += inv.paymentBreakdown?.upi ?? (inv.paymentMode === 'UPI' ? inv.paidAmount || 0 : 0);
      other += inv.paymentBreakdown?.other ?? 0;
      udhaar += inv.udhaarAmount || 0;
    });
    activeOrders.forEach((o) => {
      upi += Number(o.total) || 0;
    });
    return [
      { name: 'UPI / Online', value: upi },
      { name: 'Cash Drawer', value: cash },
      { name: 'Udhaar Due', value: udhaar },
      { name: 'Other / Wallet', value: other }
    ].filter((d) => d.value > 0);
  }, [activeInvoices, activeOrders]);

  // 3. Top Stock Items Bar Chart
  const stockChartData = useMemo(() => {
    return [...activeProducts]
      .sort((a, b) => (Number(b.stock) || 0) - (Number(a.stock) || 0))
      .slice(0, 7)
      .map((p) => ({
        name: p.name.length > 14 ? `${p.name.slice(0, 14)}…` : p.name,
        Stock: Number(p.stock) || 0
      }));
  }, [activeProducts]);

  // 4. Unified Sales / Purchase / Stock Movement Ledger
  const ledgerRows = useMemo(() => {
    const productMap = new Map(activeProducts.map((p) => [p.id, p.name]));
    const rows = activeMovements.map((m) => ({
      id: `mv-${m.id}`,
      date: m.createdAt ? new Date(m.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '-',
      rawDate: m.createdAt || '',
      type: m.type || (m.quantity > 0 ? 'RESTOCK' : 'SALE'),
      item: m.productName || productMap.get(m.productId) || `Product #${m.productId}`,
      qtyChange: Number(m.quantity) || 0,
      newStock: m.newStock ?? '-',
      ref: m.referenceId || 'Manual Update'
    }));

    return rows
      .filter((r) => ledgerFilter === 'ALL' || r.type === ledgerFilter)
      .sort((a, b) => (b.rawDate > a.rawDate ? 1 : -1))
      .slice(0, 30);
  }, [activeMovements, activeProducts, ledgerFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 7-Day Sales & Profit Trend */}
        <div className="lg:col-span-8 premium-panel space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" /> 7-Day Sales & Revenue Trend
              </h3>
              <p className="text-xs text-slate-400">Combined Counter POS + Online Customer Orders</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sevenDayData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="onlineGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="Sales" stroke="#10b981" strokeWidth={2.5} fill="url(#salesGrad)" />
                <Area type="monotone" dataKey="Online" stroke="#06b6d4" strokeWidth={2} fill="url(#onlineGrad)" />
                {showSecretCost && <Area type="monotone" dataKey="Profit" stroke="#f59e0b" strokeWidth={2} fillOpacity={0} />}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Breakdown Donut */}
        <div className="lg:col-span-4 premium-panel space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="font-black text-base">Payment Breakdown</h3>
            <p className="text-xs text-slate-400">UPI vs Cash vs Udhaar</p>
          </div>
          <div className="h-52 w-full">
            {paymentData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">No sales data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={paymentData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={75} paddingAngle={4}>
                    {paymentData.map((entry, idx) => (
                      <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '10px', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="flex flex-wrap gap-2 justify-center text-[11px]">
            {paymentData.map((d, idx) => (
              <span key={d.name} className="flex items-center gap-1 font-bold">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[idx % COLORS.length] }} />
                {d.name}: ₹{d.value.toLocaleString('en-IN')}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* STOCK LEVELS BAR CHART */}
      <div className="premium-panel space-y-3">
        <h3 className="font-black text-base flex items-center gap-2">
          <PackageCheck className="w-4 h-4 text-cyan-400" /> Inventory Stock Levels (Top Products)
        </h3>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stockChartData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '10px', fontSize: '12px' }} />
              <Bar dataKey="Stock" fill="#06b6d4" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* SALES, PURCHASE & STOCK MOVEMENT LEDGER TABLE */}
      <div className="premium-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-black text-base">📊 Sales, Purchase & Stock Movement Ledger</h3>
            <p className="text-xs text-slate-400">Tracks every item added, restocked, adjusted, or sold</p>
          </div>
          <div className="flex gap-1.5 text-xs font-bold">
            {['ALL', 'SALE', 'RESTOCK', 'ADJUSTMENT'].map((f) => (
              <button
                key={f}
                onClick={() => setLedgerFilter(f)}
                className={`px-3 py-1.5 rounded-xl cursor-pointer transition ${
                  ledgerFilter === f ? 'bg-cyan-500 text-slate-950' : 'bg-slate-100 dark:bg-slate-700/60 text-slate-400'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-400 uppercase text-[10px]">
                <th className="py-2.5 px-3">Date & Time</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Product</th>
                <th className="py-2.5 px-3 text-right">Qty Change</th>
                <th className="py-2.5 px-3 text-right">Closing Stock</th>
                <th className="py-2.5 px-3">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-700/60">
              {ledgerRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No stock or sales movements recorded yet. Add stock or make a sale to see live tracking here.
                  </td>
                </tr>
              ) : (
                ledgerRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                    <td className="py-2.5 px-3 text-slate-400 whitespace-nowrap">{row.date}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                          row.qtyChange > 0
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {row.qtyChange > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {row.type}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold">{row.item}</td>
                    <td className={`py-2.5 px-3 text-right font-black ${row.qtyChange > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {row.qtyChange > 0 ? `+${row.qtyChange}` : row.qtyChange}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold">{row.newStock}</td>
                    <td className="py-2.5 px-3 text-slate-400">{row.ref}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}