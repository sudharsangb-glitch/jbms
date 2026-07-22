import React from 'react';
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
  Sparkles
} from 'lucide-react';

export default function Dashboard() {
  const { bills, setActiveTab, setPrintedInvoice, rates } = useApp();

  // Compute daily stats
  const totalSales = bills.reduce((sum, b) => sum + (b.totals?.grandTotal || 0), 0);
  const goldSoldGrams = bills.reduce((sum, b) => sum + (b.totals?.netWeight || 0), 0);
  const cashCollected = bills.reduce((sum, b) => sum + (b.payments?.cash || 0), 0);
  const upiCollected = bills.reduce((sum, b) => sum + (b.payments?.upi || 0), 0);
  const creditOutstanding = bills.reduce((sum, b) => sum + (b.payments?.credit || 0), 0);

  return (
    <div className="p-4 space-y-5 pb-24 max-w-md md:max-w-4xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-amber-950 to-slate-900 rounded-2xl p-4 text-white shadow-xl border border-amber-500/20 relative overflow-hidden">
        <div className="absolute right-[-20px] top-[-20px] w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-amber-400 font-semibold mb-1">
              <Sparkles className="w-4 h-4" />
              Showroom Sales Dashboard
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">Daily Performance Summary</h2>
            <p className="text-xs text-slate-400 mt-0.5">Live store counters for {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
          </div>

          <button
            onClick={() => setActiveTab('new_invoice')}
            className="bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-400/20 active:scale-95 transition-transform shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            New Bill
          </button>
        </div>
      </div>

      {/* Primary Statistics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {/* Total Sales Card */}
        <div className="col-span-2 md:col-span-1 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center space-x-3">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <IndianRupee className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Today's Sales</p>
            <p className="text-xl font-extrabold text-slate-900">₹{totalSales.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-emerald-600 font-medium">{bills.length} bills generated</p>
          </div>
        </div>

        {/* Gold Sold Card */}
        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-700 flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Gold Sold</p>
            <p className="text-base font-extrabold text-slate-900">{goldSoldGrams.toFixed(2)} g</p>
            <p className="text-[10px] text-slate-400">Net Jewellery Weight</p>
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
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs text-slate-900">{bill.invoiceNo}</span>
                  <span className="text-[10px] text-slate-400">{bill.time}</span>
                </div>
                <p className="text-xs text-slate-600 font-medium">{bill.customer?.name || 'Walk-in Customer'}</p>
                <p className="text-[10px] text-slate-400">{bill.items?.length || 0} item(s) • {bill.customer?.phone}</p>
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
