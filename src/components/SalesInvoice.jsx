import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import ItemEntryModal from './ItemEntryModal';
import OldGoldModal from './OldGoldModal';
import PaymentModal from './PaymentModal';
import PrintReceiptModal from './PrintReceiptModal';
import { evaluateItemState, calculateInvoiceTotals, formatCurrency, roundMoney } from '../utils/jewelleryMath';
import { 
  User, 
  Plus, 
  Trash2, 
  Edit3, 
  RotateCcw, 
  Scale, 
  Receipt, 
  ArrowRight,
  CreditCard,
  Sparkles,
  ShoppingBag,
  Hash,
  FileText,
  Layers,
  RefreshCw,
  Settings,
  Calendar
} from 'lucide-react';

export default function SalesInvoice() {
  const { 
    activeInvoice, 
    updateInvoiceCustomer, 
    addItemToInvoice,
    updateItemInInvoice,
    removeItemFromInvoice, 
    resetInvoice,
    saveInvoice,
    updateOldGold,
    updateInvoiceOverrides,
    rates,
    setActiveTab,
    printedInvoice,
    setPrintedInvoice,
    switchInvoiceDocType,
    refreshInvoiceNumber,
    updateInvoiceNumber,
    updateInvoiceDate,
    numberingSettings,
    customers
  } = useApp();

  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemIndex, setEditingIndex] = useState(null);
  const [isOldGoldModalOpen, setIsOldGoldModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isEditingNo, setIsEditingNo] = useState(false);
  const [customerError, setCustomerError] = useState(false);
  const [showPhoneDropdown, setShowPhoneDropdown] = useState(false);
  // GST soft-warning: shown when GST is enabled but customer GSTIN is empty
  const [showGstWarning, setShowGstWarning] = useState(false);

  const getFormattedInputDate = (dateStr) => {
    if (!dateStr) return new Date().toISOString().split('T')[0];
    try {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        return d.toISOString().split('T')[0];
      }
    } catch {
      // fallback
    }
    return new Date().toISOString().split('T')[0];
  };

  const currentDocType = activeInvoice?.docType || 'invoice';
  const totals = calculateInvoiceTotals(activeInvoice || { items: [] });
  const itemsList = Array.isArray(activeInvoice?.items) ? activeInvoice.items : [];

  const handleOpenPaymentModal = () => {
    const custName = activeInvoice.customer?.name?.trim();
    const rawPhone = activeInvoice.customer?.phone?.trim() || '';
    const custPhone = rawPhone.replace(/\D/g, '');
    if (!custName || !custPhone || custPhone.length !== 10) {
      setCustomerError(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setCustomerError(false);
    setIsPaymentModalOpen(true);
  };

  const handleOpenAddItem = () => {
    setEditingIndex(null);
    setIsItemModalOpen(true);
  };

  const handleOpenEditItem = (index) => {
    setEditingIndex(index);
    setIsItemModalOpen(true);
  };

  const handleSaveItem = (savedItem) => {
    if (savedItem) {
      if (editingItemIndex !== null) {
        updateItemInInvoice(editingItemIndex, savedItem);
      } else {
        addItemToInvoice(savedItem);
      }
    }
    setIsItemModalOpen(false);
    setEditingIndex(null);
  };

  const handleFinalizeBill = (paymentDetails) => {
    saveInvoice(paymentDetails);
    setIsPaymentModalOpen(false);
  };

  return (
    <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-4 pb-0 max-w-full md:max-w-5xl mx-auto">
      
      {/* Editing Saved Document Notice Banner */}
      {activeInvoice.isEditingExisting && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2.5 rounded-2xl font-black text-xs flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-slate-950" />
            <span>EDITING SAVED DOCUMENT: {activeInvoice.invoiceNo}</span>
          </div>
          <button
            onClick={() => resetInvoice('invoice')}
            className="px-2.5 py-1 bg-slate-950 text-amber-400 hover:bg-slate-900 rounded-lg text-[11px] font-bold cursor-pointer"
          >
            Cancel & Start New
          </button>
        </div>
      )}

      {/* Top Document Type & Auto-Numbering Control Bar */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl border border-amber-500/30 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            <h2 className="font-extrabold text-sm text-white uppercase tracking-wide">
              Sales Billing Counter
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => resetInvoice('invoice')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* STEP 1: CUSTOMER INFORMATION */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-md space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2 text-slate-800">
            <User className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-xs uppercase tracking-wider">1. Customer Information</h3>
          </div>
          <span className="text-[10px] text-amber-600 font-extrabold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
            * Phone & Name Required
          </span>
        </div>

        {customerError && (
          <div className="bg-rose-50 text-rose-700 p-2.5 rounded-xl border border-rose-200 text-xs font-bold flex items-center justify-between">
            <span>
              {(!activeInvoice.customer?.phone || activeInvoice.customer?.phone?.trim()?.replace(/\D/g, '').length !== 10)
                ? '⚠ Please enter a valid 10-digit mobile number!'
                : '⚠ Customer Name is mandatory to create an invoice!'}
            </span>
            <button onClick={() => setCustomerError(false)} className="text-rose-900 text-xs font-black cursor-pointer">✕</button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* FIELD 1: PHONE NUMBER (MANDATORY & WITH DROPDOWN LIST FILTERING) */}
          <div className="relative">
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              Phone Number <span className="text-rose-600 font-black">*</span>
            </label>
            <input
              type="tel"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={activeInvoice.customer?.phone || ''}
              onChange={(e) => {
                setCustomerError(false);
                const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                updateInvoiceCustomer({ phone: digits });
                setShowPhoneDropdown(true);
              }}
              onFocus={() => setShowPhoneDropdown(true)}
              className={`w-full px-3 py-2 bg-white border rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                customerError && (!activeInvoice.customer?.phone?.trim() || activeInvoice.customer?.phone?.trim()?.replace(/\D/g, '').length !== 10)
                  ? 'border-rose-500 bg-rose-50/30 ring-2 ring-rose-500/20'
                  : 'border-slate-300'
              }`}
            />
            {activeInvoice.customer?.phone && activeInvoice.customer.phone.length > 0 && activeInvoice.customer.phone.length < 10 && (
              <p className="text-[10px] text-amber-600 font-bold mt-1">
                Enter {10 - activeInvoice.customer.phone.length} more digit{10 - activeInvoice.customer.phone.length > 1 ? 's' : ''} (10 digits required)
              </p>
            )}

            {/* Floating Dropdown List Suggestions */}
            {showPhoneDropdown && activeInvoice.customer?.phone?.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-300 rounded-xl shadow-xl z-50 max-h-48 overflow-y-auto divide-y divide-slate-100">
                {(customers || [])
                  .filter((c) => 
                    c.phone?.includes(activeInvoice.customer.phone.trim()) ||
                    c.name?.toLowerCase().includes(activeInvoice.customer.phone.trim().toLowerCase())
                  )
                  .map((cust, idx) => (
                    <button
                      key={cust.id || idx}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        updateInvoiceCustomer({
                          phone: cust.phone || '',
                          name: cust.name || '',
                          pan: cust.pan || '',
                          address: cust.address || '',
                          gstin: cust.gstin || ''
                        });
                        setShowPhoneDropdown(false);
                      }}
                      className="w-full text-left p-2.5 hover:bg-amber-50 transition-colors flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-extrabold text-slate-900 block">{cust.phone}</span>
                        <span className="text-[11px] text-slate-600 font-medium">{cust.name}</span>
                      </div>
                      {cust.pan ? (
                        <span className="text-[10px] bg-blue-50 text-blue-900 font-mono font-bold px-1.5 py-0.5 rounded border border-blue-200">
                          PAN: {cust.pan}
                        </span>
                      ) : null}
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* FIELD 2: CUSTOMER NAME (MANDATORY) */}
          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              Customer Name <span className="text-rose-600 font-black">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Ramesh Kumar"
              value={activeInvoice.customer?.name || ''}
              onChange={(e) => {
                setCustomerError(false);
                updateInvoiceCustomer({ name: e.target.value });
              }}
              className={`w-full px-3 py-2 bg-white border rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                customerError && !activeInvoice.customer?.name?.trim()
                  ? 'border-rose-500 bg-rose-50/30'
                  : 'border-slate-300'
              }`}
            />
          </div>

          {/* FIELD 3: PAN NUMBER */}
          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1">
              PAN Number <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              maxLength={10}
              placeholder="e.g. ABCDE1234F"
              value={activeInvoice.customer?.pan || ''}
              onChange={(e) => updateInvoiceCustomer({ pan: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-amber-500 tracking-wider"
            />
          </div>
        </div>

        {/* Address, GSTIN & Invoice Date row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label className="text-[11px] font-semibold text-slate-700 block mb-1">
              Customer Address
            </label>
            <input
              type="text"
              placeholder="Door No, Street, City"
              value={activeInvoice.customer?.address || ''}
              onChange={(e) => updateInvoiceCustomer({ address: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-700 block mb-1">
              GSTIN (If Business Purchase)
            </label>
            <input
              type="text"
              placeholder="e.g. 33AAAAA1234A1Z8"
              value={activeInvoice.customer?.gstin || ''}
              onChange={(e) => updateInvoiceCustomer({ gstin: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-semibold text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-700 block mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-amber-500" />
              Invoice Date <span className="text-rose-600 font-black">*</span>
            </label>
            <input
              type="date"
              value={getFormattedInputDate(activeInvoice.date)}
              onChange={(e) => {
                const selectedVal = e.target.value;
                if (selectedVal) {
                  const dObj = new Date(selectedVal);
                  const formatted = dObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                  if (updateInvoiceDate) {
                    updateInvoiceDate(formatted);
                  }
                }
              }}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* STEP 2: SALES ITEMS LIST */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-md space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2 text-slate-800">
            <ShoppingBag className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-xs uppercase tracking-wider">
              2. Sales Items ({activeInvoice.items?.length || 0})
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

        {itemsList.length === 0 ? (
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
            {itemsList.map((rawItem, index) => {
              const item = evaluateItemState(rawItem);
              const sub = item.subtotal;
              const isInvoiceGstEnabled = activeInvoice?.invoiceOverrides?.applyGst !== false;
              const isGst = isInvoiceGstEnabled && item.applyGst !== false;
              // BUG FIX: Use item.gstRate (stored per-item rate) instead of hardcoded 0.03.
              // item.gstRate is set by evaluateItemState based on goldGstPct/silverGstPct from master.
              const gst = isGst ? (item.gstAmount || roundMoney(sub * (item.gstRate || 0) / 100)) : 0;
              const total = isGst ? roundMoney(sub + gst) : sub;

              return (
                <div
                  key={index}
                  className="bg-slate-50 hover:bg-slate-100/80 p-3.5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between text-slate-900 gap-3 transition-colors"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-xs text-slate-900">
                        {index + 1}. {item.itemName || item.articleName}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-md font-extrabold ${
                        item.metal === 'Silver' || item.metalType === 'Silver' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-900 border border-amber-200'
                      }`}>
                        {item.metal || item.metalType} • {item.purity}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-600 font-medium space-y-0.5">
                      <p>
                        Gross: <span className="font-bold text-slate-800">{item.grossWeight}g</span> | Net: <span className="font-bold text-slate-800">{item.netWeight}g</span> | Board Rate: <span className="font-bold text-slate-900">{formatCurrency(item.ratePerGram || item.rate)}/g</span>
                      </p>
                      <p className="flex items-center gap-2 flex-wrap text-[10px] text-slate-500">
                        <span className="bg-slate-200/60 px-1.5 py-0.5 rounded text-slate-700 font-bold">
                          Wastage: {item.wastageType === 'per_gram' ? `₹${item.wastageGrams}/g` : `${item.wastagePct}% (${item.wastageGrams}g)`}
                        </span>
                        <span className="bg-slate-200/60 px-1.5 py-0.5 rounded text-slate-700 font-bold">
                          Making: {item.makingType === 'percentage' ? `${item.makingRate}% (${formatCurrency(item.makingCharges)})` : `${formatCurrency(item.makingRate)}/g (${formatCurrency(item.makingCharges)})`}
                        </span>
                        {(Number(item.stoneCost) > 0 || Number(item.stoneAmount) > 0) && (
                          <span className="bg-amber-100/80 text-amber-900 px-1.5 py-0.5 rounded font-bold">
                            Stone Cost: {formatCurrency(item.stoneCost !== undefined ? item.stoneCost : item.stoneAmount)}
                          </span>
                        )}
                        {isGst && gst > 0 ? (
                          <span className="bg-emerald-100 text-emerald-900 border border-emerald-200 px-1.5 py-0.5 rounded font-extrabold">
                            GST {item.gstRate || 3}%: {formatCurrency(gst)}
                          </span>
                        ) : (
                          <span className="bg-slate-200/60 text-slate-600 px-1.5 py-0.5 rounded font-bold">
                            GST: ₹0 (Excl. Tax)
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200">
                    <div className="text-left sm:text-right">
                      <p className="text-base font-black text-slate-950">{formatCurrency(total)}</p>
                      <span className="text-[10px] text-slate-500 font-semibold">
                        {isGst ? 'Total (Incl. GST)' : 'Subtotal (Excl. Tax)'}
                      </span>
                    </div>

                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleOpenEditItem(index)}
                        className="p-1.5 text-slate-600 hover:text-slate-900 bg-white rounded-lg border border-slate-200 shadow-sm"
                        title="Edit Item"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => removeItemFromInvoice(index)}
                        className="p-1.5 text-rose-600 hover:text-rose-800 bg-rose-50 rounded-lg border border-rose-200 shadow-sm"
                        title="Delete Item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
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
            <span className="font-bold text-white text-sm">{formatCurrency(totals.grossSubtotalExclTax)}</span>
          </div>

          {/* Apply 3% GST Checkbox Toggle */}
          <label className={`bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between transition-colors select-none ${
            activeInvoice.isEditingExisting ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer hover:border-amber-500/50'
          }`}>
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                disabled={Boolean(activeInvoice.isEditingExisting)}
                checked={activeInvoice.invoiceOverrides?.applyGst !== false && totals.totalTaxGst > 0}
                onChange={(e) => {
                  if (!activeInvoice.isEditingExisting) {
                    updateInvoiceOverrides({ applyGst: e.target.checked });
                  }
                }}
                className="w-4.5 h-4.5 text-amber-500 rounded border-slate-700 focus:ring-amber-500 accent-amber-500 cursor-pointer disabled:cursor-not-allowed"
              />
              <div>
                <span className="font-extrabold text-xs text-white flex items-center gap-1.5">
                  Apply 3% GST Tax
                  {activeInvoice.isEditingExisting && (
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-1.5 py-0.5 rounded border border-amber-500/40">
                      🔒 Frozen (Edit Mode)
                    </span>
                  )}
                </span>
                <span className="text-[10px] text-slate-400">1.5% CGST + 1.5% SGST on items subtotal</span>
              </div>
            </div>
            <span 
              className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg border uppercase transition-colors ${
                activeInvoice.invoiceOverrides?.applyGst !== false && totals.totalTaxGst > 0
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              {activeInvoice.invoiceOverrides?.applyGst !== false && totals.totalTaxGst > 0 ? 'GST Active' : 'No GST'}
            </span>
          </label>

          {/* Tax Breakup (GST 3%: CGST 1.5% + SGST 1.5%) */}
          {totals.totalTaxGst > 0 && (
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
                <span>{formatCurrency(totals.totalTaxGst)}</span>
              </div>
            </div>
          )}

          {/* Gross Total (Incl. Tax) */}
          <div className="flex justify-between items-center text-slate-300 font-medium">
            <span>Gross Total (Incl. Tax):</span>
            <span className="font-bold text-white text-sm">{formatCurrency(totals.grossTotalInclTax)}</span>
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
            <span className="text-2xl sm:text-3xl font-black text-amber-400 tracking-tight">
              {formatCurrency(totals.grandTotal)}
            </span>
          </div>
        </div>

        {/* Single Action Button: Proceed to Payment */}
        <button
          type="button"
          onClick={handleOpenPaymentModal}
          disabled={activeInvoice.items?.length === 0}
          className={`w-full py-4 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-transform ${
            activeInvoice.items?.length > 0
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-orange-500/30 active:scale-98 cursor-pointer'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-60'
          }`}
        >
          <CreditCard className="w-5 h-5 stroke-[2.5]" />
          <span>Proceed to Payment</span>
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
