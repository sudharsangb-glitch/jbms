import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import ItemEntryModal from './ItemEntryModal';
import OldGoldModal from './OldGoldModal';
import PaymentModal from './PaymentModal';
import PrintReceiptModal from './PrintReceiptModal';
import { calculateInvoiceTotals, formatCurrency, roundMoney } from '../utils/jewelleryMath';
import { 
  User, 
  Plus, 
  Trash2, 
  Edit3, 
  RotateCcw, 
  Scale, 
  Receipt, 
  CreditCard, 
  ArrowRight,
  Sparkles,
  ShoppingBag
} from 'lucide-react';

export default function SalesInvoice() {
  const { 
    activeInvoice, 
    updateCustomer, 
    removeItem, 
    resetActiveInvoice,
    addInvoiceToHistory,
    updateOldGold
  } = useApp();

  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemIndex, setEditingIndex] = useState(null);
  const [isOldGoldModalOpen, setIsOldGoldModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [printedInvoice, setPrintedInvoice] = useState(null);

  const totals = calculateInvoiceTotals(activeInvoice);

  const handleOpenAddItem = () => {
    setEditingIndex(null);
    setIsItemModalOpen(true);
  };

  const handleOpenEditItem = (index) => {
    setEditingIndex(index);
    setIsItemModalOpen(true);
  };

  const handleSaveItem = () => {
    setIsItemModalOpen(false);
    setEditingIndex(null);
  };

  const handleFinalizeBill = (paymentDetails) => {
    const finalRecord = {
      ...activeInvoice,
      id: `INV-${Date.now()}`,
      totals,
      payments: paymentDetails,
      createdAt: new Date().toISOString()
    };

    addInvoiceToHistory(finalRecord);
    setPrintedInvoice(finalRecord);
    setIsPaymentModalOpen(false);
  };

  return (
    <div className="space-y-4 pb-20">
      
      {/* Top Action Toolbar */}
      <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
          <h2 className="font-extrabold text-sm text-slate-800 tracking-wide uppercase">
            Sales POS Billing Counter
          </h2>
        </div>
        <button
          onClick={resetActiveInvoice}
          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Form</span>
        </button>
      </div>

      {/* STEP 1: CUSTOMER INFORMATION */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-md space-y-3">
        <div className="flex items-center gap-2 text-slate-800 border-b border-slate-100 pb-2">
          <User className="w-4 h-4 text-amber-500" />
          <h3 className="font-bold text-xs uppercase tracking-wider">1. Customer Information</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-semibold text-slate-700 block mb-1">
              Customer Name
            </label>
            <input
              type="text"
              placeholder="e.g. Ramesh Kumar"
              value={activeInvoice.customer?.name || ''}
              onChange={(e) => updateCustomer({ name: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-700 block mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              placeholder="10-digit mobile"
              value={activeInvoice.customer?.phone || ''}
              onChange={(e) => updateCustomer({ phone: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>
      </div>

      {/* STEP 2: PURCHASE ITEMS LIST */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-md space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2 text-slate-800">
            <ShoppingBag className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-xs uppercase tracking-wider">
              2. Purchase Items ({activeInvoice.items?.length || 0})
            </h3>
          </div>
          <button
            onClick={handleOpenAddItem}
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Add Item</span>
          </button>
        </div>

        {activeInvoice.items?.length === 0 ? (
          <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-300">
            <p className="text-xs text-slate-500 font-semibold mb-2">No items added to invoice yet</p>
            <button
              onClick={handleOpenAddItem}
              className="px-4 py-2 bg-amber-500 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-amber-600 transition-all inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add First Item
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeInvoice.items.map((item, index) => (
              <div
                key={index}
                className="bg-slate-50 hover:bg-slate-100/80 p-3.5 rounded-xl border border-slate-200 flex items-center justify-between text-slate-900 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">
                      {index + 1}. {item.articleName}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-md font-extrabold ${
                      item.metalType === 'Silver' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-900 border border-amber-200'
                    }`}>
                      {item.metalType}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 font-medium">
                    Gross Wt: {item.weight}g | Board Rate: {formatCurrency(item.rate)}/g | Wastage: {item.wastageGrams}g ({item.wastagePct}%)
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium">
                    Making: {formatCurrency(item.makingCharges)} | Tax ({item.taxPct}%): {formatCurrency(item.taxAmount)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-slate-900">{formatCurrency(item.itemTotal)}</p>
                    <span className="text-[10px] text-slate-500 font-semibold">Incl. Tax</span>
                  </div>

                  <div className="flex gap-1">
                    <button
                      onClick={() => handleOpenEditItem(index)}
                      className="p-1.5 text-slate-600 hover:text-slate-900 bg-white rounded-lg border border-slate-200 shadow-sm"
                      title="Edit Item"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeItem(index)}
                      className="p-1.5 text-rose-600 hover:text-rose-800 bg-rose-50 rounded-lg border border-rose-200 shadow-sm"
                      title="Delete Item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* STEP 3: OPTIONAL OLD JEWELLERY TRADE-IN */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-md space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2 text-slate-800">
            <Scale className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-xs uppercase tracking-wider">
              3. Optional Old Jewellery Trade-In ({activeInvoice.oldGold?.items?.length || 0})
            </h3>
          </div>
          <button
            onClick={() => setIsOldGoldModalOpen(true)}
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>+ Add Old Item</span>
          </button>
        </div>

        {Array.isArray(activeInvoice.oldGold?.items) && activeInvoice.oldGold.items.length > 0 ? (
          <div className="space-y-2">
            {activeInvoice.oldGold.items.map((ogItem, idx) => (
              <div
                key={ogItem.id || idx}
                className="bg-slate-50 hover:bg-slate-100/80 p-3 rounded-2xl border border-slate-200 flex items-center justify-between text-slate-900 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">
                      {idx + 1}. {ogItem.articleName || 'Old Jewellery Item'}
                    </span>
                    <span className="text-[10px] bg-amber-100 text-amber-900 px-1.5 py-0.2 rounded font-extrabold border border-amber-200">
                      {ogItem.metalType} • {ogItem.purity?.split(' ')[0]}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 font-medium">
                    Gross: {ogItem.grossWeight || 0}g (Stone: {ogItem.stoneDeduction || 0}g) • Net: <span className="font-bold text-slate-900">{ogItem.netWeight || 0}g</span> @ {formatCurrency(ogItem.buybackRate)}/g
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Melting Loss: {ogItem.meltingLossPct || 0}% • Value: <span className="font-bold text-amber-800">- {formatCurrency(ogItem.itemTotal)}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setIsOldGoldModalOpen(true)}
                    className="p-1.5 text-slate-600 hover:text-slate-900 bg-white rounded-lg border border-slate-200 shadow-sm"
                    title="Edit Item"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      const updated = activeInvoice.oldGold.items.filter((_, i) => i !== idx);
                      updateOldGold({ items: updated });
                    }}
                    className="p-1.5 text-rose-600 hover:text-rose-800 bg-rose-50 rounded-lg border border-rose-200 shadow-sm"
                    title="Delete Item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}

            {/* Bottom Summary Container */}
            <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-200 flex items-center justify-between text-xs text-amber-950 mt-2 shadow-sm">
              <div>
                <p className="text-[10px] text-amber-900 font-extrabold uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-600" /> Total Trade-In Summary
                </p>
                <p className="text-[11px] text-amber-900 font-medium">
                  {activeInvoice.oldGold.items.length} Item(s) • Total Net Wt: <span className="font-bold text-amber-950">{activeInvoice.oldGold.items.reduce((sum, i) => sum + (Number(i.netWeight) || 0), 0).toFixed(2)}g</span>
                </p>
              </div>
              <div className="text-right">
                <span className="text-base font-extrabold text-amber-950">
                  - {formatCurrency(totals.exchangeDeduction)}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-300">
            <p className="text-xs text-slate-500 font-semibold mb-2">No old trade-in items added</p>
            <button
              onClick={() => setIsOldGoldModalOpen(true)}
              className="px-3.5 py-1.5 bg-amber-500 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-amber-600 transition-all inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              + Add First Old Item
            </button>
          </div>
        )}
      </div>

      {/* STEP 4: REFINED INVOICE TOTALS SUMMARY */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-xl space-y-3.5 border border-slate-800">
        <h3 className="font-bold text-amber-400 text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-2.5">
          <Receipt className="w-4 h-4" />
          4. Invoice Totals Summary
        </h3>

        <div className="space-y-2.5 text-xs">
          {/* Gross Items Subtotal (Excl. Tax) */}
          <div className="flex justify-between items-center text-slate-300 font-medium">
            <span>Gross Items Subtotal (Excl. Tax):</span>
            <span className="font-bold text-white text-sm">{formatCurrency(totals.subtotalExclTax)}</span>
          </div>

          {/* Tax Breakup (GST 3%: CGST 1.5% + SGST 1.5%) */}
          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-1">
            <div className="flex justify-between text-slate-400 text-[11px]">
              <span>CGST (1.5%):</span>
              <span className="font-semibold text-slate-200">{formatCurrency(totals.cgst)}</span>
            </div>
            <div className="flex justify-between text-slate-400 text-[11px]">
              <span>SGST (1.5%):</span>
              <span className="font-semibold text-slate-200">{formatCurrency(totals.sgst)}</span>
            </div>
            <div className="flex justify-between text-amber-400 font-bold text-xs pt-1 border-t border-slate-800">
              <span>Total GST (3%):</span>
              <span>{formatCurrency(totals.totalGst)}</span>
            </div>
          </div>

          {/* Gross Total (Incl. Tax) */}
          <div className="flex justify-between items-center text-slate-300 font-medium">
            <span>Gross Total (Incl. Tax):</span>
            <span className="font-bold text-white text-sm">{formatCurrency(totals.itemsTotal)}</span>
          </div>

          {/* Less: Old Jewellery Deduction */}
          {totals.exchangeDeduction > 0 && (
            <div className="flex justify-between items-center text-amber-400 font-semibold">
              <span>Less: Old Jewellery Deduction:</span>
              <span className="font-bold text-sm">- {formatCurrency(totals.exchangeDeduction)}</span>
            </div>
          )}

          {/* Grand Net Payable Amount */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-800">
            <div>
              <p className="text-xs text-slate-300 font-extrabold uppercase tracking-wider">
                NET PAYABLE AMOUNT
              </p>
              <p className="text-[10px] text-slate-400">Includes taxes & trade-in credit</p>
            </div>
            <span className="text-3xl font-black text-amber-400 tracking-tight">
              {formatCurrency(totals.grandTotal)}
            </span>
          </div>
        </div>

        {/* Premium Action Button with Gradient & Shadow */}
        <button
          onClick={() => setIsPaymentModalOpen(true)}
          disabled={activeInvoice.items?.length === 0}
          className={`w-full py-4 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-transform ${
            activeInvoice.items?.length > 0
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-orange-500/30 active:scale-98'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          <span>Complete Bill & Print Receipt</span>
          <ArrowRight className="w-4 h-4 stroke-[3]" />
        </button>
      </div>

      {/* Modals */}
      <ItemEntryModal
        isOpen={isItemModalOpen}
        onClose={() => setIsItemModalOpen(false)}
        editingItem={editingItemIndex !== null ? activeInvoice.items[editingItemIndex] : null}
        itemIndex={editingItemIndex}
        onSave={handleSaveItem}
      />

      <OldGoldModal
        isOpen={isOldGoldModalOpen}
        onClose={() => setIsOldGoldModalOpen(false)}
      />

      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        grandTotal={totals.grandTotal}
        onFinalize={handleFinalizeBill}
      />

      {printedInvoice && (
        <PrintReceiptModal
          invoice={printedInvoice}
          onClose={() => setPrintedInvoice(null)}
        />
      )}
    </div>
  );
}
