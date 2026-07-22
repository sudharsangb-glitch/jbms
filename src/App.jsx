import React, { useState } from 'react';
import { 
  User, 
  Phone, 
  Tag, 
  Plus, 
  Trash2, 
  Edit3, 
  Scale, 
  Wallet, 
  RotateCcw, 
  ArrowRight, 
  Check, 
  X, 
  Printer, 
  Share2, 
  Sparkles 
} from 'lucide-react';

const roundMoney = (num) => Math.round((Number(num) || 0) * 100) / 100;
const roundWeight = (num) => Math.round((Number(num) || 0) * 1000) / 1000;

function calculateNewItem(item) {
  const weight = Number(item.weight) || 0;
  const rate = Number(item.rate) || 0;
  const wastagePct = Number(item.wastagePct) || 0;
  const makingRate = Number(item.makingRate) || 0;
  const taxPct = Number(item.taxPct) || 3.0;

  const wastageGrams = item.isManualWastage
    ? Number(item.wastageGrams) || 0
    : roundWeight((weight * wastagePct) / 100);

  const effectiveWeight = roundWeight(weight + wastageGrams);
  const baseCost = roundMoney(effectiveWeight * rate);

  const makingCharges = item.isManualMaking
    ? Number(item.makingCharges) || 0
    : roundMoney(makingRate * weight);

  const subtotal = roundMoney(baseCost + makingCharges);

  const taxAmount = item.isManualTax
    ? Number(item.taxAmount) || 0
    : roundMoney((subtotal * taxPct) / 100);

  const itemTotal = item.isManualTotal
    ? Number(item.itemTotal) || 0
    : roundMoney(subtotal + taxAmount);

  return {
    ...item,
    wastageGrams,
    effectiveWeight,
    baseCost,
    makingCharges,
    subtotal,
    taxAmount,
    itemTotal
  };
}

function calculateOldJewellery(oldItem) {
  if (!oldItem.enabled) return { ...oldItem, tradeInValue: 0 };

  const weight = Number(oldItem.weight) || 0;
  const rate = Number(oldItem.rate) || 0;
  const wastagePct = Number(oldItem.wastagePct) || 0;

  const effectiveWeight = roundWeight(weight * (1 - wastagePct / 100));
  const tradeInValue = oldItem.isManualTradeIn
    ? Number(oldItem.tradeInValue) || 0
    : roundMoney(effectiveWeight * rate);

  return {
    ...oldItem,
    effectiveWeight,
    tradeInValue
  };
}

