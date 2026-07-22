import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  BookOpen, 
  Search, 
  Calendar, 
  Receipt, 
  Printer, 
  Share2, 
  ChevronRight,
  Wallet,
  QrCode,
  AlertCircle,
  Filter
} from 'lucide-react';

export default function Daybook() {
  const { bills, setPrintedInvoice } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL' | 'PAID' | 'PARTIAL' | 'CREDIT'

  const filteredBills = bills.filter((b) => {
    const matchesSearch = 
      b.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.customer?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.customer?.phone?.includes(searchQuery);

    const matchesStatus = filterStatus === 'ALL' || b.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const totalSales = bills.reduce((sum, b) => sum + (b.totals?.grandTotal || 0), 0);
  const totalCash = bills.reduce((sum, b) => sum + (b.payments?.cash || 0), 0);
  const totalUpi = bills.reduce((sum, b) => sum + (b.payments?.upi || 0), 0);
  const totalCredit = bills.reduce((sum, b) => sum + (b.payments?.credit || 0), 0);

  return (
    <div className="p-3 sm:p-4 space-y-4 pb-28 max-w-md md:max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl border border-amber-500/30 shadow-lg flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-amber-400 font-bold mb-0.5">
            <BookOpen className="w-4 h-4" />
            Digital Daybook Ledger
          </div>
          <h2 className="text-lg font-bold">Daily Transaction History</h2>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-slate-400">Today's Ledger</p>
          <span className="font-extrabold text-amber-400 text-sm">{bills.length} Bills</span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-slate-400 font-semibold text-[10px]">Total Revenue</p>
          <p className="font-extrabold text-slate-900 text-base">₹{totalSales.toLocaleString('en-IN')}</p>
        </div>

        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-slate-400 font-semibold text-[10px]">Cash Drawer</p>
          <p className="font-extrabold text-emerald-600 text-base">₹{totalCash.toLocaleString('en-IN')}</p>
        </div>

        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-slate-400 font-semibold text-[10px]">UPI Direct</p>
          <p className="font-extrabold text-blue-600 text-base">₹{totalUpi.toLocaleString('en-IN')}</p>
        </div>

        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-slate-400 font-semibold text-[10px]">Credit Outstanding</p>
          <p className="font-extrabold text-rose-600 text-base">₹{totalCredit.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by Bill #, Customer Name, or Phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 font-semibold text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 text-xs">
          {['ALL', 'PAID', 'PARTIAL', 'CREDIT'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1 rounded-lg font-bold border transition-colors ${
                filterStatus === st
                  ? 'bg-slate-900 text-amber-400 border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Daybook Bills List */}
      <div className="space-y-3">
        {filteredBills.length === 0 ? (
          <div className="py-12 text-center bg-white rounded-2xl border border-slate-200">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-600">No invoice records found</p>
          </div>
        ) : (
          filteredBills.map((bill) => (
            <div
              key={bill.id}
              className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2 hover:border-amber-300 transition-colors"
            >
              <div className="flex items-start justify-between border-b border-slate-100 pb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-slate-900">{bill.invoiceNo}</span>
                    <span className="text-[10px] text-slate-400 font-medium">{bill.time}</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">{bill.customer?.name || 'Walk-in Customer'}</p>
                  <p className="text-[10px] text-slate-400">{bill.customer?.phone} • {bill.customer?.address}</p>
                </div>

                <div className="text-right">
                  <span className="text-base font-extrabold text-slate-900 block">
                    ₹{bill.totals?.grandTotal?.toLocaleString('en-IN')}
                  </span>
                  <span className={`inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                    bill.status === 'PAID'
                      ? 'bg-emerald-100 text-emerald-800'
                      : bill.status === 'PARTIAL'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {bill.status}
                  </span>
                </div>
              </div>

              {/* Items Summary & Payment Badges */}
              <div className="flex items-center justify-between text-[11px] pt-1">
                <div className="text-slate-600 font-medium">
                  {bill.items?.length || 0} item(s) • Net Wt: {bill.totals?.netWeight}g
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPrintedInvoice(bill)}
                    className="bg-slate-900 text-amber-400 hover:bg-slate-800 px-3 py-1 rounded-lg font-extrabold text-[11px] flex items-center gap-1 shadow-sm"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Reprint Bill
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
