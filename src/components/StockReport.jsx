import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Box, Search, Filter, Printer, Scale, ArrowDownLeft, ArrowUpRight, PackageCheck, Download } from 'lucide-react';
import { exportToExcel } from '../utils/exportUtils';
import { calculateTradeInWeightByMetal } from '../utils/jewelleryMath';

export default function StockReport() {
  const { openingStock, purchases, bills } = useApp();
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMetal, setSelectedMetal] = useState('Gold');

  // --- METAL INTAKE & NET STOCK BIFURCATION MATH (GOLD / SILVER) ---
  const isGold = selectedMetal === 'Gold';

  const openingMetalWeight = openingStock
    .filter((s) => (s.metal || 'Gold').toLowerCase() === selectedMetal.toLowerCase())
    .reduce((sum, s) => sum + (Number(s.netWeight) || 0), 0);

  const purchasedMetalWeight = purchases
    .filter((p) => (p.metal || 'Gold').toLowerCase() === selectedMetal.toLowerCase())
    .reduce((sum, p) => sum + (Number(p.netWeight) || 0), 0);

  const tradeInMetalWeight = bills.reduce(
    (sum, b) => sum + calculateTradeInWeightByMetal(b, selectedMetal),
    0
  );

  const totalMetalIntake = openingMetalWeight + purchasedMetalWeight + tradeInMetalWeight;

  const metalSoldWeight = bills.reduce((sum, b) => {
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

  // Table filtering & sorting by numeric item code sequence descending (new higher numbers on top)
  const filteredStock = openingStock.filter((s) => {
    const matchesCategory = categoryFilter === 'ALL' || s.category === categoryFilter;
    const matchesSearch =
      s.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.code.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getItemCodeSeq = (item) => {
    const codeStr = String(item.code || item.id || '').trim();
    const match = codeStr.match(/(\d+)$/);
    return match ? parseInt(match[1], 10) : 0;
  };

  const sortedStock = [...filteredStock].sort((a, b) => {
    const seqA = getItemCodeSeq(a);
    const seqB = getItemCodeSeq(b);
    if (seqA !== seqB) {
      return seqB - seqA;
    }
    return String(b.code || '').localeCompare(String(a.code || ''), undefined, { numeric: true, sensitivity: 'base' });
  });

  const totalStockValuation = filteredStock.reduce((sum, s) => sum + (s.valuation || 0), 0);
  const totalPieces = filteredStock.reduce((sum, s) => sum + (s.pieces || 0), 0);
  const totalGrossWeight = filteredStock.reduce((sum, s) => sum + (s.grossWeight || 0), 0);
  const totalNetWeight = filteredStock.reduce((sum, s) => sum + (s.netWeight || 0), 0);

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = () => {
    const headers = ['Tag / Code', 'Item Name', 'Category', 'Metal', 'Purity', 'Pieces', 'Gross Wt (g)', 'Wastage (g)', 'Net Wt (g)', 'Stone Wt (g)', 'Rate/g', 'Valuation (₹)'];
    const rows = filteredStock.map((s) => [
      s.code || '',
      s.itemName || '',
      s.category || '',
      s.metal || 'Gold',
      s.purity || '',
      s.pieces || 1,
      s.grossWeight || 0,
      s.wastageWeight || 0,
      s.netWeight || 0,
      s.stoneWeight || 0,
      s.ratePerGram || 0,
      s.valuation || 0
    ]);
    exportToExcel(`Stock_Inventory_Report_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
  };

  return (
    <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 max-w-full xl:max-w-7xl mx-auto space-y-5 pb-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-5 rounded-2xl shadow-md border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Box className="w-6 h-6 text-amber-400" />
            <h1 className="text-xl font-bold tracking-wide">Stock Inventory & Metal Accounting</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">Live store inventory levels, metal intake bifurcation & market valuation</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-2 rounded-xl border border-emerald-500 transition-all cursor-pointer shadow-sm"
          >
            <Download className="w-4 h-4 text-emerald-100" />
            <span>Excel Export</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-3 py-2 rounded-xl border border-slate-700 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Print Stock Summary</span>
          </button>
        </div>
      </div>

      {/* --- METAL INTAKE, SALES & NET STOCK BIFURCATION CARD --- */}
      <div className="bg-white rounded-2xl border border-amber-300 shadow-md p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
              <Scale className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-extrabold text-slate-900 text-base">{selectedMetal} Metal Accounting & Stock Bifurcation</h2>
              <p className="text-xs text-slate-500">Breakdown of {selectedMetal} Intake (Purchases & Trade-Ins) vs Sales Outflow and Net Live Stock</p>
            </div>
          </div>

          {/* Metal Selector Switch */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Purchase Intake */}
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-emerald-800 flex items-center gap-1.5 uppercase tracking-wider">
                <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                1. Total {selectedMetal} Intake
              </span>
              <span className="text-xs bg-emerald-200 text-emerald-950 font-bold px-2 py-0.5 rounded">Inflow</span>
            </div>
            <p className="text-2xl font-black text-emerald-950">{totalMetalIntake.toFixed(2)} g</p>
            <div className="text-xs text-emerald-800 space-y-1 pt-1 border-t border-emerald-200/60 font-medium">
              <div className="flex justify-between"><span>Refinery Purchases:</span> <span className="font-bold">{purchasedMetalWeight.toFixed(2)} g</span></div>
              <div className="flex justify-between"><span>Opening Stock:</span> <span className="font-bold">{openingMetalWeight.toFixed(2)} g</span></div>
              {tradeInMetalWeight > 0 && <div className="flex justify-between"><span>Old {selectedMetal} Trade-Ins:</span> <span className="font-bold">{tradeInMetalWeight.toFixed(2)} g</span></div>}
            </div>
          </div>

          {/* Sales Outflow */}
          <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-rose-800 flex items-center gap-1.5 uppercase tracking-wider">
                <ArrowUpRight className="w-4 h-4 text-rose-600" />
                2. Total Sales Outflow
              </span>
              <span className="text-xs bg-rose-200 text-rose-950 font-bold px-2 py-0.5 rounded">Outflow</span>
            </div>
            <p className="text-2xl font-black text-rose-950">{metalSoldWeight.toFixed(2)} g</p>
            <div className="text-xs text-rose-800 space-y-1 pt-1 border-t border-rose-200/60 font-medium">
              <div className="flex justify-between"><span>Customer Sales (Billed):</span> <span className="font-bold">{metalSoldWeight.toFixed(2)} g</span></div>
              <div className="flex justify-between"><span>Total Invoices Billed:</span> <span className="font-bold">{bills.length} Bills</span></div>
            </div>
          </div>

          {/* Net Live Stock */}
          <div className="bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-300 p-4 rounded-xl space-y-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5 uppercase tracking-wider">
                <PackageCheck className="w-4 h-4 text-amber-600" />
                3. Net Available Stock
              </span>
              <span className="text-xs bg-amber-200 text-amber-950 font-black px-2 py-0.5 rounded">Net Stock</span>
            </div>
            <p className={`text-2xl font-black ${netMetalStock < 0 ? 'text-rose-600' : 'text-amber-700'}`}>{netMetalStock.toFixed(2)} g</p>
            <div className="text-xs text-amber-900 space-y-1 pt-1 border-t border-amber-200 font-medium">
              <div className="flex justify-between"><span>Formula:</span> <span className="font-bold">Intake - Sales</span></div>
              <div className="flex justify-between"><span>Stock Status:</span> <span className="font-extrabold text-emerald-700">{netMetalStock >= 0 ? 'Healthy' : 'Deficit'}</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Stock Pieces</p>
          <p className="text-xl font-black text-slate-900 mt-1">{totalPieces} Pcs</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Gross Weight</p>
          <p className="text-xl font-black text-slate-900 mt-1">{totalGrossWeight.toFixed(2)} g</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Net Metal Weight</p>
          <p className="text-xl font-black text-amber-600 mt-1">{totalNetWeight.toFixed(2)} g</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Inventory Valuation</p>
          <p className="text-xl font-black text-slate-900 mt-1">₹{totalStockValuation.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search stock by item name or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-sm bg-transparent outline-none text-slate-800 placeholder-slate-400"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold px-3 py-2 text-slate-700 outline-none"
          >
            <option value="ALL">All Categories</option>
            <option value="Ornaments">Ornaments</option>
            <option value="Bullion">Bullion</option>
            <option value="Coins">Coins</option>
            <option value="Silverware">Silverware</option>
          </select>
        </div>
      </div>

      {/* Stock Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[650px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Item Description</th>
                <th className="px-4 py-3">Metal / Purity</th>
                <th className="px-4 py-3 text-center">Pcs</th>
                <th className="px-4 py-3 text-right">Gross Wt</th>
                <th className="px-4 py-3 text-right">Net Wt</th>
                <th className="px-4 py-3 text-right">Unit Rate (₹)</th>
                <th className="px-4 py-3 text-right">Valuation (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedStock.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-slate-600">{s.code}</td>
                  <td className="px-4 py-3 font-semibold text-slate-700">{s.category}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{s.itemName}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-xs">
                      {s.metal} {s.purity}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-slate-800">{s.pieces}</td>
                  <td className="px-4 py-3 text-right font-medium text-slate-700">{s.grossWeight} g</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{s.netWeight} g</td>
                  <td className="px-4 py-3 text-right text-slate-600">₹{s.unitRate}</td>
                  <td className="px-4 py-3 text-right font-black text-slate-900">₹{s.valuation?.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
