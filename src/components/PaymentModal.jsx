import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { calculateInvoiceTotals, cleanNumberString } from '../utils/jewelleryMath';
import { X, Check, Wallet, QrCode, CreditCard, AlertCircle, Sparkles, FileText, Printer } from 'lucide-react';

export default function PaymentModal({ isOpen, onClose }) {
  const { activeInvoice, saveInvoice, switchInvoiceDocType, updateInvoiceOverrides } = useApp();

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
  const [selectedDocType, setSelectedDocType] = useState('invoice');

  useEffect(() => {
    if (isOpen) {
      setPayments({
        cash: activeInvoice.payments?.cash || '',
        upi: activeInvoice.payments?.upi || '',
        card: activeInvoice.payments?.card || '',
        credit: ''
      });
      setShowUpiQr(false);
      const docTypeToSet = activeInvoice.isEditingExisting
        ? (activeInvoice.docType || 'invoice')
        : (totals.totalTaxGst > 0 ? 'invoice' : 'estimate');
      setSelectedDocType(docTypeToSet);
    }
  }, [isOpen, activeInvoice.payments, activeInvoice.isEditingExisting, activeInvoice.docType, totals.totalTaxGst]);

  const handlePaymentChange = (field, val) => {
    const cleanVal = cleanNumberString(val);
    setPayments((prev) => ({
      ...prev,
      [field]: cleanVal
    }));
  };

  const cashNum = Number(payments.cash) || 0;
  const upiNum = Number(payments.upi) || 0;
  const cardNum = Number(payments.card) || 0;

  const totalCollected = cashNum + upiNum + cardNum;
  const remainingDue = Math.max(0, grandTotal - totalCollected);

  const autoFillMode = (mode) => {
    const currentOthers = totalCollected - (Number(payments[mode]) || 0);
    const fillAmount = Math.max(0, grandTotal - currentOthers);
    setPayments((prev) => ({
      ...prev,
      [mode]: fillAmount
    }));
  };

  const handleCompleteBill = (targetType = null, shouldPrint = true) => {
    const docTypeToUse = targetType || selectedDocType;
    if (docTypeToUse === 'invoice') {
      switchInvoiceDocType('invoice');
      updateInvoiceOverrides({ applyGst: true });
    } else {
      switchInvoiceDocType('estimate');
      updateInvoiceOverrides({ applyGst: false });
    }
    saveInvoice(payments, docTypeToUse, shouldPrint);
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
              Collect Payment &amp; Split Modes
            </h3>
            <p className="text-xs text-slate-400">Complete transaction billing</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer">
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
              <p className="text-lg font-bold text-rose-400">₹{remainingDue.toLocaleString('en-IN')}</p>
            </div>
          </div>

          {/* Trade-in Notice if Old Gold is present */}
          {exchangeVal > 0 && (
            <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-xl text-xs text-amber-900 flex justify-between items-center font-semibold">
              <span>Old Gold Trade-in Credit Applied:</span>
              <span className="font-bold text-amber-950">₹{exchangeVal.toLocaleString('en-IN')}</span>
            </div>
          )}

          {/* Payment Mode Inputs */}
          <div className="space-y-3 pt-1">
            {/* Cash Input */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-emerald-600" />
                  Cash Payment (₹)
                </span>
                <button
                  type="button"
                  onClick={() => autoFillMode('cash')}
                  className="text-[10px] text-amber-600 hover:underline font-extrabold cursor-pointer"
                >
                  Full Amount
                </button>
              </div>
              <input
                type="number"
                placeholder="0"
                value={payments.cash}
                onChange={(e) => handlePaymentChange('cash', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-extrabold text-slate-900 text-base focus:ring-2 focus:ring-amber-500 bg-white"
              />
            </div>

            {/* UPI Input */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-purple-600" />
                  UPI / GPay / PhonePe (₹)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowUpiQr(!showUpiQr)}
                    className="text-[10px] text-purple-600 hover:underline font-extrabold cursor-pointer"
                  >
                    {showUpiQr ? 'Hide QR' : 'Show QR'}
                  </button>
                  <button
                    type="button"
                    onClick={() => autoFillMode('upi')}
                    className="text-[10px] text-amber-600 hover:underline font-extrabold cursor-pointer"
                  >
                    Full Amount
                  </button>
                </div>
              </div>
              <input
                type="number"
                placeholder="0"
                value={payments.upi}
                onChange={(e) => handlePaymentChange('upi', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-extrabold text-slate-900 text-base focus:ring-2 focus:ring-amber-500 bg-white"
              />

              {showUpiQr && (
                <div className="bg-purple-50 border border-purple-200 p-3 rounded-xl text-center space-y-2 animate-in fade-in">
                  <p className="text-xs font-bold text-purple-900">Scan QR Code to Pay via UPI</p>
                  <div className="w-32 h-32 bg-white border border-purple-200 rounded-lg mx-auto flex items-center justify-center p-2 shadow-sm">
                    <QrCode className="w-24 h-24 text-purple-700" />
                  </div>
                  <p className="text-[10px] text-purple-700 font-medium">Accepting GPay, PhonePe, Paytm &amp; BHIM</p>
                </div>
              )}
            </div>

            {/* Card Input */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                <span className="flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  Credit / Debit Card (₹)
                </span>
                <button
                  type="button"
                  onClick={() => autoFillMode('card')}
                  className="text-[10px] text-amber-600 hover:underline font-extrabold cursor-pointer"
                >
                  Full Amount
                </button>
              </div>
              <input
                type="number"
                placeholder="0"
                value={payments.card}
                onChange={(e) => handlePaymentChange('card', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-extrabold text-slate-900 text-base focus:ring-2 focus:ring-amber-500 bg-white"
              />
            </div>
          </div>

          {/* Outstanding Balance Info */}
          {remainingDue > 0 && (
            <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl flex items-center gap-2 text-rose-800 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>
                Remaining ₹{remainingDue.toLocaleString('en-IN')} will be marked as <strong className="underline">Credit / Due</strong>.
              </span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row gap-2 items-center">
          <button
            type="button"
            onClick={onClose}
            className="py-3 px-4 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl font-bold text-slate-700 text-xs cursor-pointer w-full sm:w-auto"
          >
            Back
          </button>
          
          {/* Save Only Button */}
          <button
            type="button"
            onClick={() => handleCompleteBill(selectedDocType, false)}
            className="flex-1 w-full py-3 px-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-extrabold text-xs shadow-md flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{selectedDocType === 'invoice' ? 'Save Tax Invoice' : 'Save Estimate'}</span>
          </button>

          {/* Save & Print Button */}
          <button
            type="button"
            onClick={() => handleCompleteBill(selectedDocType, true)}
            className="flex-1 w-full py-3 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-extrabold text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{selectedDocType === 'invoice' ? 'Save & Print Tax Invoice' : 'Save & Print Estimate'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
