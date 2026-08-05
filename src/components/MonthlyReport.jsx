import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Calendar, TrendingUp, DollarSign, FileSpreadsheet, ArrowUpRight, ArrowDownRight, Award, Scale, ArrowDownLeft, PackageCheck, Download } from 'lucide-react';
import { exportToExcel } from '../utils/exportUtils';
import { calculateTradeInWeightByMetal, getBillTaxableAndGst } from '../utils/jewelleryMath';

export default function MonthlyReport() {
  const { bills = [], purchases = [], openingStock = [] } = useApp();

  // Dynamically compute month options (current month, past 12 months, plus any months from bills & purchases)
  const availableMonths = useMemo(() => {
    const monthMap = new Map();

    const addMonthDate = (d) => {
      if (!d || isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const value = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }); // e.g. "Aug 2026"
      const label = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });  // e.g. "August 2026"
      if (!monthMap.has(key)) {
        monthMap.set(key, { key, value, label, time: new Date(d.getFullYear(), d.getMonth(), 1).getTime() });
      }
    };

    // 1. Always include current calendar month and past 12 months dynamically
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      addMonthDate(d);
    }

    // 2. Add months from actual sales bills
    (bills || []).forEach((b) => {
      if (b.createdAt) {
        const d = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
        addMonthDate(d);
      }
      if (b.date) {
        const d = new Date(b.date);
        addMonthDate(d);
      }
    });

    // 3. Add months from actual purchases
    (purchases || []).forEach((p) => {
      if (p.createdAt) {
        const d = p.createdAt?.toDate ? p.createdAt.toDate() : new Date(p.createdAt);
        addMonthDate(d);
      }
      if (p.date) {
        const d = new Date(p.date);
        addMonthDate(d);
      }
    });

    // Sort descending (latest/newest month on top)
    return Array.from(monthMap.values()).sort((a, b) => b.time - a.time);
  }, [bills, purchases]);

  const defaultMonth = availableMonths[0]?.value || new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [selectedMetal, setSelectedMetal] = useState('Gold'); // 'Gold' | 'Silver' | 'ALL'

  const matchesSelectedMonth = (recordDate, createdAt) => {
    if (!selectedMonth) return true;
    const target = selectedMonth.toLowerCase().trim();

    if (recordDate && typeof recordDate === 'string' && recordDate.toLowerCase().includes(target)) {
      return true;
    }
    if (recordDate) {
      const d = new Date(recordDate);
      if (!isNaN(d.getTime())) {
        const monthStr = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }).toLowerCase();
        if (monthStr === target) return true;
      }
    }
    if (createdAt) {
      const d = createdAt?.toDate ? createdAt.toDate() : new Date(createdAt);
      if (!isNaN(d.getTime())) {
        const monthStr = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }).toLowerCase();
        if (monthStr === target) return true;
      }
    }
    return false;
  };

  // Filter bills and purchases by selectedMonth (e.g. "Aug 2026")
  const filteredBills = bills.filter((b) => matchesSelectedMonth(b.date, b.createdAt));
  const filteredPurchases = purchases.filter((p) => matchesSelectedMonth(p.date, p.createdAt));

  // Calculate Monthly Financial Metrics (filtered by selectedMonth and selectedMetal)
  const totalSalesValue = filteredBills.reduce((sum, b) => {
    if (selectedMetal === 'ALL') return sum + (b.totals?.grandTotal || 0);
    if (Array.isArray(b.items) && b.items.length > 0) {
      const metalSum = b.items
        .filter((i) => {
          const m = (i.metal || i.metalType || 'Gold').toLowerCase();
          return selectedMetal === 'Gold' ? (m.includes('gold') || !m) : m.includes('silver');
        })
        .reduce((iSum, i) => iSum + (Number(i.itemTotal || i.total || i.subtotal || 0)), 0);
      return sum + metalSum;
    }
    return selectedMetal === 'Gold' ? sum + (b.totals?.grandTotal || 0) : sum;
  }, 0);
  
  const refineryPurchaseValue = filteredPurchases
    .filter((p) => {
      const m = (p.metal || 'Gold').toLowerCase();
      if (selectedMetal === 'ALL') return true;
      return m === selectedMetal.toLowerCase();
    })
    .reduce((sum, p) => {
      const pVal = Number(p.totalAmount ?? p.grandTotal ?? p.total ?? ((Number(p.amount || 0) + Number(p.gstAmount || 0)))) || 0;
      return sum + pVal;
    }, 0);

  const customerTradeInValue = filteredBills.reduce((sum, b) => {
    if (Array.isArray(b.oldGold?.items) && b.oldGold.items.length > 0) {
      const tradeSum = b.oldGold.items
        .filter((i) => {
          const m = (i.metal || i.metalType || 'Gold').toLowerCase();
          if (selectedMetal === 'ALL') return true;
          return selectedMetal === 'Gold' ? m.includes('gold') : m.includes('silver');
        })
        .reduce((iSum, i) => iSum + (Number(i.itemTotal || i.amount || 0)), 0);
      return sum + tradeSum;
    }
    const tradeVal = Number(b.totals?.exchangeDeduction || b.oldGold?.totalValue || b.oldGold?.amount || 0);
    return selectedMetal === 'Gold' || selectedMetal === 'ALL' ? sum + tradeVal : sum;
  }, 0);

  const totalPurchaseValue = refineryPurchaseValue + customerTradeInValue;
  
  const totalGstCollected = filteredBills.reduce((sum, b) => {
    const { gstAmount: billGst } = getBillTaxableAndGst(b);
    if (billGst <= 0) return sum;

    if (selectedMetal === 'ALL') {
      return sum + billGst;
    }

    if (Array.isArray(b.items) && b.items.length > 0) {
      const totalItemsVal = b.items.reduce((s, i) => s + (Number(i.itemTotal || i.total || i.subtotal || i.amount || 0)), 0);
      const metalItemsVal = b.items
        .filter((i) => {
          const m = (i.metal || i.metalType || 'Gold').toLowerCase();
          return selectedMetal === 'Gold' ? (m.includes('gold') || !m) : m.includes('silver');
        })
        .reduce((s, i) => s + (Number(i.itemTotal || i.total || i.subtotal || i.amount || 0)), 0);

      if (totalItemsVal > 0) {
        return sum + (billGst * (metalItemsVal / totalItemsVal));
      }
      if (metalItemsVal > 0) {
        return sum + billGst;
      }
      return sum;
    }

    return selectedMetal === 'Gold' ? sum + billGst : sum;
  }, 0);

  const totalTaxableSales = filteredBills.reduce((sum, b) => {
    const { taxableAmount: billTaxable } = getBillTaxableAndGst(b);
    if (billTaxable <= 0) return sum;

    if (selectedMetal === 'ALL') {
      return sum + billTaxable;
    }

    if (Array.isArray(b.items) && b.items.length > 0) {
      const totalItemsVal = b.items.reduce((s, i) => s + (Number(i.itemTotal || i.total || i.subtotal || i.amount || 0)), 0);
      const metalItemsVal = b.items
        .filter((i) => {
          const m = (i.metal || i.metalType || 'Gold').toLowerCase();
          return selectedMetal === 'Gold' ? (m.includes('gold') || !m) : m.includes('silver');
        })
        .reduce((s, i) => s + (Number(i.itemTotal || i.total || i.subtotal || i.amount || 0)), 0);

      if (totalItemsVal > 0) {
        return sum + (billTaxable * (metalItemsVal / totalItemsVal));
      }
      if (metalItemsVal > 0) {
        return sum + billTaxable;
      }
      return sum;
    }

    return selectedMetal === 'Gold' ? sum + billTaxable : sum;
  }, 0);

  const outputCgst = totalGstCollected / 2;
  const outputSgst = totalGstCollected / 2;

  const totalGstPaid = filteredPurchases
    .filter((p) => {
      const m = (p.metal || 'Gold').toLowerCase();
      if (selectedMetal === 'ALL') return true;
      return m === selectedMetal.toLowerCase();
    })
    .reduce((sum, p) => {
      const gstVal = Number(p.gstAmount ?? p.totalGst ?? (Number(p.cgst || 0) + Number(p.sgst || 0))) || 0;
      return sum + gstVal;
    }, 0);

  const netGstLiability = totalGstCollected - totalGstPaid;
  const netGrossMargin = totalSalesValue - totalPurchaseValue;

  // --- METAL INTAKE & SALES WEIGHT BIFURCATION (GOLD / SILVER / ALL) ---
  const isGold = selectedMetal === 'Gold';

  const openingMetalWeight = openingStock
    .filter((s) => {
      const m = (s.metal || 'Gold').toLowerCase();
      if (selectedMetal === 'ALL') return true;
      return m === selectedMetal.toLowerCase();
    })
    .reduce((sum, s) => sum + (Number(s.netWeight) || 0), 0);

  const purchasedMetalWeight = filteredPurchases
    .filter((p) => {
      const m = (p.metal || 'Gold').toLowerCase();
      if (selectedMetal === 'ALL') return true;
      return m === selectedMetal.toLowerCase();
    })
    .reduce((sum, p) => sum + (Number(p.netWeight) || 0), 0);

  const tradeInMetalWeight = filteredBills.reduce((sum, b) => {
    if (selectedMetal === 'ALL') {
      return sum + calculateTradeInWeightByMetal(b, 'Gold') + calculateTradeInWeightByMetal(b, 'Silver');
    }
    return sum + calculateTradeInWeightByMetal(b, selectedMetal);
  }, 0);

  const monthlyIntakeWeight = purchasedMetalWeight + tradeInMetalWeight;
  const totalMetalIntake = openingMetalWeight + monthlyIntakeWeight;

  const metalSoldWeight = filteredBills.reduce((sum, b) => {
    if (Array.isArray(b.items) && b.items.length > 0) {
      const metalItemsNet = b.items
        .filter((i) => {
          const itemMetal = (i.metal || i.metalType || 'Gold').toLowerCase();
          if (selectedMetal === 'ALL') return true;
          if (selectedMetal === 'Gold') return itemMetal.includes('gold') || !itemMetal;
          return itemMetal.includes('silver');
        })
        .reduce((iSum, i) => iSum + (Number(i.netWeight) || 0), 0);
      return sum + metalItemsNet;
    }
    return selectedMetal === 'Gold' ? (sum + (Number(b.totals?.netWeight) || 0)) : sum;
  }, 0);

  const netMetalStock = totalMetalIntake - metalSoldWeight;

  const handleExportExcel = () => {
    const headers = ['Financial Metric', 'Month', 'Selected Metal', 'Value / Weight'];
    const rows = [
      ['Total Monthly Sales (Gross)', selectedMonth, selectedMetal, totalSalesValue],
      ['Total Monthly Purchases & Intake', selectedMonth, selectedMetal, totalPurchaseValue],
      ['Refinery Vendor Purchases', selectedMonth, selectedMetal, refineryPurchaseValue],
      ['Customer Trade-In Intake Value', selectedMonth, selectedMetal, customerTradeInValue],
      ['Net Impact', selectedMonth, selectedMetal, netGrossMargin],
      ['Output GST Collected', selectedMonth, selectedMetal, totalGstCollected],
      ['Input Tax Credit (GST Paid)', selectedMonth, selectedMetal, totalGstPaid],
      ['Net GST Liability', selectedMonth, selectedMetal, netGstLiability],
      ['Purchased Metal Intake Weight (g)', selectedMonth, selectedMetal, totalMetalIntake],
      ['Metal Sales Outflow Weight (g)', selectedMonth, selectedMetal, metalSoldWeight],
      ['Net Metal Stock Balance (g)', selectedMonth, selectedMetal, netMetalStock]
    ];
    exportToExcel(`Executive_Monthly_Report_${selectedMonth.replace(/\s+/g, '_')}.csv`, headers, rows);
  };

  return (
    <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 max-w-full xl:max-w-7xl mx-auto space-y-5 pb-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-5 rounded-2xl shadow-md border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-6 h-6 text-amber-400" />
            <h1 className="text-xl font-bold tracking-wide">Monthly Sales & Purchase Executive Report</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">Consolidated monthly turnover, net impact, metal weight intake bifurcation & GST summary</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {/* Metal Selector Switch */}
          <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
            <button
              type="button"
              onClick={() => setSelectedMetal('Gold')}
              className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                selectedMetal === 'Gold' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              Gold
            </button>
            <button
              type="button"
              onClick={() => setSelectedMetal('Silver')}
              className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                selectedMetal === 'Silver' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              Silver
            </button>
            <button
              type="button"
              onClick={() => setSelectedMetal('ALL')}
              className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                selectedMetal === 'ALL' ? 'bg-slate-950 text-amber-400 border border-slate-700 shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              All Metals
            </button>
          </div>

          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-2 rounded-xl border border-emerald-500 transition-all cursor-pointer shadow-sm"
          >
            <Download className="w-4 h-4 text-emerald-100" />
            <span>Excel Export</span>
          </button>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-slate-800 text-amber-400 font-bold text-sm border border-slate-700 rounded-xl px-3 py-2 outline-none cursor-pointer"
          >
            {availableMonths.map((m) => (
              <option key={m.key} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Monthly Sales</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">₹{totalSalesValue.toLocaleString('en-IN')}</p>
          <p className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> {filteredBills.length} Customer Invoices
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Monthly Purchases</span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
              <ArrowDownRight className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">₹{totalPurchaseValue.toLocaleString('en-IN')}</p>
          <p className="text-xs text-slate-500 font-semibold mt-1">{filteredPurchases.length} Refinery Invoices</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Net Impact</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-600 mt-2">₹{netGrossMargin.toLocaleString('en-IN')}</p>
          <p className="text-xs text-amber-700 font-semibold mt-1">Sales vs Acquisition Difference</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Net GST Liability</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">₹{netGstLiability.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          <p className="text-xs text-blue-600 font-semibold mt-1">Output GST - Input Tax Credit</p>
        </div>
      </div>

      {/* --- METAL INTAKE & SALES WEIGHT BIFURCATION SECTION --- */}
      <div className="bg-white rounded-2xl border border-amber-300 shadow-md p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
              <Scale className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-extrabold text-slate-900 text-base">{selectedMetal === 'ALL' ? 'All Metals' : selectedMetal} Intake & Sales Weight Bifurcation</h2>
              <p className="text-xs text-slate-500">Monthly breakdown of {selectedMetal.toLowerCase()} acquired via purchases/trade-ins vs metal sold with net stock balance</p>
            </div>
          </div>

          {/* Metal Selector Switch */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSelectedMetal('Gold')}
              className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                selectedMetal === 'Gold' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Gold
            </button>
            <button
              type="button"
              onClick={() => setSelectedMetal('Silver')}
              className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                selectedMetal === 'Silver' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Silver
            </button>
            <button
              type="button"
              onClick={() => setSelectedMetal('ALL')}
              className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                selectedMetal === 'ALL' ? 'bg-slate-900 text-amber-400 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Metals
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl">
            <div className="flex items-center justify-between text-xs font-extrabold text-emerald-800 uppercase">
              <span className="flex items-center gap-1">
                <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                Purchased {selectedMetal} Intake
              </span>
              <span className="bg-emerald-200 text-emerald-950 px-2 py-0.5 rounded text-[11px]">Inflow</span>
            </div>
            <p className="text-2xl font-black text-emerald-950 mt-2">{monthlyIntakeWeight.toFixed(2)} g</p>
            <p className="text-xs text-emerald-800 mt-1">Refinery ({purchasedMetalWeight.toFixed(2)}g) + Trade-Ins ({tradeInMetalWeight.toFixed(2)}g)</p>
          </div>

          <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl">
            <div className="flex items-center justify-between text-xs font-extrabold text-rose-800 uppercase">
              <span className="flex items-center gap-1">
                <ArrowUpRight className="w-4 h-4 text-rose-600" />
                Sales {selectedMetal} Outflow
              </span>
              <span className="bg-rose-200 text-rose-950 px-2 py-0.5 rounded text-[11px]">Outflow</span>
            </div>
            <p className="text-2xl font-black text-rose-950 mt-2">{metalSoldWeight.toFixed(2)} g</p>
            <p className="text-xs text-rose-800 mt-1">Net {selectedMetal.toLowerCase()} weight delivered to customers across {filteredBills.length} sales invoices</p>
          </div>

          <div className="bg-amber-50 border border-amber-300 p-4 rounded-xl">
            <div className="flex items-center justify-between text-xs font-extrabold text-amber-900 uppercase">
              <span className="flex items-center gap-1">
                <PackageCheck className="w-4 h-4 text-amber-600" />
                Net {selectedMetal} Stock Balance
              </span>
              <span className="bg-amber-200 text-amber-950 px-2 py-0.5 rounded text-[11px]">Net Stock</span>
            </div>
            <p className="text-2xl font-black text-amber-700 mt-2">{netMetalStock.toFixed(2)} g</p>
            <p className="text-xs text-amber-900 mt-1">Current available live {selectedMetal.toLowerCase()} stock balance in showroom inventory</p>
          </div>
        </div>
      </div>

      {/* Monthly Financial Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Summary Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 text-lg flex items-center justify-between">
            <span>Sales Revenue Breakdown</span>
            <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">Active Month</span>
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm py-2 border-b border-slate-100">
              <span className="text-slate-600 font-medium">Gross Taxable Sales</span>
              <span className="font-bold text-slate-900">
                ₹{totalTaxableSales.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-slate-100">
              <span className="text-slate-600 font-medium">Output CGST (1.5%)</span>
              <span className="font-bold text-slate-900">
                ₹{outputCgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b border-slate-100">
              <span className="text-slate-600 font-medium">Output SGST (1.5%)</span>
              <span className="font-bold text-slate-900">
                ₹{outputSgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 bg-emerald-50/60 px-3 rounded-lg border border-emerald-200">
              <span className="text-emerald-950 font-bold">Total Sales (Incl. Tax)</span>
              <span className="font-black text-emerald-700 text-base">₹{totalSalesValue.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Purchase Summary Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 text-lg flex items-center justify-between">
            <span>Purchase & Intake Breakdown</span>
            <span className="text-xs bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded">Refinery & Trade-In</span>
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm py-2 border-b border-slate-100">
              <span className="text-slate-600 font-medium">Refinery Purchases (Vendor)</span>
              <span className="font-bold text-slate-900">
                ₹{refineryPurchaseValue.toLocaleString('en-IN')}
              </span>
            </div>
            {customerTradeInValue > 0 && (
              <div className="flex justify-between items-center text-sm py-2 border-b border-slate-100">
                <span className="text-slate-600 font-medium">Customer Trade-In Intake</span>
                <span className="font-bold text-amber-800">
                  ₹{customerTradeInValue.toLocaleString('en-IN')}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center text-sm py-2 border-b border-slate-100">
              <span className="text-slate-600 font-medium">Input GST (3%) Paid</span>
              <span className="font-bold text-slate-900">
                ₹{totalGstPaid.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 bg-amber-50/60 px-3 rounded-lg border border-amber-200">
              <span className="text-amber-950 font-bold">Total Purchases & Intake Value</span>
              <span className="font-black text-amber-700 text-base">₹{totalPurchaseValue.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