export default function App() {
  const [customer, setCustomer] = useState({ name: 'Ramesh Kumar', phone: '9876543210' });

  const [items, setItems] = useState([
    calculateNewItem({
      id: '1',
      articleName: '22K Gold Antique Haran',
      metalType: 'Gold',
      weight: '15.0',
      rate: '6830',
      wastagePct: '5.0',
      makingRate: '450',
      taxPct: '3.0',
      isManualWastage: false,
      isManualMaking: false,
      isManualTax: false,
      isManualTotal: false
    })
  ]);

  const [oldJewellery, setOldJewellery] = useState({
    enabled: false,
    articleName: 'Old Gold Chain',
    metalType: 'Gold',
    weight: '5.0',
    rate: '6400',
    wastagePct: '2.0',
    tradeInValue: 31360,
    isManualTradeIn: false
  });

  const [totalsOverride, setTotalsOverride] = useState({
    isManualFinal: false,
    manualFinalAmount: ''
  });

  const [payments, setPayments] = useState({ cash: '30000', online: '50000' });
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemIndex, setEditingIndex] = useState(null);
  const [printedInvoice, setPrintedInvoice] = useState(null);

  const grossItemsTotal = items.reduce((sum, i) => sum + (Number(i.itemTotal) || 0), 0);
  const oldJewelleryDeduction = oldJewellery.enabled ? Number(oldJewellery.tradeInValue) || 0 : 0;
  const computedFinalAmount = Math.max(0, grossItemsTotal - oldJewelleryDeduction);
  const finalPayableAmount = totalsOverride.isManualFinal
    ? Number(totalsOverride.manualFinalAmount) || 0
    : computedFinalAmount;

  const cashPaid = Number(payments.cash) || 0;
  const onlinePaid = Number(payments.online) || 0;
  const totalPaid = cashPaid + onlinePaid;
  const balanceDue = Math.max(0, finalPayableAmount - totalPaid);

  const handleOpenAddItem = () => {
    setEditingIndex(null);
    setIsItemModalOpen(true);
  };

  const handleOpenEditItem = (idx) => {
    setEditingIndex(idx);
    setIsItemModalOpen(true);
  };

  const handleSaveItem = (newItem) => {
    if (editingItemIndex !== null) {
      const updated = [...items];
      updated[editingItemIndex] = newItem;
      setItems(updated);
    } else {
      setItems([...items, newItem]);
    }
  };

  const handleRemoveItem = (idx) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handleResetBill = () => {
    setCustomer({ name: '', phone: '' });
    setItems([]);
    setOldJewellery({
      enabled: false,
      articleName: '',
      metalType: 'Gold',
      weight: '',
      rate: '6400',
      wastagePct: '0',
      tradeInValue: 0,
      isManualTradeIn: false
    });
    setPayments({ cash: '', online: '' });
    setTotalsOverride({ isManualFinal: false, manualFinalAmount: '' });
  };

  const handleCompleteBill = () => {
    const invoice = {
      invoiceNo: `SJ-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      customer,
      items,
      oldJewellery: oldJewellery.enabled ? oldJewellery : null,
      grossItemsTotal,
      oldJewelleryDeduction,
      finalPayableAmount,
      payments: { cash: cashPaid, online: onlinePaid, balanceDue }
    };
    setPrintedInvoice(invoice);
  };

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-900 selection:bg-amber-400 selection:text-slate-950">
      <div className="min-h-screen max-w-md md:max-w-xl mx-auto bg-slate-50 shadow-2xl flex flex-col border-x border-slate-800">
        {/* Royal Showroom Header */}
        <header className="bg-slate-950 text-white p-4 border-b border-amber-500/20 sticky top-0 z-30 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center font-extrabold text-slate-950 text-lg shadow-md">
              SJ
            </div>
            <div>
              <h1 className="font-extrabold text-sm tracking-wider text-amber-400 uppercase">SUMANGALI JEWELLERS</h1>
              <p className="text-[11px] text-slate-400">Showroom Sales Billing POS</p>
            </div>
          </div>

          <button
            onClick={handleResetBill}
            className="text-xs bg-slate-900 hover:bg-slate-800 text-amber-400 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border border-amber-500/30"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Draft
          </button>
        </header>

        {/* Sales POS Body */}
        <main className="p-4 space-y-4 flex-1 pb-24">
          {/* STEP 1: CUSTOMER DETAILS */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h2 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <User className="w-4 h-4 text-amber-600" />
              1. Customer Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Customer Name</label>
                <input
                  type="text"
                  placeholder="Enter full name"
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Phone Number</label>
                <input
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-extrabold text-sm text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* STEP 2: SALE ITEMS SECTION */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-amber-600" />
                2. Sale Items ({items.length})
              </h2>

              <button
                onClick={handleOpenAddItem}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-1.5 rounded-xl font-extrabold text-xs flex items-center gap-1 shadow-sm active:scale-95 transition-transform"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                Add Item
              </button>
            </div>

            {items.length === 0 ? (
              <div className="py-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                <Sparkles className="w-7 h-7 text-amber-500 mx-auto mb-1.5 opacity-60" />
                <p className="text-xs font-bold text-slate-700">No items added to bill yet</p>
                <button
                  onClick={handleOpenAddItem}
                  className="mt-2 text-amber-700 bg-amber-100 hover:bg-amber-200 px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add First Item
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {items.map((item, idx) => (
                  <div key={item.id || idx} className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">{idx + 1}. {item.articleName}</span>
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                            item.metalType === 'Silver' ? 'bg-slate-200 text-slate-700 border-slate-300' : 'bg-amber-100 text-amber-900 border-amber-300'
                          }`}>
                            {item.metalType}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Weight: <span className="font-bold text-slate-800">{item.weight}g</span> | Rate: ₹{item.rate}/g | Wastage: {item.wastageGrams}g ({item.wastagePct}%)
                        </p>
                      </div>

                      <div className="flex items-center space-x-1">
                        <button onClick={() => handleOpenEditItem(idx)} className="p-1.5 text-slate-600 bg-white rounded-lg border border-slate-200 hover:bg-slate-100">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleRemoveItem(idx)} className="p-1.5 text-rose-600 bg-rose-50 rounded-lg border border-rose-200 hover:bg-rose-100">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-between items-center bg-white p-2 rounded-xl border border-slate-200 text-xs">
                      <span className="text-slate-600 font-semibold">Item Price (Making & Tax included):</span>
                      <span className="font-extrabold text-amber-700 text-sm">₹{item.itemTotal?.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* STEP 3: OPTIONAL OLD JEWELLERY ARTICLE BLOCK */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-amber-600" />
                3. Optional Old Jewellery Article
              </h2>

              <button
                onClick={() => setOldJewellery((prev) => calculateOldJewellery({ ...prev, enabled: !prev.enabled }))}
                className={`text-xs font-bold px-3 py-1 rounded-xl border transition-colors ${
                  oldJewellery.enabled ? 'bg-amber-100 text-amber-900 border-amber-300' : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {oldJewellery.enabled ? 'Enabled ✓' : '+ Enable Trade-In'}
              </button>
            </div>

            {oldJewellery.enabled && (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">Old Article Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Old Gold Chain, Old Silver Coin"
                    value={oldJewellery.articleName}
                    onChange={(e) => setOldJewellery(calculateOldJewellery({ ...oldJewellery, articleName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Metal Type</label>
                    <div className="flex bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setOldJewellery(calculateOldJewellery({ ...oldJewellery, metalType: 'Gold' }))}
                        className={`flex-1 py-1 text-xs font-bold rounded-lg transition-colors ${
                          oldJewellery.metalType === 'Gold' ? 'bg-slate-950 text-amber-400' : 'text-slate-600'
                        }`}
                      >
                        Gold
                      </button>
                      <button
                        type="button"
                        onClick={() => setOldJewellery(calculateOldJewellery({ ...oldJewellery, metalType: 'Silver' }))}
                        className={`flex-1 py-1 text-xs font-bold rounded-lg transition-colors ${
                          oldJewellery.metalType === 'Silver' ? 'bg-slate-950 text-amber-400' : 'text-slate-600'
                        }`}
                      >
                        Silver
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Scrap Weight (g)</label>
                    <input
                      type="number"
                      step="0.001"
                      value={oldJewellery.weight}
                      onChange={(e) => setOldJewellery(calculateOldJewellery({ ...oldJewellery, weight: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-extrabold text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Current Metal Rate (₹/g)</label>
                    <input
                      type="number"
                      value={oldJewellery.rate}
                      onChange={(e) => setOldJewellery(calculateOldJewellery({ ...oldJewellery, rate: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-amber-50/50"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Wastage %</label>
                    <input
                      type="number"
                      value={oldJewellery.wastagePct}
                      onChange={(e) => setOldJewellery(calculateOldJewellery({ ...oldJewellery, wastagePct: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm"
                    />
                  </div>
                </div>

                <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-900">Trade-In Deduction Value</span>
                    {oldJewellery.isManualTradeIn && <span className="text-[10px] bg-amber-200 text-amber-950 font-bold px-1.5 py-0.5 rounded">✏ Manual</span>}
                  </div>
                  <input
                    type="number"
                    value={oldJewellery.tradeInValue}
                    onChange={(e) => setOldJewellery({ ...oldJewellery, tradeInValue: Number(e.target.value) || 0, isManualTradeIn: true })}
                    className="w-full bg-white border border-amber-300 text-amber-950 font-extrabold text-lg px-3 py-1.5 rounded-xl focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* STEP 4: FINAL PAYABLE SUMMARY */}
          <div className="bg-slate-950 text-white p-4 rounded-2xl shadow-xl space-y-3 border border-amber-500/30">
            <h2 className="font-bold text-amber-400 text-xs uppercase tracking-wider border-b border-slate-800 pb-2">
              4. Invoice Totals Summary
            </h2>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Gross Sale Items Total:</span>
                <span className="font-semibold text-white">₹{grossItemsTotal.toLocaleString('en-IN')}</span>
              </div>

              {oldJewellery.enabled && (
                <div className="flex justify-between text-amber-400">
                  <span>Old Jewellery Deduction:</span>
                  <span className="font-semibold">- ₹{oldJewelleryDeduction.toLocaleString('en-IN')}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                <div>
                  <p className="text-xs text-amber-400 font-extrabold uppercase tracking-wider">Final Payable Amount</p>
                  <p className="text-[10px] text-slate-400">Net after trade-in</p>
                </div>
                <input
                  type="number"
                  value={finalPayableAmount}
                  onChange={(e) => setTotalsOverride({ isManualFinal: true, manualFinalAmount: e.target.value })}
                  className="w-40 bg-slate-900 border border-amber-500/40 text-amber-400 text-right font-extrabold text-2xl px-3 py-1 rounded-xl focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </div>
          </div>

          {/* STEP 5: PAYMENT BREAKDOWN */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h2 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Wallet className="w-4 h-4 text-amber-600" />
              5. Payment Breakdown
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">💵 Money Cash (₹)</label>
                <input
                  type="number"
                  placeholder="₹ 0"
                  value={payments.cash}
                  onChange={(e) => setPayments({ ...payments, cash: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-extrabold text-sm bg-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">💳 Online UPI / Card (₹)</label>
                <input
                  type="number"
                  placeholder="₹ 0"
                  value={payments.online}
                  onChange={(e) => setPayments({ ...payments, online: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-extrabold text-sm bg-white"
                />
              </div>
            </div>

            {balanceDue > 0 && (
              <div className="bg-rose-50 p-2.5 rounded-xl border border-rose-200 flex justify-between items-center text-xs">
                <span className="font-bold text-rose-800">Outstanding Balance Due:</span>
                <span className="font-extrabold text-rose-700">₹{balanceDue.toLocaleString('en-IN')}</span>
              </div>
            )}

            <button
              onClick={handleCompleteBill}
              className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-extrabold text-sm shadow-md flex items-center justify-center gap-2 active:scale-95 transition-transform"
            >
              <span>Save Invoice & Print Receipt</span>
              <ArrowRight className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        </main>
      </div>

      {/* NEW ITEM POP-UP MODAL */}
      {isItemModalOpen && (
        <WebItemModal
          isOpen={isItemModalOpen}
          editingItem={editingItemIndex !== null ? items[editingItemIndex] : null}
          onClose={() => setIsItemModalOpen(false)}
          onSave={handleSaveItem}
        />
      )}

      {/* PRINT RECEIPT MODAL */}
      {printedInvoice && (
        <WebPrintReceiptModal invoice={printedInvoice} onClose={() => setPrintedInvoice(null)} />
      )}
    </div>
  );
}

// --- WEB NEW ITEM POPUP MODAL ---
function WebItemModal({ isOpen, editingItem, onClose, onSave }) {
  const getInitial = () => {
    if (editingItem) return { ...editingItem };
    return {
      id: `item-${Date.now()}`,
      articleName: '',
      metalType: 'Gold',
      weight: '',
      rate: '6830',
      wastagePct: '5.0',
      makingRate: '450',
      taxPct: '3.0',
      isManualWastage: false,
      isManualMaking: false,
      isManualTax: false,
      isManualTotal: false
    };
  };

  const [form, setForm] = useState(getInitial);
  const calculated = calculateNewItem(form);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh] animate-in zoom-in-95">
        <div className="bg-slate-950 text-white px-4 py-3 flex justify-between items-center border-b border-amber-500/30">
          <h3 className="font-bold text-sm text-amber-400">
            {editingItem ? 'Edit Jewellery Item' : 'Add New Jewellery Item'}
          </h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto flex-1">
          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">1. Article Name</label>
            <input
              type="text"
              placeholder="e.g. 22K Gold Haran, Silver Payal, Ring"
              value={form.articleName}
              onChange={(e) => setForm({ ...form, articleName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">2. Metal Type</label>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setForm({ ...form, metalType: 'Gold', rate: form.rate === '92' ? '6830' : form.rate })}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  form.metalType === 'Gold' ? 'bg-slate-950 text-amber-400' : 'text-slate-600'
                }`}
              >
                Gold
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, metalType: 'Silver', rate: '92' })}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  form.metalType === 'Silver' ? 'bg-slate-950 text-amber-400' : 'text-slate-600'
                }`}
              >
                Silver
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">3. Weight (grams)</label>
              <input
                type="number"
                step="0.001"
                placeholder="0.00"
                value={form.weight}
                onChange={(e) => setForm({ ...form, weight: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-extrabold text-sm"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">4. Current Rate (₹/g)</label>
              <input
                type="number"
                placeholder="Rate/g"
                value={form.rate}
                onChange={(e) => setForm({ ...form, rate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-amber-50/50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">5. Wastage %</label>
              <input
                type="number"
                value={form.wastagePct}
                onChange={(e) => setForm({ ...form, wastagePct: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-bold text-slate-700">Wastage (g)</label>
                {form.isManualWastage && <span className="text-[10px] text-amber-700 font-bold">✏ Manual</span>}
              </div>
              <input
                type="number"
                value={calculated.wastageGrams}
                onChange={(e) => setForm({ ...form, wastageGrams: e.target.value, isManualWastage: true })}
                className={`w-full px-3 py-2 rounded-xl border font-bold text-sm ${
                  form.isManualWastage ? 'border-amber-400 bg-amber-50' : 'border-slate-300 bg-slate-100'
                }`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-bold text-slate-700">6. Making (₹/g)</label>
                {form.isManualMaking && <span className="text-[10px] text-amber-700 font-bold">✏ Manual</span>}
              </div>
              <input
                type="number"
                value={form.makingRate}
                onChange={(e) => setForm({ ...form, makingRate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-bold text-slate-700">7. Tax (%)</label>
                {form.isManualTax && <span className="text-[10px] text-amber-700 font-bold">✏ Manual</span>}
              </div>
              <input
                type="number"
                value={form.taxPct}
                onChange={(e) => setForm({ ...form, taxPct: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm"
              />
            </div>
          </div>

          <div className="bg-slate-950 text-white p-3 rounded-2xl space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-amber-400">8. Final Item Total Amount</span>
              {form.isManualTotal && <span className="text-[10px] text-amber-400 font-bold">✏ Manual</span>}
            </div>
            <input
              type="number"
              value={calculated.itemTotal}
              onChange={(e) => setForm({ ...form, itemTotal: e.target.value, isManualTotal: true })}
              className="w-full bg-slate-900 border border-amber-500/40 text-amber-400 font-extrabold text-xl px-3 py-1.5 rounded-xl text-center focus:ring-2 focus:ring-amber-400"
            />
          </div>
        </div>

        <div className="p-3 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={() => {
              onSave(calculated);
              onClose();
            }}
            className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-extrabold text-sm shadow-md flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            Add Item to Bill
          </button>
        </div>
      </div>
    </div>
  );
}

// --- WEB PRINT RECEIPT MODAL ---
function WebPrintReceiptModal({ invoice, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden p-5 font-mono text-xs text-slate-900 space-y-3">
        <div className="text-center pb-2 border-b border-slate-300">
          <h2 className="font-extrabold text-base text-slate-950 uppercase">SUMANGALI JEWELLERS</h2>
          <p className="text-[10px] text-slate-600">Tax Invoice / Receipt #{invoice.invoiceNo}</p>
        </div>

        <div className="space-y-0.5 text-[11px]">
          <p>Date: {invoice.date} {invoice.time}</p>
          <p>Customer: {invoice.customer?.name} ({invoice.customer?.phone})</p>
        </div>

        <div className="border-t border-slate-300 pt-2 space-y-1.5">
          {invoice.items?.map((item, idx) => (
            <div key={idx} className="flex justify-between text-[11px]">
              <span>{idx + 1}. {item.articleName} ({item.metalType} {item.weight}g)</span>
              <span className="font-bold">₹{item.itemTotal?.toLocaleString('en-IN')}</span>
            </div>
          ))}
        </div>

        {invoice.oldJewelleryDeduction > 0 && (
          <div className="flex justify-between text-amber-900 bg-amber-50 p-2 rounded border border-amber-200 font-bold">
            <span>Old Jewellery Deduction:</span>
            <span>- ₹{invoice.oldJewelleryDeduction.toLocaleString('en-IN')}</span>
          </div>
        )}

        <div className="border-t border-slate-300 pt-2 flex justify-between font-extrabold text-sm">
          <span>GRAND TOTAL:</span>
          <span className="text-amber-700">₹{invoice.finalPayableAmount?.toLocaleString('en-IN')}</span>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 bg-slate-950 text-amber-400 font-extrabold rounded-xl text-xs"
        >
          Close Receipt
        </button>
      </div>
    </div>
  );
}
