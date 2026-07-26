import React, { useRef } from 'react';
import { useApp } from '../context/AppContext';
import { X, Printer, Share2, CheckCircle2, QrCode } from 'lucide-react';

export default function PrintReceiptModal() {
  const { printedInvoice, setPrintedInvoice } = useApp();
  const receiptRef = useRef(null);

  if (!printedInvoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const text = `*SUMANGALI JEWELLERS - TAX INVOICE*\nInvoice: ${printedInvoice.invoiceNo}\nCustomer: ${printedInvoice.customer?.name || 'Valued Customer'}\nAmount: ₹${printedInvoice.totals?.grandTotal?.toLocaleString('en-IN')}\nThank you for shopping with us!`;
    const url = `https://api.whatsapp.com/send?phone=91${printedInvoice.customer?.phone || ''}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-sm sm:max-w-md rounded-3xl shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200 my-auto">
        {/* Header Controls */}
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="font-extrabold text-sm text-amber-400">Invoice Generated!</h3>
              <p className="text-[11px] text-slate-400">Thermal Receipt Print Preview</p>
            </div>
          </div>
          <button
            onClick={() => setPrintedInvoice(null)}
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thermal Receipt Body */}
        <div className="p-4 bg-slate-100 max-h-[70vh] overflow-y-auto">
          <div
            ref={receiptRef}
            className="bg-white p-5 rounded-2xl shadow-md border border-slate-300 font-mono text-xs text-slate-900 space-y-4"
          >
            {/* Store Branding Header */}
            <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-400">
              <h2 className="font-extrabold text-lg tracking-wider text-slate-950 uppercase">SUMANGALI JEWELLERS</h2>
              <p className="text-[10px] text-slate-600">Showroom #42, North Car Street, Chennai - 600004</p>
              <p className="text-[10px] text-slate-600">Ph: +91 44 2498 1122 | GSTIN: 33AAAAA1234A1Z8</p>
              <div className="inline-block bg-slate-900 text-amber-400 font-bold px-2 py-0.5 rounded text-[10px] uppercase tracking-widest mt-1">
                TAX INVOICE / RECEIPT
              </div>
            </div>

            {/* Bill Details */}
            <div className="space-y-1 text-[11px] border-b border-dashed border-slate-400 pb-3">
              <div className="flex justify-between">
                <span className="text-slate-500">Bill No:</span>
                <span className="font-bold">{printedInvoice.invoiceNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date & Time:</span>
                <span>{printedInvoice.date} {printedInvoice.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer Name:</span>
                <span className="font-bold">{printedInvoice.customer?.name || 'Walk-in Customer'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phone:</span>
                <span>{printedInvoice.customer?.phone || 'N/A'}</span>
              </div>
              {printedInvoice.customer?.address && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Address:</span>
                  <span className="text-[10px]">{printedInvoice.customer?.address}</span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="space-y-2 border-b border-dashed border-slate-400 pb-3">
              <div className="text-[10px] font-bold text-slate-600 flex justify-between uppercase tracking-wider">
                <span>ITEM BREAKDOWN</span>
                <span>AMOUNT</span>
              </div>

              {printedInvoice.items?.map((item, idx) => (
                <div key={idx} className="space-y-0.5 text-[11px] bg-slate-50 p-2 rounded border border-slate-200">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{idx + 1}. {item.itemName}</span>
                    <span>₹{item.itemTotal?.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="text-[10px] text-slate-600 space-y-0.5">
                    <p>
                      Purity: {item.purity} | Net Wt: {item.netWeight}g | Wastage ({item.wastagePct}%): {item.wastageGrams}g
                    </p>
                    <p>
                      Effective Wt: {item.effectiveWeight}g @ ₹{item.ratePerGram}/g = ₹{item.metalValue?.toLocaleString('en-IN')}
                    </p>
                    <p>
                      Making: ₹{item.makingCharges?.toLocaleString('en-IN')} | Stone: ₹{item.stoneAmount?.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Old Gold Trade-In Summary */}
            {Array.isArray(printedInvoice.oldGold?.items) && printedInvoice.oldGold.items.length > 0 ? (
              <div className="text-[11px] font-bold text-amber-900 bg-amber-50 p-2 rounded border border-amber-200 space-y-1">
                <div className="flex justify-between border-b border-amber-200 pb-1">
                  <span>TRADE-IN DEDUCTION ({printedInvoice.oldGold.items.length} Items):</span>
                  <span>- ₹{printedInvoice.totals?.exchangeDeduction?.toLocaleString('en-IN')}</span>
                </div>
                {printedInvoice.oldGold.items.map((item, idx) => (
                  <div key={idx} className="text-[10px] text-amber-950 font-normal flex justify-between">
                    <span>{idx + 1}. {item.articleName} ({item.metalType} {item.purity}) - Net {item.netWeight}g</span>
                    <span className="font-bold">- ₹{Number(item.itemTotal || 0).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            ) : printedInvoice.oldGold?.exchangeValue > 0 ? (
              <div className="text-[11px] font-bold text-amber-900 bg-amber-50 p-2 rounded border border-amber-200 space-y-0.5">
                <div className="flex justify-between">
                  <span>Trade-In Credit ({printedInvoice.oldGold.description || 'Old Gold'}):</span>
                  <span>- ₹{printedInvoice.oldGold.exchangeValue.toLocaleString('en-IN')}</span>
                </div>
                <p className="text-[10px] text-amber-800 font-normal">
                  {printedInvoice.oldGold.metalPurity} | Net Wt: {printedInvoice.oldGold.netWeight || 0}g @ ₹{printedInvoice.oldGold.buybackRate}/g
                </p>
              </div>
            ) : null}

            {/* Totals & Tax */}
            <div className="space-y-1 text-[11px] border-b border-dashed border-slate-400 pb-3">
              <div className="flex justify-between">
                <span className="text-slate-600">Taxable Subtotal:</span>
                <span>₹{printedInvoice.totals?.taxableAmount?.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>CGST (1.5%):</span>
                <span>₹{printedInvoice.totals?.cgst?.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>SGST (1.5%):</span>
                <span>₹{printedInvoice.totals?.sgst?.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between font-extrabold text-sm text-slate-950 pt-1 border-t border-slate-300">
                <span>GRAND TOTAL:</span>
                <span>₹{printedInvoice.totals?.grandTotal?.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Payment Modes Split */}
            <div className="space-y-1 text-[11px] border-b border-dashed border-slate-400 pb-3">
              <div className="text-[10px] font-bold text-slate-600 uppercase">Payment Modes</div>
              {printedInvoice.payments?.cash > 0 && (
                <div className="flex justify-between">
                  <span>Cash:</span>
                  <span>₹{printedInvoice.payments.cash.toLocaleString('en-IN')}</span>
                </div>
              )}
              {printedInvoice.payments?.upi > 0 && (
                <div className="flex justify-between">
                  <span>UPI / QR:</span>
                  <span>₹{printedInvoice.payments.upi.toLocaleString('en-IN')}</span>
                </div>
              )}
              {printedInvoice.payments?.card > 0 && (
                <div className="flex justify-between">
                  <span>Card:</span>
                  <span>₹{printedInvoice.payments.card.toLocaleString('en-IN')}</span>
                </div>
              )}
              {printedInvoice.payments?.credit > 0 && (
                <div className="flex justify-between text-rose-600 font-bold">
                  <span>Outstanding Credit:</span>
                  <span>₹{printedInvoice.payments.credit.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>

            {/* QR Code & Footer */}
            <div className="text-center space-y-2 pt-1">
              <div className="w-20 h-20 bg-slate-900 text-white mx-auto rounded-lg flex flex-col items-center justify-center p-1">
                <QrCode className="w-14 h-14 text-amber-400" />
              </div>
              <p className="text-[9px] text-slate-500 uppercase">Scan to Verify Digital Receipt</p>
              <p className="text-[10px] text-slate-700 font-bold">Thank you for choosing Sumangali Jewellers!</p>
              <p className="text-[9px] text-slate-400">Goods once sold cannot be returned without original receipt.</p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex gap-2">
          <button
            onClick={handleWhatsAppShare}
            className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow"
          >
            <Share2 className="w-4 h-4" />
            WhatsApp Share
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-400 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 shadow"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
