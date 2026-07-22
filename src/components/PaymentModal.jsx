import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { calculateInvoiceTotals } from '../utils/jewelleryMath';
import { X, Check, Wallet, QrCode, CreditCard, AlertCircle, Sparkles } from 'lucide-react';

export default function PaymentModal({ isOpen, onClose }) {
  const { activeInvoice, saveInvoice } = useApp();

  const totals = calculateInvoiceTotals(
    activeInvoice.items,
    activeInvoice.oldGold,
    activeInvoice.invoiceOverrides
  );

  const grandTotal = totals.grandTotal;
  const exchangeVal = Number(activeInvoice.oldGold?.exchangeValue) || 0;

  const [payments, setPayments] = useState({
    cash: activeInvoice.payments?.cash || '',
    upi: activeInvoice.payments?.upi || '',
    card: activeInvoice.payments?.card || '',
    credit: ''
  });

  const [showUpiQr, setShowUpiQr] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPayments({
        cash: activeInvoice.payments?.cash || '',
        upi: activeInvoice.payments?.upi || '',
        card: activeInvoice.payments?.card || '',
        credit: ''
      });
      setShowUpiQr(false);
    }
  }, [isOpen, activeInvoice.payments]);

  const cashNum = Number(payments.cash) || 0;
  const upiNum = Number(payments.upi) || 0;
  const cardNum = Number(payments.card) || 0;

  const totalCollected = cashNum + upiNum + cardNum + exchangeVal;
  const remainingDue = Math.max(0, grandTotal - totalCollected);

  // Auto-fill full balance into a payment mode
  const autoFillMode = (mode) => {
    const currentOthers = totalCollected - (Number(payments[mode]) || 0);
    const fillAmount = Math.max(0, grandTotal - currentOthers);
    setPayments((prev) => ({
      ...prev,
      [mode]: fillAmount
    }));
  };

  const handleCompleteBill = () => {
    saveInvoice(payments);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-200 animate-in slide-in-from-bottom duration-200">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-amber-500/30">
          <div>
            <h3 className="font-bold text-base text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              Collect Payment & Split Modes
            </h3>
            <p className="text-xs text-slate-400">Complete transaction billing</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-4 overflow-y-auto">
          {/* Bill Summary Banner */}
          <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">Grand Total Amount</p>
              <p className="text-2xl font-extrabold text-amber-400">₹{grandTotal.toLocaleString('en-IN')}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-400">Remaining Balance</p>
              <p className={`text-base font-extrabold ${remainingDue === 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                ₹{remainingDue.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {/* Payment Modes Inputs */}
          <div className="space-y-3">
            {/* Cash Input */}
            <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-2xl border border-slate-200">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-xs text-slate-800 block">Cash Payment</span>
                  <button type="button" onClick={() => autoFillMode('cash')} className="text-[10px] text-amber-700 font-bold hover:underline">
                    Auto-Fill Full
                  </button>
                </div>
              </div>
              <input
                type="number"
                placeholder="₹ 0"
                value={payments.cash}
                onChange={(e) => setPayments({ ...payments, cash: e.target.value })}
                className="w-32 px-3 py-1.5 rounded-xl border border-slate-300 font-extrabold text-sm text-right bg-white"
              />
            </div>

            {/* UPI Payment */}
            <div className="space-y-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-slate-800 block">UPI Instant QR</span>
                    <button type="button" onClick={() => autoFillMode('upi')} className="text-[10px] text-amber-700 font-bold hover:underline">
                      Auto-Fill Full
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowUpiQr(!showUpiQr)}
                    className="text-[10px] bg-blue-600 text-white font-bold px-2 py-1 rounded-lg"
                  >
                    {showUpiQr ? 'Hide QR' : 'Show QR'}
                  </button>
                  <input
                    type="number"
                    placeholder="₹ 0"
                    value={payments.upi}
                    onChange={(e) => setPayments({ ...payments, upi: e.target.value })}
                    className="w-32 px-3 py-1.5 rounded-xl border border-slate-300 font-extrabold text-sm text-right bg-white"
                  />
                </div>
              </div>

              {/* Simulated UPI QR Code */}
              {showUpiQr && (
                <div className="bg-white p-3 rounded-xl border border-blue-200 text-center space-y-2">
                  <div className="w-32 h-32 bg-slate-900 mx-auto rounded-xl p-2 flex flex-col items-center justify-center text-white text-[10px]">
                    <QrCode className="w-20 h-20 text-amber-400" />
                    <span className="font-mono text-[9px] text-slate-300 mt-1">sumangali@upi</span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-700">Scan with Google Pay / PhonePe / Paytm</p>
                </div>
              )}
            </div>

            {/* Card Payment */}
            <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-2xl border border-slate-200">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-xs text-slate-800 block">Credit / Debit Card</span>
                  <button type="button" onClick={() => autoFillMode('card')} className="text-[10px] text-amber-700 font-bold hover:underline">
                    Auto-Fill Full
                  </button>
                </div>
              </div>
              <input
                type="number"
                placeholder="₹ 0"
                value={payments.card}
                onChange={(e) => setPayments({ ...payments, card: e.target.value })}
                className="w-32 px-3 py-1.5 rounded-xl border border-slate-300 font-extrabold text-sm text-right bg-white"
              />
            </div>

            {/* Old Gold Value Deduction (Read Only) */}
            {exchangeVal > 0 && (
              <div className="flex items-center justify-between bg-amber-50 p-2.5 rounded-2xl border border-amber-200 text-amber-900">
                <span className="font-bold text-xs">Old Gold Exchange Value</span>
                <span className="font-extrabold text-sm text-amber-950">₹{exchangeVal.toLocaleString('en-IN')}</span>
              </div>
            )}

            {/* Remaining Credit Dues Indicator */}
            {remainingDue > 0 && (
              <div className="flex items-center justify-between bg-rose-50 p-3 rounded-2xl border border-rose-200 text-rose-800">
                <div className="flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span className="font-bold text-xs">Unpaid Customer Credit</span>
                </div>
                <span className="font-extrabold text-sm text-rose-700">₹{remainingDue.toLocaleString('en-IN')}</span>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl font-bold text-slate-700 text-sm"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleCompleteBill}
            className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-extrabold text-sm shadow-md flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            Save & Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
