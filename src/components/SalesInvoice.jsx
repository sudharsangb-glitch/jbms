import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { calculateInvoiceTotals } from '../utils/jewelleryMath';
import ItemEntryModal from './ItemEntryModal';
import OldGoldModal from './OldGoldModal';
import PaymentModal from './PaymentModal';
import { 
  User, 
  Phone, 
  MapPin, 
  Plus, 
  Trash2, 
  Edit3, 
  Scale, 
  ArrowRight, 
  Sparkles,
  Receipt,
  RotateCcw,
  CheckCircle2,
  Search
} from 'lucide-react';
import { QUICK_CUSTOMERS } from '../utils/mockData';

export default function SalesInvoice() {
  const { 
    activeInvoice, 
    updateInvoiceCustomer, 
    addItemToInvoice, 
    updateItemInInvoice, 
    removeItemFromInvoice,
    updateInvoiceOverrides,
    resetInvoice
  } = useApp();

  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemIndex, setEditingItemIndex] = useState(null);
  const [isOldGoldModalOpen, setIsOldGoldModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  // Compute live totals
  const totals = calculateInvoiceTotals(
    activeInvoice.items,
    activeInvoice.oldGold,
    activeInvoice.invoiceOverrides
  );

  const handleOpenAddItem = () => {
    setEditingItemIndex(null);
    setIsItemModalOpen(true);
  };

  const handleOpenEditItem = (idx) => {
    setEditingItemIndex(idx);
    setIsItemModalOpen(true);
  };

  const handleSaveItem = (item) => {
    if (editingItemIndex !== null) {
      updateItemInInvoice(editingItemIndex, item);
    } else {
      addItemToInvoice(item);
    }
  };

  return (
    <div className="p-3 sm:p-4 space-y-4 pb-28 max-w-md md:max-w-4xl mx-auto">
      {/* Top Header Card */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center justify-between border border-amber-500/30 shadow-lg">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-amber-400 font-bold mb-0.5">
            <Receipt className="w-4 h-4" />
            Invoice Draft: #{activeInvoice.invoiceNo}
          </div>
          <p className="text-[11px] text-slate-400">{activeInvoice.date} • {activeInvoice.time}</p>
        </div>

        <button
          onClick={resetInvoice}
          className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1 border border-slate-700"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear Draft
        </button>
      </div>

      {/* STEP 1: CUSTOMER SECTION */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
            <User className="w-4 h-4 text-amber-600" />
            1. Customer Details
          </h3>
          <span className="text-[10px] text-slate-400 font-medium">Search by Phone</span>
        </div>

        {/* Quick Phone Search */}
        <div className="space-y-2">
          <div className="relative">
            <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="tel"
              placeholder="Enter 10-digit customer phone number..."
              value={activeInvoice.customer?.phone || ''}
              onChange={(e) => updateInvoiceCustomer({ phone: e.target.value })}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 font-extrabold text-sm text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          {/* Preset Quick Customer Suggestions */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 text-[11px]">
            {QUICK_CUSTOMERS.map((qc) => (
              <button
                key={qc.phone}
                type="button"
                onClick={() => updateInvoiceCustomer({ phone: qc.phone, name: qc.name, address: qc.address, gstin: qc.gstin })}
                className="bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 px-2.5 py-1 rounded-lg shrink-0 font-medium border border-slate-200 transition-colors"
              >
                + {qc.name} ({qc.phone})
              </button>
            ))}
          </div>
        </div>

        {/* Name & Address */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">Customer Name</label>
            <input
              type="text"
              placeholder="Full Name"
              value={activeInvoice.customer?.name || ''}
              onChange={(e) => updateInvoiceCustomer({ name: e.target.value })}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 font-semibold text-sm bg-white"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">City / Address</label>
            <input
              type="text"
              placeholder="Address"
              value={activeInvoice.customer?.address || ''}
              onChange={(e) => updateInvoiceCustomer({ address: e.target.value })}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 font-semibold text-sm bg-white"
            />
          </div>
        </div>
      </div>

      {/* STEP 2: JEWELLERY ITEMS LIST */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-600" />
            2. Jewellery Items ({activeInvoice.items?.length || 0})
          </h3>
          <button
            onClick={handleOpenAddItem}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-3 py-1.5 rounded-xl font-extrabold text-xs flex items-center gap-1 shadow-sm active:scale-95 transition-transform"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            Add Item
          </button>
        </div>

        {/* Added Items Cards */}
        {activeInvoice.items?.length === 0 ? (
          <div className="py-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300">
            <Sparkles className="w-8 h-8 text-amber-400 mx-auto mb-2 opacity-60" />
            <p className="text-xs font-bold text-slate-700">No items added to invoice yet</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Tap "Add Item" to compute metal wt, wastage %, making charges & stones</p>
            <button
              onClick={handleOpenAddItem}
              className="mt-3 bg-slate-900 text-amber-400 px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add First Item
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {activeInvoice.items.map((item, idx) => (
              <div
                key={item.id || idx}
                className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 relative space-y-2 hover:border-amber-300 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{idx + 1}. {item.itemName}</span>
                      <span className="text-[10px] bg-amber-100 text-amber-900 font-extrabold px-2 py-0.5 rounded-full border border-amber-300">
                        {item.purity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Net Wt: <span className="font-bold text-slate-800">{item.netWeight}g</span> | Wastage ({item.wastagePct}%): <span className="font-bold text-slate-800">{item.wastageGrams}g</span>
                    </p>
                  </div>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleOpenEditItem(idx)}
                      className="p-1.5 text-slate-500 hover:text-slate-900 bg-white rounded-lg border border-slate-200"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeItemFromInvoice(idx)}
                      className="p-1.5 text-rose-600 hover:text-rose-800 bg-rose-50 rounded-lg border border-rose-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="bg-white p-2 rounded-xl text-xs space-y-1 border border-slate-200">
                  <div className="flex justify-between text-slate-600 text-[11px]">
                    <span>Metal ({item.effectiveWeight}g @ ₹{item.ratePerGram}/g):</span>
                    <span className="font-semibold text-slate-900">₹{item.metalValue?.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 text-[11px]">
                    <span>Making Charges:</span>
                    <span className="font-semibold text-slate-900">₹{item.makingCharges?.toLocaleString('en-IN')}</span>
                  </div>
                  {item.stoneAmount > 0 && (
                    <div className="flex justify-between text-amber-900 text-[11px]">
                      <span>Stone Charges:</span>
                      <span className="font-semibold">₹{item.stoneAmount?.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-extrabold text-xs text-slate-900 pt-1 border-t border-slate-100">
                    <span>Item Subtotal:</span>
                    <span className="text-amber-700 font-extrabold text-sm">₹{item.itemTotal?.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* STEP 3: OLD GOLD EXCHANGE DEDUCTION */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-amber-600" />
            3. Old Gold / Silver Exchange Trade-In
          </h3>
          <button
            onClick={() => setIsOldGoldModalOpen(true)}
            className="text-xs bg-slate-900 hover:bg-slate-800 text-amber-400 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1"
          >
            {activeInvoice.oldGold?.exchangeValue > 0 ? 'Edit Trade-in' : '+ Add Trade-in'}
          </button>
        </div>

        {activeInvoice.oldGold?.exchangeValue > 0 ? (
          <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200 flex items-center justify-between text-amber-950">
            <div>
              <p className="text-xs font-bold">Scrap Gold Trade-in Applied</p>
              <p className="text-[11px] text-amber-800">
                Weight: {activeInvoice.oldGold.scrapWeight}g • Purity: {activeInvoice.oldGold.testedPurity}%
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-extrabold text-amber-900">- ₹{activeInvoice.oldGold.exchangeValue.toLocaleString('en-IN')}</p>
              <span className="text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded font-bold">Tax Deductible</span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">No old gold trade-in added for this bill.</p>
        )}
      </div>

      {/* STEP 4: TAXABLE TOTAL & 3% GST BREAKDOWN */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-xl space-y-3 border border-amber-500/30">
        <h3 className="font-bold text-amber-400 text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-2">
          <Receipt className="w-4 h-4" />
          4. Tax & Grand Total Breakdown
        </h3>

        <div className="space-y-2 text-xs">
          <div className="flex justify-between text-slate-300">
            <span>Gross Items Total:</span>
            <span className="font-semibold text-white">₹{totals.itemsTotal.toLocaleString('en-IN')}</span>
          </div>

          {totals.exchangeDeduction > 0 && (
            <div className="flex justify-between text-amber-400">
              <span>Old Gold Exchange Deduction:</span>
              <span className="font-semibold">- ₹{totals.exchangeDeduction.toLocaleString('en-IN')}</span>
            </div>
          )}

          <div className="flex justify-between text-slate-300 pt-1 border-t border-slate-800">
            <span>Taxable Subtotal:</span>
            <span className="font-bold text-white">₹{totals.taxableAmount.toLocaleString('en-IN')}</span>
          </div>

          {/* GST Breakdown */}
          <div className="bg-slate-950 p-3 rounded-xl space-y-1.5 border border-slate-800">
            <div className="flex justify-between text-slate-400 text-[11px]">
              <span>CGST (1.5%):</span>
              <span className="font-bold text-slate-200">₹{totals.cgst.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-slate-400 text-[11px]">
              <span>SGST (1.5%):</span>
              <span className="font-bold text-slate-200">₹{totals.sgst.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-amber-400 font-bold text-xs pt-1 border-t border-slate-800">
              <span>Total GST 3%:</span>
              <span>₹{totals.totalGst.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Grand Total */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <div>
              <p className="text-xs text-amber-400 font-extrabold uppercase tracking-wider">Grand Total Amount</p>
              <p className="text-[10px] text-slate-400">Includes 3% GST</p>
            </div>
            <span className="text-2xl font-extrabold text-amber-400">₹{totals.grandTotal.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Action Button to Open Payment Split Modal */}
        <button
          onClick={() => setIsPaymentModalOpen(true)}
          disabled={activeInvoice.items?.length === 0}
          className={`w-full py-3.5 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-transform ${
            activeInvoice.items?.length > 0
              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-amber-400/20 active:scale-95'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          <span>Collect Payment & Complete Bill</span>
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
      />
    </div>
  );
}
