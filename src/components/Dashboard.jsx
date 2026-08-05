import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  IndianRupee, 
  Scale, 
  Wallet, 
  QrCode, 
  AlertCircle, 
  PlusCircle, 
  BookOpen, 
  TrendingUp, 
  ChevronRight,
  Receipt,
  Sparkles,
  ArrowDownLeft,
  ArrowUpRight,
  PackageCheck,
  Archive
} from 'lucide-react';

import { calculateTradeInWeightByMetal, isEstimateDoc } from '../utils/jewelleryMath';

export default function Dashboard() {
  const { bills = [], purchases = [], openingStock = [], setActiveTab, setPrintedInvoice } = useApp();
  const [selectedMetal, setSelectedMetal] = useState('Gold');
  const [docFilter, setDocFilter] = useState('ALL'); // 'ALL' | 'invoice' | 'estimate'

  const rawBillsList = Array.isArray(bills) ? bills : [];
  
  // Filter bills by Document Type (Tax Invoice vs Estimate vs All)
  const billsList = rawBillsList.filter((b) => {
    const isEst = isEstimateDoc(b);
    if (docFilter === 'invoice' && isEst) return false;
    if (docFilter === 'estimate' && !isEst) return false;
    return true;
  });

  const purchasesList = Array.isArray(purchases) ? purchases : [];
  const stockList = Array.isArray(openingStock) ? openingStock : [];

  // Compute daily financial stats
  const totalSales = billsList.reduce((sum, b) => sum + (b.totals?.grandTotal || 0), 0);
  const cashCollected = billsList.reduce((sum, b) => sum + (b.payments?.cash || 0), 0);
  const upiCollected = billsList.reduce((sum, b) => sum + (b.payments?.upi || 0), 0);
  const creditOutstanding = billsList.reduce((sum, b) => sum + (b.payments?.credit || 0), 0);

  // --- METAL INTAKE & NET STOCK BIFURCATION (GOLD / SILVER) ---
  const isGold = selectedMetal === 'Gold';

  const openingMetalWeight = stockList
    .filter((s) => (s.metal || 'Gold').toLowerCase() === selectedMetal.toLowerCase())
    .reduce((sum, s) => sum + (Number(s.netWeight) || 0), 0);

  const purchasedMetalWeight = purchasesList
    .filter((p) => (p.metal || 'Gold').toLowerCase() === selectedMetal.toLowerCase())
    .reduce((sum, p) => sum + (Number(p.netWeight) || 0), 0);

  const tradeInMetalWeight = billsList.reduce(
    (sum, b) => sum + calculateTradeInWeightByMetal(b, selectedMetal),
    0
  );

  const totalMetalIntake = openingMetalWeight + purchasedMetalWeight + tradeInMetalWeight;

  const metalSoldWeight = billsList.reduce((sum, b) => {
    if (Array.isArray(b.items) && b.items.length > 0) {
      const metalItemsNet = b.items
        .filter((i) => {
          const itemMetal = (i.metal || i.metalType || 'Gold').toLowerCase();
          return isGold ? (itemMetal.includes('gold') || !itemMetal) : itemMetal.includes('silver');
        })
        .reduce((iSum, i) => iSum + (Number(i.netWeight) || 0), 0);
      return sum + metalItemsNet;
    }
    return isGold ? (sum + (Number(b.totals?.netWeight) || 0)) : sum;
  }, 0);

  const netMetalStock = totalMetalIntake - metalSoldWeight;

  return (
    <div className="px-3 sm:px-4 py-3 sm:py-5 space-y-4 sm:space-y-5 pb-0 max-w-full md:max-w-5xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-amber-950 to-slate-900 rounded-2xl p-4 text-white shadow-xl border border-amber-500/20 relative overflow-hidden">
        <div className="absolute right-[-20px] top-[-20px] w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-amber-400 font-semibold mb-1">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="truncate">Showroom Sales Dashboard</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">Daily Performance Summary</h2>
            <p className="text-xs text-slate-400 mt-0.5 hidden sm:block">Live store counters for {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
          </div>

          <button
            onClick={() => setActiveTab('new_invoice')}
            className="bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-400/20 active:scale-95 transition-transform shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            New Bill
          </button>
        </div>
      </div>

      {/* Document Type View Filter Selector */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
        <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider px-1">Filter Document View:</span>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setDocFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              docFilter === 'ALL'
                ? 'bg-slate-900 text-amber-400 shadow-sm ring-2 ring-slate-900'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Documents ({rawBillsList.length})
          </button>
          <button
            type="button"
            onClick={() => setDocFilter('invoice')}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              docFilter === 'invoice'
                ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-600'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Tax Invoices Only ({rawBillsList.filter((b) => b.docType !== 'estimate' && !b.invoiceNo?.startsWith('EST')).length})
          </button>
          <button
            type="button"
            onClick={() => setDocFilter('estimate')}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              docFilter === 'estimate'
                ? 'bg-amber-500 text-slate-950 shadow-sm ring-2 ring-amber-500'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Estimates / Quotations Only ({rawBillsList.filter((b) => b.docType === 'estimate' || b.invoiceNo?.startsWith('EST')).length})
          </button>
        </div>
      </div>

      {/* --- METAL INTAKE, SALES & NET STOCK BIFURCATION CARD --- */}
      <div className="bg-white rounded-2xl border border-amber-200/80 shadow-md p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-2 gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">{selectedMetal} Weight Intake vs Sales Bifurcation</h3>
              <p className="text-[11px] text-slate-500">Real-time metal movement & available net stock balance</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {/* Metal Selector Switch */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedMetal('Gold')}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  selectedMetal === 'Gold'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Gold
              </button>
              <button
                type="button"
                onClick={() => setSelectedMetal('Silver')}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  selectedMetal === 'Silver'
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Silver
              </button>
            </div>

            <button
              onClick={() => setActiveTab('stock_report')}
              className="text-xs text-amber-600 font-bold flex items-center gap-0.5 hover:underline"
            >
              Stock Details
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {/* Purchase Intake */}
          <div className="bg-emerald-50/70 border border-emerald-200 p-3 rounded-xl">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
              <span className="flex items-center gap-1">
                <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                Purchase & Intake
              </span>
              <span className="text-[10px] bg-emerald-200/60 text-emerald-900 px-1.5 py-0.5 rounded font-mono">Inflow</span>
            </div>
            <p className="text-xl font-black text-emerald-950 mt-1.5">{totalMetalIntake.toFixed(2)} g</p>
            <div className="text-[10px] text-emerald-700 mt-1 space-y-0.5">
              <p>• Refinery Purchase: {purchasedMetalWeight.toFixed(2)} g</p>
              <p>• Opening Stock: {openingMetalWeight.toFixed(2)} g</p>
              {tradeInMetalWeight > 0 && <p>• Customer Trade-in: {tradeInMetalWeight.toFixed(2)} g</p>}
            </div>
          </div>

          {/* Sales Outflow */}
          <div className="bg-rose-50/70 border border-rose-200 p-3 rounded-xl">
            <div className="flex items-center justify-between text-xs font-bold text-rose-800">
              <span className="flex items-center gap-1">
                <ArrowUpRight className="w-4 h-4 text-rose-600" />
                Sales Outflow
              </span>
              <span className="text-[10px] bg-rose-200/60 text-rose-900 px-1.5 py-0.5 rounded font-mono">Outflow</span>
            </div>
            <p className="text-xl font-black text-rose-950 mt-1.5">{metalSoldWeight.toFixed(2)} g</p>
            <p className="text-[10px] text-rose-700 mt-1">
              Net {selectedMetal.toLowerCase()} jewellery weight sold to customers in {bills.length} sales invoices
            </p>
          </div>

          {/* Net Available Stock */}
          <div className="bg-gradient-to-br from-amber-50 to-amber-100/70 border border-amber-300 p-3 rounded-xl">
            <div className="flex items-center justify-between text-xs font-bold text-amber-900">
              <span className="flex items-center gap-1">
                <PackageCheck className="w-4 h-4 text-amber-600" />
                Net Live {selectedMetal} Stock
              </span>
              <span className="text-[10px] bg-amber-200 text-amber-950 px-1.5 py-0.5 rounded font-extrabold">Balance</span>
            </div>
            <p className={`text-xl font-black mt-1.5 ${netMetalStock < 0 ? 'text-rose-600' : 'text-amber-700'}`}>
              {netMetalStock.toFixed(2)} g
            </p>
            <p className="text-[10px] text-amber-800 mt-1 font-medium">
              Net Stock = Total Intake (Opening + Purchases + Trade-in) - Sales Outflow
            </p>
            <button
              onClick={() => setActiveTab('opening_stock')}
              className="mt-2 w-full py-1.5 px-2 text-[11px] font-extrabold bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg flex items-center justify-center gap-1 shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Manage Opening Stock Register</span>
            </button>
          </div>
        </div>
      </div>

      {/* Primary Financial Statistics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Total Sales Card */}
        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Today's Sales</p>
            <p className="text-base font-extrabold text-slate-900">₹{totalSales.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-emerald-600 font-medium">{bills.length} bills generated</p>
          </div>
        </div>

        {/* Cash Collected Card */}
        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Cash</p>
            <p className="text-base font-extrabold text-slate-900">₹{cashCollected.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-slate-400">Drawer Balance</p>
          </div>
        </div>

        {/* UPI Collected Card */}
        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">UPI / QR</p>
            <p className="text-base font-extrabold text-slate-900">₹{upiCollected.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-slate-400">Bank Direct</p>
          </div>
        </div>

        {/* Credit Dues Card */}
        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Credit Dues</p>
            <p className="text-base font-extrabold text-rose-600">₹{creditOutstanding.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-rose-400 font-medium">Customer Credit</p>
          </div>
        </div>
      </div>

      {/* Quick Action Navigation Grid */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider px-1">Quick Actions</h3>
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => setActiveTab('new_invoice')}
            className="bg-gradient-to-b from-amber-500 to-amber-600 text-slate-950 p-3.5 rounded-2xl font-bold flex flex-col items-center justify-center text-center shadow-md shadow-amber-500/20 active:scale-95 transition-transform"
          >
            <PlusCircle className="w-6 h-6 mb-1.5 stroke-[2.5]" />
            <span className="text-xs font-extrabold">New Bill</span>
          </button>

          <button
            onClick={() => setActiveTab('daybook')}
            className="bg-white hover:bg-slate-50 text-slate-800 p-3.5 rounded-2xl font-bold flex flex-col items-center justify-center text-center border border-slate-200 shadow-sm active:scale-95 transition-transform"
          >
            <BookOpen className="w-6 h-6 mb-1.5 text-slate-700" />
            <span className="text-xs font-bold">Daybook</span>
          </button>

          <button
            onClick={() => setActiveTab('rates')}
            className="bg-white hover:bg-slate-50 text-slate-800 p-3.5 rounded-2xl font-bold flex flex-col items-center justify-center text-center border border-slate-200 shadow-sm active:scale-95 transition-transform"
          >
            <TrendingUp className="w-6 h-6 mb-1.5 text-amber-600" />
            <span className="text-xs font-bold">Today Rates</span>
          </button>
        </div>
      </div>

      {/* Recent Sales Ledger Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-amber-600" />
            <h3 className="font-bold text-slate-900 text-sm">Recent Invoices</h3>
          </div>
          <button
            onClick={() => setActiveTab('daybook')}
            className="text-xs text-amber-600 font-bold flex items-center gap-0.5 hover:underline"
          >
            View All ({bills.length})
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {bills.slice(0, 4).map((bill) => (
            <div
              key={bill.id}
              onClick={() => setPrintedInvoice(bill)}
              className="py-2.5 flex items-center justify-between hover:bg-slate-50 rounded-xl px-2 cursor-pointer transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs text-slate-900 truncate">{bill.invoiceNo}</span>
                  <span className="text-[10px] text-slate-400 shrink-0">{bill.time}</span>
                </div>
                <p className="text-xs text-slate-600 font-medium truncate">{bill.customer?.name || 'Walk-in Customer'}</p>
                <p className="text-[10px] text-slate-400 truncate">{bill.items?.length || 0} item(s) • {bill.customer?.phone}</p>
              </div>

              <div className="text-right">
                <p className="font-extrabold text-sm text-slate-900">
                  ₹{bill.totals?.grandTotal?.toLocaleString('en-IN')}
                </p>
                <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  bill.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                }`}>
                  {bill.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
