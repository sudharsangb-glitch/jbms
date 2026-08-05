import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { PieChart, Search, Filter, Printer, CreditCard, Banknote, Smartphone, RefreshCw, Edit3, Download, AlertCircle } from 'lucide-react';
import { exportToExcel } from '../utils/exportUtils';
import { isEstimateDoc, getBillTaxableAndGst } from '../utils/jewelleryMath';

export default function SalesReport() {
  const { bills, loadInvoiceForEditing } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [docFilter, setDocFilter] = useState('ALL'); // 'ALL' | 'invoice' | 'estimate'

  // Deduplicate raw bills array by invoiceNo / id to sanitize data
  const uniqueBillsMap = new Map();
  (bills || []).forEach((b) => {
    const key = b.id || b.invoiceNo;
    if (key && !uniqueBillsMap.has(key)) {
      uniqueBillsMap.set(key, b);
    }
  });
  const sanitizedBills = Array.from(uniqueBillsMap.values());

  const filteredBills = sanitizedBills.filter((b) => {
    const isEst = isEstimateDoc(b);
    if (docFilter === 'invoice' && isEst) return false;
    if (docFilter === 'estimate' && !isEst) return false;

    const matchesStatus = statusFilter === 'ALL' || b.status === statusFilter;
    const matchesSearch =
      b.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.invoiceNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.customer?.phone?.includes(searchTerm);
    return matchesStatus && matchesSearch;
  });

  const totalSalesValue = filteredBills.reduce((sum, b) => sum + getBillTaxableAndGst(b).grandTotal, 0);
  const totalTaxable = filteredBills.reduce((sum, b) => sum + getBillTaxableAndGst(b).taxableAmount, 0);
  const totalGst = filteredBills.reduce((sum, b) => sum + getBillTaxableAndGst(b).gstAmount, 0);

  const totalCash = filteredBills.reduce((sum, b) => sum + (b.payments?.cash || 0), 0);
  const totalUpi = filteredBills.reduce((sum, b) => sum + (b.payments?.upi || 0), 0);
  const totalCard = filteredBills.reduce((sum, b) => sum + (b.payments?.card || 0), 0);
  const totalExchange = filteredBills.reduce((sum, b) => sum + (b.payments?.exchange || 0), 0);
  const totalCredit = filteredBills.reduce((sum, b) => sum + (Number(b.payments?.credit) || 0), 0);

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = () => {
    const headers = ['Date', 'Time', 'Document Type', 'Invoice / Est No', 'Customer Name', 'Phone', 'Taxable Amount', 'GST Amount', 'Grand Total', 'Credit Due', 'Payment Status', 'Cash Paid', 'UPI Paid', 'Card Paid'];
    const rows = filteredBills.map((b) => {
      const { taxableAmount, gstAmount, grandTotal } = getBillTaxableAndGst(b);
      return [
        b.date || '',
        b.time || '',
        isEstimateDoc(b) ? 'Estimate' : 'Tax Invoice',
        b.invoiceNo || '',
        b.customer?.name || 'Walk-in',
        b.customer?.phone || '',
        taxableAmount,
        gstAmount,
        grandTotal,
        b.payments?.credit || 0,
        b.status || 'PAID',
        b.payments?.cash || 0,
        b.payments?.upi || 0,
        b.payments?.card || 0
      ];
    });
    exportToExcel(`Sales_Register_Report_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
  };

  return (
    <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 max-w-full xl:max-w-7xl mx-auto space-y-5 pb-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-5 rounded-2xl shadow-md border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <PieChart className="w-6 h-6 text-amber-400" />
            <h1 className="text-xl font-bold tracking-wide">Sales & Revenue Report</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">Detailed customer sales billing analytics, payment modes & Output GST breakdown</p>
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
            <span>Print Sales Report</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Gross Taxable Revenue</p>
          <p className="text-xl font-black text-slate-900 mt-1">₹{totalTaxable.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Output GST Collected (3%)</p>
          <p className="text-xl font-black text-emerald-600 mt-1">₹{totalGst.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Sales (Incl. GST)</p>
          <p className="text-xl font-black text-amber-600 mt-1">₹{totalSalesValue.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Payment Modes & Credit Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
          <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-bold">
            <Banknote className="w-4 h-4 text-emerald-600" /> Cash Collected
          </div>
          <p className="text-lg font-black text-emerald-950 mt-1">₹{totalCash.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
          <div className="flex items-center gap-1.5 text-blue-800 text-xs font-bold">
            <Smartphone className="w-4 h-4 text-blue-600" /> UPI Payments
          </div>
          <p className="text-lg font-black text-blue-950 mt-1">₹{totalUpi.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-purple-50 p-4 rounded-xl border border-purple-200">
          <div className="flex items-center gap-1.5 text-purple-800 text-xs font-bold">
            <CreditCard className="w-4 h-4 text-purple-600" /> Card / POS
          </div>
          <p className="text-lg font-black text-purple-950 mt-1">₹{totalCard.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
          <div className="flex items-center gap-1.5 text-amber-800 text-xs font-bold">
            <RefreshCw className="w-4 h-4 text-amber-600" /> Old Gold Trade-In
          </div>
          <p className="text-lg font-black text-amber-950 mt-1">₹{totalExchange.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-rose-50 p-4 rounded-xl border border-rose-200 col-span-2 sm:col-span-1">
          <div className="flex items-center gap-1.5 text-rose-800 text-xs font-bold">
            <AlertCircle className="w-4 h-4 text-rose-600" /> Credit Due
          </div>
          <p className="text-lg font-black text-rose-950 mt-1">₹{totalCredit.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by customer name, phone, or invoice..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-sm bg-transparent outline-none text-slate-800 placeholder-slate-400"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={docFilter}
            onChange={(e) => setDocFilter(e.target.value)}
            className="bg-amber-50 border border-amber-300 rounded-lg text-xs font-black px-3 py-2 text-slate-900 outline-none cursor-pointer"
          >
            <option value="ALL">All Documents (Invoices & Estimates)</option>
            <option value="invoice">Tax Invoices Only</option>
            <option value="estimate">Estimates / Quotations Only</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold px-3 py-2 text-slate-700 outline-none cursor-pointer"
          >
            <option value="ALL">All Payment Status</option>
            <option value="PAID">PAID Only</option>
            <option value="PARTIAL">PARTIAL Only</option>
            <option value="CREDIT">CREDIT Only</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[650px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Invoice No</th>
                <th className="px-4 py-3">Customer Name</th>
                <th className="px-4 py-3 text-right">Taxable Amt</th>
                <th className="px-4 py-3 text-right">GST (3%)</th>
                <th className="px-4 py-3 text-right">Grand Total (₹)</th>
                <th className="px-4 py-3 text-right">Credit Due (₹)</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBills.map((b) => {
                const { taxableAmount, gstAmount, grandTotal } = getBillTaxableAndGst(b);
                const creditDue = Number(b.payments?.credit) || 0;
                return (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-600 font-medium">{b.date} {b.time}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{b.invoiceNo}</td>
                    <td className="px-4 py-3 font-bold text-amber-800">{b.customer?.name || 'Walk-in Customer'}</td>
                    <td className="px-4 py-3 text-right text-slate-600">₹{taxableAmount.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right text-slate-600">₹{gstAmount.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right font-black text-slate-900">₹{grandTotal.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right font-extrabold">
                      {creditDue > 0 ? (
                        <span className="text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 text-xs">
                          ₹{creditDue.toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-normal text-xs">₹0</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        b.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => loadInvoiceForEditing(b)}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-2.5 py-1 rounded-lg font-extrabold text-xs flex items-center justify-center gap-1 shadow-sm mx-auto cursor-pointer"
                        title="Edit Invoice / Estimate"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
