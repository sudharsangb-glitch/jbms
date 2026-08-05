import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { evaluateItemState, getMetalGstRate, formatCurrency, formatWeight } from '../utils/jewelleryMath';
import { Truck, Plus, Search, Trash2, Edit3, Tag, ShoppingBag, ArrowUpRight, CheckCircle, FileText, UserCheck, MapPin } from 'lucide-react';
import ItemEntryModal from './ItemEntryModal';

export default function Purchase() {
  const { purchases = [], addPurchase, deletePurchase, suppliers = [], addOrUpdateSupplier, rates = {} } = useApp();
  const [showAddInvoiceModal, setShowAddInvoiceModal] = useState(false);
  const [showItemModal, setShowItemModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingPurchase, setEditingPurchase] = useState(null);

  // Current Purchase Invoice Draft State with Supplier Details, Area & GST Type
  const [purchaseType, setPurchaseType] = useState('gst'); // 'gst' | 'purchase_in'
  const [supplier, setSupplier] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [supplierArea, setSupplierArea] = useState('');
  const [supplierCity, setSupplierCity] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [gstin, setGstin] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [showSupplierDropdown, setShowSupplierDropdown] = useState(false);

  const [purchaseItems, setPurchaseItems] = useState([]);
  const [itemToEdit, setItemToEdit] = useState(null);
  const [editingItemIndex, setEditingItemIndex] = useState(null);

  const handleOpenAddModal = (type = 'gst') => {
    setEditingPurchase(null);
    setPurchaseType(type);
    setSupplier('');
    setSupplierPhone('');
    setSupplierArea('');
    setSupplierCity('');
    setInvoiceNo('');
    setGstin('');
    setDate(new Date().toISOString().split('T')[0]);
    setPurchaseItems([]);
    setShowAddInvoiceModal(true);
  };

  const handleSwitchPurchaseType = (newType) => {
    setPurchaseType(newType);
    const isGst = newType === 'gst';
    setPurchaseItems((prevItems) =>
      prevItems.map((item) => {
        const metalGst = getMetalGstRate(item.metal || 'Gold', rates);
        const updated = {
          ...item,
          applyGst: isGst,
          gstRate: isGst ? (item.gstRate || metalGst) : 0,
          gstAmount: isGst ? ((Number(item.subtotal) || 0) * (metalGst / 100)) : 0,
          taxAmount: isGst ? ((Number(item.subtotal) || 0) * (metalGst / 100)) : 0
        };
        return evaluateItemState(updated, rates);
      })
    );
  };

  const handleEditPurchase = (p) => {
    setEditingPurchase(p);
    setPurchaseType(p.purchaseType || (p.isGstPurchase || p.gstAmount > 0 ? 'gst' : 'purchase_in'));
    setSupplier(p.supplier || '');
    setSupplierPhone(p.supplierPhone || p.phone || '');
    setSupplierArea(p.supplierArea || p.area || '');
    setSupplierCity(p.supplierCity || p.city || '');
    setInvoiceNo(p.invoiceNo || '');
    setGstin(p.gstin || '');
    
    let formattedDate = new Date().toISOString().split('T')[0];
    if (p.date) {
      try {
        const dObj = new Date(p.date);
        if (!isNaN(dObj.getTime())) {
          formattedDate = dObj.toISOString().split('T')[0];
        }
      } catch {
        formattedDate = new Date().toISOString().split('T')[0];
      }
    }
    setDate(formattedDate);

    setPurchaseItems(Array.isArray(p.items) && p.items.length > 0 ? p.items : [
      {
        id: `PUR-ITEM-${Date.now()}`,
        metal: p.metal || 'Gold',
        purity: p.purity || '22K',
        grossWeight: p.grossWeight || 0,
        netWeight: p.netWeight || 0,
        ratePerGram: p.ratePerGram || 0,
        subtotal: p.amount || 0,
        taxAmount: p.gstAmount || 0,
        itemTotal: p.totalAmount || 0
      }
    ]);
    setShowAddInvoiceModal(true);
  };

  // Auto-fill existing vendor details when selected
  const handleSelectSupplier = (supp) => {
    setSupplier(supp.name || '');
    setSupplierPhone(supp.phone || '');
    setSupplierArea(supp.area || '');
    setSupplierCity(supp.city || '');
    setGstin(supp.gstin || '');
    setShowSupplierDropdown(false);
  };

  // Vendor Name change with instant auto-search & auto-fill
  const handleSupplierNameChange = (val) => {
    setSupplier(val);
    setShowSupplierDropdown(true);

    const exactMatch = (suppliers || []).find(
      (s) => s.name?.toLowerCase().trim() === val.toLowerCase().trim()
    );
    if (exactMatch) {
      setSupplierPhone(exactMatch.phone || '');
      setSupplierArea(exactMatch.area || '');
      setSupplierCity(exactMatch.city || '');
      setGstin(exactMatch.gstin || '');
    }
  };

  // Vendor Phone change with instant auto-search & auto-fill
  const handleSupplierPhoneChange = (val) => {
    setSupplierPhone(val);
    setShowSupplierDropdown(true);

    const exactMatch = (suppliers || []).find(
      (s) => s.phone?.trim() === val.trim()
    );
    if (exactMatch) {
      setSupplier(exactMatch.name || '');
      setSupplierArea(exactMatch.area || '');
      setSupplierCity(exactMatch.city || '');
      setGstin(exactMatch.gstin || '');
    }
  };

  const matchingSuppliers = (suppliers || []).filter(
    (s) =>
      (supplier && s.name?.toLowerCase().includes(supplier.toLowerCase())) ||
      (supplierPhone && s.phone?.includes(supplierPhone))
  );

  // Open item modal for creation
  const handleOpenAddItem = () => {
    setItemToEdit(null);
    setEditingItemIndex(null);
    setShowItemModal(true);
  };

  // Open item modal for editing
  const handleEditItem = (item, idx) => {
    setItemToEdit(item);
    setEditingItemIndex(idx);
    setShowItemModal(true);
  };

  // Save Item into draft purchase invoice
  const handleSaveItem = (evaluatedItem) => {
    if (editingItemIndex !== null) {
      const updated = [...purchaseItems];
      updated[editingItemIndex] = evaluatedItem;
      setPurchaseItems(updated);
    } else {
      setPurchaseItems([...purchaseItems, evaluatedItem]);
    }
    setShowItemModal(false);
  };

  // Remove item from draft
  const handleRemoveItem = (idx) => {
    setPurchaseItems(purchaseItems.filter((_, i) => i !== idx));
  };

  // Calculate Draft Purchase Invoice Totals (GST vs Non-GST Purchase-In)
  const isGstPurchase = purchaseType === 'gst';
  const draftGrossWeight = purchaseItems.reduce((s, i) => s + (Number(i.grossWeight) || 0), 0);
  const draftNetWeight = purchaseItems.reduce((s, i) => s + (Number(i.netWeight) || 0), 0);
  const draftSubtotal = purchaseItems.reduce((s, i) => s + (Number(i.subtotal) || Number(i.itemTotal) || 0), 0);
  const draftGst = isGstPurchase
    ? purchaseItems.reduce((s, i) => {
        const metal = (i.metal || 'Gold').toLowerCase();
        const gstRate = metal.includes('silver')
          ? ((Number(rates.silverGstPct) || 3) / 100)
          : ((Number(rates.goldGstPct) || 3) / 100);
        return s + (Number(i.taxAmount) || (Number(i.itemTotal) * gstRate));
      }, 0)
    : 0;
  const draftGrandTotal = isGstPurchase ? (draftSubtotal + draftGst) : draftSubtotal;

  // Save Completed Purchase Invoice & Auto-Save Vendor Record (GST vs Purchase-In)
  const handleSavePurchaseInvoice = (e, explicitType = null) => {
    if (e && e.preventDefault) e.preventDefault();
    if (purchaseItems.length === 0) {
      alert('Please add at least one Purchase Item to the invoice.');
      return;
    }

    const typeToUse = explicitType || purchaseType || 'gst';
    const isGst = typeToUse === 'gst';

    const subtotal = purchaseItems.reduce((s, i) => s + (Number(i.subtotal) || Number(i.itemTotal) || 0), 0);
    const gstAmt = isGst
      ? purchaseItems.reduce((s, i) => {
          const metal = (i.metal || 'Gold').toLowerCase();
          const gstRate = metal.includes('silver')
            ? ((Number(rates.silverGstPct) || 3) / 100)
            : ((Number(rates.goldGstPct) || 3) / 100);
          return s + (Number(i.taxAmount) || (Number(i.itemTotal) * gstRate));
        }, 0)
      : 0;
    const grandTotal = isGst ? (subtotal + gstAmt) : subtotal;

    const firstItem = purchaseItems[0] || {};
    const defaultPrefix = isGst ? 'GST-PUR' : 'PIN';
    const tsNow = Date.now();
    const newEntry = {
      id: editingPurchase?.id || `PUR-${tsNow}`,
      invoiceNo: invoiceNo || (editingPurchase?.invoiceNo ? editingPurchase.invoiceNo : `${defaultPrefix}-${tsNow}`),
      date: new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      supplier: supplier || '',
      supplierPhone,
      supplierArea,
      supplierCity,
      gstin: isGst ? (gstin || '') : '',
      purchaseType: typeToUse,
      isGstPurchase: isGst,
      metal: firstItem.metal || 'Gold',
      purity: firstItem.purity || '22K',
      grossWeight: draftGrossWeight,
      netWeight: draftNetWeight,
      ratePerGram: firstItem.ratePerGram || firstItem.rate || rates?.gold22k || 0,
      amount: subtotal,
      gstAmount: gstAmt,
      totalAmount: grandTotal,
      items: purchaseItems,
      paymentStatus: editingPurchase?.paymentStatus || 'PAID'
    };

    addPurchase(newEntry);

    // Auto-save Vendor / Supplier Details to Database
    if (addOrUpdateSupplier) {
      addOrUpdateSupplier({
        name: supplier,
        phone: supplierPhone,
        area: supplierArea,
        city: supplierCity,
        gstin: isGst ? gstin : ''
      }, grandTotal);
    }

    setShowAddInvoiceModal(false);
    setEditingPurchase(null);

    // Reset draft form
    setSupplier('');
    setSupplierPhone('');
    setSupplierArea('');
    setSupplierCity('');
    setInvoiceNo('');
    setGstin('');
    setPurchaseItems([]);
  };

  const roundVal = (num, decimals = 2) => {
    const n = Number(num) || 0;
    return Math.round((n + Number.EPSILON) * Math.pow(10, decimals)) / Math.pow(10, decimals);
  };

  const formatWeight = (wt) => {
    const r = roundVal(wt, 3);
    return r.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 3 });
  };

  const formatMoney = (amt) => {
    const r = roundVal(amt, 2);
    return r.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const filteredPurchases = purchases.filter(
    (p) =>
      p.supplier?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.supplierArea && p.supplierArea.toLowerCase().includes(searchTerm.toLowerCase())) ||
      p.invoiceNo?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPurchaseValue = purchases.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
  const totalGoldWeight = purchases
    .filter((p) => (p.metal || 'Gold') === 'Gold')
    .reduce((sum, p) => sum + (Number(p.netWeight) || 0), 0);

  const totalSilverWeight = purchases
    .filter((p) => p.metal === 'Silver')
    .reduce((sum, p) => sum + (Number(p.netWeight) || 0), 0);

  return (
    <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 max-w-full xl:max-w-7xl mx-auto space-y-5 pb-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-5 rounded-2xl shadow-md border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Truck className="w-6 h-6 text-amber-400" />
            <h1 className="text-xl font-bold tracking-wide">Purchase Register & Vendor Transactions</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">Manage vendor stock acquisitions, GST Purchase Invoices & Non-GST Purchase-In Entries</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleOpenAddModal('gst')}
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl shadow-lg transition-all text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>+ New Purchase Entry</span>
          </button>
        </div>
      </div>

      {/* Summary Cards with Gold & Silver Splitted Separately */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Purchase Value</p>
            <p className="text-xl font-black text-slate-900 mt-1">₹{formatMoney(totalPurchaseValue)}</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Gold Acquired (Net Wt)</p>
            <p className="text-xl font-black text-amber-600 mt-1">{formatWeight(totalGoldWeight)} g</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Silver Acquired (Net Wt)</p>
            <p className="text-xl font-black text-slate-700 mt-1">{formatWeight(totalSilverWeight)} g</p>
          </div>
          <div className="p-3 bg-slate-100 text-slate-600 rounded-lg">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Purchase Invoices</p>
            <p className="text-xl font-black text-slate-900 mt-1">{purchases.length}</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
        <Search className="w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search by supplier name or invoice number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full text-sm bg-transparent outline-none text-slate-800 placeholder-slate-400"
        />
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Inv No</th>
                <th className="px-4 py-3">Supplier Name</th>
                <th className="px-4 py-3">Metal / Karat</th>
                <th className="px-4 py-3 text-right">Net Wt</th>
                <th className="px-4 py-3 text-right">Taxable Amt</th>
                <th className="px-4 py-3 text-right">GST (3%)</th>
                <th className="px-4 py-3 text-right">Total Amount</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPurchases.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-700">{p.date}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    <div className="font-bold">{p.invoiceNo}</div>
                    <span className={`inline-block text-[10px] font-extrabold px-1.5 py-0.2 rounded mt-0.5 ${
                      p.isGstPurchase || p.gstAmount > 0 ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    }`}>
                      {p.isGstPurchase || p.gstAmount > 0 ? 'GST Purchase (3%)' : 'Purchase-In (0%)'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    <div className="font-bold text-amber-950">{p.supplier}</div>
                    {p.supplierArea && (
                      <div className="text-[11px] text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-amber-600 inline" />
                        <span>{p.supplierArea}</span>
                        {p.supplierCity && <span>, {p.supplierCity}</span>}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-xs">
                      {p.metal} {p.purity}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{formatWeight(p.netWeight)} g</td>
                  <td className="px-4 py-3 text-right text-slate-600">₹{formatMoney(p.amount)}</td>
                  <td className="px-4 py-3 text-right text-slate-600">₹{formatMoney(p.gstAmount)}</td>
                  <td className="px-4 py-3 text-right font-black text-slate-900">₹{formatMoney(p.totalAmount)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      p.paymentStatus === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {p.paymentStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEditPurchase(p)}
                        className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer border border-amber-300 shadow-xs"
                        title="Edit Purchase Invoice"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-800" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete Purchase Invoice ${p.invoiceNo}?`)) {
                            deletePurchase(p.id);
                          }
                        }}
                        className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer border border-rose-200"
                        title="Delete Purchase Invoice"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* NEW / EDIT PURCHASE INVOICE MODAL WITH ITEMIZED PURCHASE ITEMS */}
      {showAddInvoiceModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-full sm:max-w-3xl w-full p-4 sm:p-6 shadow-2xl border border-slate-200 my-4 sm:my-8 space-y-5 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Truck className="w-5 h-5 text-amber-500" />
                {editingPurchase ? `Edit Supplier Purchase Invoice (${editingPurchase.invoiceNo})` : 'Create Supplier Purchase Invoice'}
              </h2>
              <button
                onClick={() => {
                  setShowAddInvoiceModal(false);
                  setEditingPurchase(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePurchaseInvoice} className="space-y-4">
              {/* SECTION 1: SUPPLIER DETAILS */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 relative">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-amber-600" />
                    1. Supplier & Invoice Details
                  </h3>

                  {/* Purchase Type Selector Toggle (GST Purchase vs Purchase-In) */}
                  <div className="flex bg-slate-200 p-1 rounded-xl text-xs font-bold self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => handleSwitchPurchaseType('gst')}
                      className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                        isGstPurchase
                          ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>GST Purchase</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchPurchaseType('purchase_in')}
                      className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                        !isGstPurchase
                          ? 'bg-emerald-600 text-white font-black shadow-sm'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Purchase-In (Non-GST)</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Supplier Name with Instant Auto-Complete Dropdown */}
                  <div className="relative">
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Supplier / Vendor Name <span className="text-rose-600 font-bold">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Type vendor name..."
                      value={supplier}
                      onChange={(e) => handleSupplierNameChange(e.target.value)}
                      onFocus={() => setShowSupplierDropdown(true)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white font-bold focus:ring-2 focus:ring-amber-500"
                    />

                    {/* Auto-Complete Search Results Dropdown */}
                    {showSupplierDropdown && matchingSuppliers.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-300 rounded-xl shadow-2xl z-50 max-h-48 overflow-y-auto divide-y divide-slate-100">
                        {matchingSuppliers.map((supp) => (
                          <button
                            key={supp.id}
                            type="button"
                            onClick={() => handleSelectSupplier(supp)}
                            className="w-full p-2.5 text-left hover:bg-amber-50/90 transition-colors flex items-center justify-between cursor-pointer"
                          >
                            <div>
                              <p className="text-xs font-bold text-slate-900 flex items-center gap-1">
                                <span>{supp.name}</span>
                                {supp.area && (
                                  <span className="text-[10px] text-amber-800 bg-amber-100 font-bold px-1.5 py-0.2 rounded">
                                    {supp.area}
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {supp.phone ? `Ph: ${supp.phone}` : ''} {supp.city ? `• City: ${supp.city}` : ''}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              Auto-Fill
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Supplier Mobile */}
                  <div className="relative">
                    <label className="text-xs font-bold text-slate-700 block mb-1">Mobile / Phone</label>
                    <input
                      type="text"
                      placeholder="e.g. 9876543210"
                      value={supplierPhone}
                      onChange={(e) => handleSupplierPhoneChange(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white font-semibold"
                    />
                  </div>

                  {/* Supplier Area / Locality (Requested by User) */}
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-600" />
                      Area / Locality
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Sowcarpet / Cross Cut Rd"
                      value={supplierArea}
                      onChange={(e) => setSupplierArea(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white font-semibold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">City / Town</label>
                    <input
                      type="text"
                      placeholder="e.g. Chennai"
                      value={supplierCity}
                      onChange={(e) => setSupplierCity(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1 flex items-center justify-between">
                      <span>Supplier GSTIN</span>
                      {!isGstPurchase && <span className="text-[10px] text-slate-400 font-normal">(Non-GST)</span>}
                    </label>
                    <input
                      type="text"
                      disabled={!isGstPurchase}
                      placeholder={isGstPurchase ? "33AAACK1234A1Z1" : "N/A (Non-GST)"}
                      value={isGstPurchase ? gstin : ''}
                      onChange={(e) => setGstin(e.target.value)}
                      className={`w-full p-2.5 border rounded-xl text-sm uppercase font-mono font-bold ${
                        isGstPurchase ? 'border-slate-300 bg-white' : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">Supplier Inv No</label>
                    <input
                      type="text"
                      placeholder="KGB-INV-9901"
                      value={invoiceNo}
                      onChange={(e) => setInvoiceNo(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">Invoice Date</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: PURCHASE ITEMS LIST */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2 text-slate-800">
                    <Tag className="w-4 h-4 text-emerald-600" />
                    <h3 className="font-bold text-xs uppercase tracking-wider text-emerald-900">
                      2. Purchase Items ({purchaseItems.length})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenAddItem}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm transition-all"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    <span>Add Item</span>
                  </button>
                </div>

                {purchaseItems.length === 0 ? (
                  <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                    <p className="text-xs text-slate-500 font-semibold mb-2">No purchase items added to invoice yet</p>
                    <button
                      type="button"
                      onClick={handleOpenAddItem}
                      className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add First Purchase Item</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {purchaseItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900">{idx + 1}. {item.itemName}</span>
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                              {item.metal || 'Gold'} • {item.purity || '22K'}
                            </span>
                            {item.huid && (
                              <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[10px]">
                                HUID: {item.huid}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            Gross: {item.grossWeight || item.weight}g | Stone: {item.stoneWeight || 0}g | Net: {item.netWeight || item.weight}g | Rate: ₹{(item.ratePerGram || item.rate)?.toLocaleString('en-IN')}/g | Wastage: {item.wastageGrams || 0}g ({item.wastagePct || 0}%) | GST: {isGstPurchase ? `${item.gstRate || 3}%` : '0% (Non-GST)'}
                          </p>
                          <p className="text-xs font-extrabold text-slate-900">
                            Item Total Price {isGstPurchase ? '(incl. Making & Tax)' : '(Excl. Tax)'}: <span className="text-emerald-700 font-black">₹{formatMoney(item.subtotal || item.itemTotal || 0)}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => handleEditItem(item, idx)}
                            className="p-1.5 bg-white border border-slate-300 text-slate-600 hover:text-slate-900 rounded-lg"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1.5 bg-rose-50 border border-rose-200 text-rose-600 hover:text-rose-800 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* INVOICE SUMMARY & TAX BREAKDOWN */}
              <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Total Purchase Weight</p>
                  <p className="text-base font-bold text-amber-400">{draftNetWeight.toFixed(2)} g (Net Wt)</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Type: <span className={isGstPurchase ? "text-amber-400 font-bold" : "text-emerald-400 font-bold"}>
                      {isGstPurchase ? 'GST Purchase Invoice (3% GST Included)' : 'Purchase-In Entry (Non-GST Direct Stock)'}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">
                    {isGstPurchase
                      ? `Taxable: ₹${draftSubtotal.toLocaleString('en-IN')} | GST (3%): ₹${draftGst.toLocaleString('en-IN')}`
                      : 'Tax Exempt (0% GST)'}
                  </p>
                  <p className="text-xl font-black text-emerald-400">₹{draftGrandTotal.toLocaleString('en-IN')}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddInvoiceModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {isGstPurchase ? (
                    <button
                      type="submit"
                      onClick={(e) => handleSavePurchaseInvoice(e, 'gst')}
                      className="px-5 py-2.5 text-xs font-black rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 ring-2 ring-amber-500 shadow-amber-500/20 active:scale-95"
                    >
                      <FileText className="w-4 h-4 text-slate-950" />
                      <span>{editingPurchase ? 'Update GST Purchase Invoice' : 'Save GST Purchase Invoice'}</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      onClick={(e) => handleSavePurchaseInvoice(e, 'purchase_in')}
                      className="px-5 py-2.5 text-xs font-black rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-500 shadow-emerald-600/20 active:scale-95"
                    >
                      <ShoppingBag className="w-4 h-4 text-white" />
                      <span>{editingPurchase ? 'Update Purchase-In Entry' : 'Save Purchase-In Entry'}</span>
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Item Entry Modal */}
      {showItemModal && (
        <ItemEntryModal
          isOpen={showItemModal}
          onClose={() => setShowItemModal(false)}
          onSave={handleSaveItem}
          onSaveItem={handleSaveItem}
          editingItem={itemToEdit}
          itemToEdit={itemToEdit}
          itemIndex={editingItemIndex}
          isPurchase={true}
          isGstPurchase={isGstPurchase}
          defaultApplyGst={isGstPurchase}
        />
      )}
    </div>
  );
}
