import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { FileCheck, Search, Filter, Download, Printer, Edit3 } from 'lucide-react';
import { exportToExcel } from '../utils/exportUtils';

export default function PurchaseReport() {
  const { purchases, setActiveTab } = useApp();
  const [metalFilter, setMetalFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredPurchases = purchases.filter((p) => {
    const matchesMetal = metalFilter === 'ALL' || p.metal === metalFilter;
    const matchesSearch =
      (p.supplier || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.invoiceNo || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesMetal && matchesSearch;
  });

  const totalAmount = filteredPurchases.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
  const totalTaxable = filteredPurchases.reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalGst = filteredPurchases.reduce((sum, p) => sum + (p.gstAmount || 0), 0);
  const totalWeight = filteredPurchases.reduce((sum, p) => sum + (p.netWeight || 0), 0);

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = () => {
    const headers = ['Date', 'Invoice No', 'Supplier', 'GSTIN', 'Metal', 'Purity', 'Gross Weight (g)', 'Net Weight (g)', 'Taxable Amount', 'GST Amount', 'Total Amount', 'Status'];
    const rows = filteredPurchases.map((p) => [
      p.date || '',
      p.invoiceNo || '',
      p.supplier || '',
      p.gstin || '',
      p.metal || 'Gold',
      p.purity || '',
      p.grossWeight || 0,
      p.netWeight || 0,
      p.amount || 0,
      p.gstAmount || 0,
      p.totalAmount || 0,
      p.paymentStatus || 'PAID'
    ]);
    exportToExcel(`Purchase_Report_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
  };

  return (
    <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 max-w-full xl:max-w-7xl mx-auto space-y-5 pb-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-5 rounded-2xl shadow-md border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <FileCheck className="w-6 h-6 text-amber-400" />
            <h1 className="text-xl font-bold tracking-wide">Purchase Report</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">Detailed vendor purchase ledger, metal weight acquisitions & Input GST</p>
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
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Filtered Invoices</p>
          <p className="text-xl font-black text-slate-900 mt-1">{filteredPurchases.length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Net Weight</p>
          <p className="text-xl font-black text-amber-600 mt-1">{totalWeight.toFixed(2)} g</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Input GST (3%)</p>
          <p className="text-xl font-black text-slate-900 mt-1">₹{totalGst.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Purchase Value</p>
          <p className="text-xl font-black text-slate-900 mt-1">₹{totalAmount.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by supplier or invoice..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-sm bg-transparent outline-none text-slate-800 placeholder-slate-400"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={metalFilter}
            onChange={(e) => setMetalFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold px-3 py-2 text-slate-700 outline-none"
          >
            <option value="ALL">All Metals</option>
            <option value="Gold">Gold Only</option>
            <option value="Silver">Silver Only</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[600px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Invoice No</th>
                <th className="px-4 py-3">Supplier Name</th>
                <th className="px-4 py-3">Metal / Karat</th>
                <th className="px-4 py-3 text-right">Net Wt (g)</th>
                <th className="px-4 py-3 text-right">Taxable Amt</th>
                <th className="px-4 py-3 text-right">Input GST</th>
                <th className="px-4 py-3 text-right">Total Amt (₹)</th>
                <th className="px-4 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPurchases.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-slate-600 font-medium">{p.date}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{p.invoiceNo}</td>
                  <td className="px-4 py-3 font-bold text-amber-800">{p.supplier}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-xs">
                      {p.metal} {p.purity}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{p.netWeight} g</td>
                  <td className="px-4 py-3 text-right text-slate-600">₹{p.amount?.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-right text-slate-600">₹{p.gstAmount?.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-right font-black text-slate-900">₹{p.totalAmount?.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => setActiveTab('purchase')}
                      className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer border border-amber-300 shadow-xs"
                      title="Edit in Purchase Register"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-amber-800" />
                      <span>Edit</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
