import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { evaluateOldGoldItem, calculateOldGoldSummary, cleanNumberString, limitDecimalPlaces } from '../utils/jewelleryMath';
import { X, Check, Scale, Plus, Trash2, Edit3, Sparkles } from 'lucide-react';

const PURITY_OPTIONS = [
  { label: '24K (99.9%)', key: '24K', ratio: 0.999 },
  { label: '22K (91.6%)', key: '22K', ratio: 0.916 },
  { label: '18K (75.0%)', key: '18K', ratio: 0.750 },
  { label: '14K (58.5%)', key: '14K', ratio: 0.585 },
  { label: 'Custom Touch %', key: 'CUSTOM', ratio: 0.916 }
];

export default function OldGoldModal({ isOpen, onClose }) {
  const { activeInvoice, updateOldGold, rates } = useApp();
  const [items, setItems] = useState([]);

  // Helper to resolve buyback rate based on metal, purity, and live rates
  const getSuggestedRate = (metalType, purityLabel, customTouchPct = 91.6) => {
    if (metalType === 'Silver') {
      return purityLabel.includes('92.5') ? (rates.silver925 || 85) : (rates.silver999 || 92);
    }
    const base24k = rates.gold24k || 7400;
    if (purityLabel.includes('24K')) return base24k;
    if (purityLabel.includes('22K')) return rates.gold22k || Math.round(base24k * 0.916);
    if (purityLabel.includes('18K')) return rates.gold18k || Math.round(base24k * 0.75);
    if (purityLabel.includes('14K')) return Math.round(base24k * 0.585);
    return Math.round(base24k * ((Number(customTouchPct) || 91.6) / 100));
  };

  // Helper to create a new empty trade-in item
  const createNewItem = (index = 0) => {
    const rate = getSuggestedRate('Gold', '22K (91.6%)');
    const raw = {
      id: `og-${Date.now()}-${index}`,
      articleName: `Old Gold Item ${index + 1}`,
      metalType: 'Gold',
      purity: '22K (91.6%)',
      customTouchPct: '91.6',
      grossWeight: '',
      stoneDeduction: '',
      netWeight: 0,
      isManualNetWeight: false,
      buybackRate: rate.toString(),
      isManualRate: false,
      meltingLossPct: '2.0',
      itemTotal: 0,
      isManualItemTotal: false
    };
    return evaluateOldGoldItem(raw);
  };

  useEffect(() => {
    if (isOpen) {
      if (Array.isArray(activeInvoice.oldGold?.items) && activeInvoice.oldGold.items.length > 0) {
        setItems(activeInvoice.oldGold.items.map((i) => evaluateOldGoldItem(i)));
      } else {
        setItems([createNewItem(0)]);
      }
    }
  }, [isOpen, activeInvoice.oldGold, rates]);

  // Update a specific field for an item card (cleaning prefix zeros & capping decimal precision)
  const handleItemChange = (index, field, rawValue) => {
    const isWeight = ['grossWeight', 'stoneDeduction', 'netWeight', 'refinedWeight'].includes(field);
    const maxDec = isWeight ? 3 : 2;
    const value = (field === 'articleName' || field === 'metalType' || field === 'purity')
      ? rawValue
      : limitDecimalPlaces(rawValue, maxDec);

    setItems((prevItems) => {
      const next = [...prevItems];
      const target = { ...next[index], [field]: value };

      if (field === 'netWeight') {
        target.isManualNetWeight = true;
      }
      if (field === 'itemTotal') {
        target.isManualItemTotal = true;
      }
      if (field === 'buybackRate') {
        target.isManualRate = true;
      }

      if (field === 'metalType' || field === 'purity' || field === 'customTouchPct') {
        if (!target.isManualRate) {
          const suggested = getSuggestedRate(
            field === 'metalType' ? value : target.metalType,
            field === 'purity' ? value : target.purity,
            field === 'customTouchPct' ? value : target.customTouchPct
          );
          target.buybackRate = suggested.toString();
        }
      }

      next[index] = evaluateOldGoldItem(target);
      return next;
    });
  };

  const handleResetOverride = (index, fieldToReset) => {
    setItems((prevItems) => {
      const next = [...prevItems];
      const target = { ...next[index] };
      if (fieldToReset === 'netWeight') {
        target.isManualNetWeight = false;
      }
      if (fieldToReset === 'itemTotal') {
        target.isManualItemTotal = false;
      }
      next[index] = evaluateOldGoldItem(target);
      return next;
    });
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, createNewItem(prev.length)]);
  };

  const handleRemoveItem = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    const evaluatedItems = items.map((i) => evaluateOldGoldItem(i));
    updateOldGold({ items: evaluatedItems });
    onClose();
  };

  const handleClear = () => {
    updateOldGold({ items: [] });
    onClose();
  };

  const summary = calculateOldGoldSummary(items);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white text-slate-900 w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden border border-slate-200 animate-in slide-in-from-bottom duration-200">
        
        {/* Modal Header */}
        <div className="bg-slate-900 px-5 py-4 flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-amber-400 tracking-wide">
                Section 3: Old Jewellery Trade-In
              </h3>
              <p className="text-xs text-slate-400">Scrap valuation & multi-item credit calculator</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[65vh] bg-slate-100/50">
          
          {items.map((item, idx) => (
            <div
              key={item.id || idx}
              className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3.5 relative shadow-sm"
            >
              {/* Card Header: Item Title & Remove Button */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-xs font-extrabold flex items-center justify-center shadow-sm">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                    Trade-In Item #{idx + 1}
                  </span>
                </div>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="text-xs text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-lg flex items-center gap-1 font-bold transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>

              {/* Row 1: Article Name & Metal Type Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Article Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Old Gold Bangle"
                    value={item.articleName}
                    onChange={(e) => handleItemChange(idx, 'articleName', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Metal Type
                  </label>
                  <div className="flex bg-slate-200/70 p-1 rounded-xl border border-slate-300">
                    <button
                      type="button"
                      onClick={() => handleItemChange(idx, 'metalType', 'Gold')}
                      className={`flex-1 py-1 rounded-lg text-xs font-extrabold transition-all ${
                        item.metalType === 'Gold'
                          ? 'bg-amber-500 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Gold
                    </button>
                    <button
                      type="button"
                      onClick={() => handleItemChange(idx, 'metalType', 'Silver')}
                      className={`flex-1 py-1 rounded-lg text-xs font-extrabold transition-all ${
                        item.metalType === 'Silver'
                          ? 'bg-slate-700 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Silver
                    </button>
                  </div>
                </div>
              </div>

              {/* Row 2: Purity Dropdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Purity / Karat
                  </label>
                  <select
                    value={item.purity}
                    onChange={(e) => handleItemChange(idx, 'purity', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {PURITY_OPTIONS.map((opt) => (
                      <option key={opt.label} value={opt.label}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {item.purity === 'Custom Touch %' ? (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                      Custom Touch %
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 91.6"
                      value={item.customTouchPct}
                      onChange={(e) => handleItemChange(idx, 'customTouchPct', e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                      Buyback Rate (₹/g)
                    </label>
                    <input
                      type="number"
                      placeholder="6400"
                      value={item.buybackRate}
                      onChange={(e) => handleItemChange(idx, 'buybackRate', e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                )}
              </div>

              {item.purity === 'Custom Touch %' && (
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Buyback Rate (₹/g)
                  </label>
                  <input
                    type="number"
                    placeholder="6400"
                    value={item.buybackRate}
                    onChange={(e) => handleItemChange(idx, 'buybackRate', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              )}

              {/* Row 3: Gross Weight, Stone Deduction, Net Weight */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Gross Wt (g)
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    placeholder="10.50"
                    value={item.grossWeight}
                    onChange={(e) => handleItemChange(idx, 'grossWeight', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Stone/Dirt (g)
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    placeholder="0.50"
                    value={item.stoneDeduction}
                    onChange={(e) => handleItemChange(idx, 'stoneDeduction', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-slate-700">Net Wt (g)</label>
                    {item.isManualNetWeight && (
                      <button
                        type="button"
                        onClick={() => handleResetOverride(idx, 'netWeight')}
                        className="text-[9px] text-amber-700 hover:underline font-bold"
                        title="Reset to Auto (Gross - Stone)"
                      >
                        ↺ Auto
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    step="0.001"
                    placeholder="10.00"
                    value={item.netWeight}
                    onChange={(e) => handleItemChange(idx, 'netWeight', e.target.value)}
                    className={`w-full px-3 py-2 bg-white border rounded-xl text-xs font-extrabold ${
                      item.isManualNetWeight
                        ? 'border-amber-500 text-amber-900 bg-amber-50/50'
                        : 'border-slate-300 text-slate-900'
                    } focus:outline-none focus:ring-2 focus:ring-amber-500`}
                  />
                </div>
              </div>

              {/* Row 4: Melting Loss % & Item Total Value (₹) Card */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Melting / Wastage Loss (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="2.0"
                    value={item.meltingLossPct}
                    onChange={(e) => handleItemChange(idx, 'meltingLossPct', e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Card Total */}
                <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-amber-950">
                      Item Total Value (₹)
                    </label>
                    {item.isManualItemTotal ? (
                      <button
                        type="button"
                        onClick={() => handleResetOverride(idx, 'itemTotal')}
                        className="text-[9px] text-amber-800 hover:underline font-extrabold flex items-center gap-0.5"
                      >
                        <Edit3 className="w-2.5 h-2.5" /> Reset Auto
                      </button>
                    ) : (
                      <span className="text-[9px] text-amber-800 font-bold">Auto Formula</span>
                    )}
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-amber-950">₹</span>
                    <input
                      type="number"
                      placeholder="0"
                      value={item.itemTotal}
                      onChange={(e) => handleItemChange(idx, 'itemTotal', e.target.value)}
                      className={`w-full pl-7 pr-3 py-2 bg-white border rounded-xl text-base font-extrabold ${
                        item.isManualItemTotal
                          ? 'border-amber-500 text-amber-950 bg-amber-100/40'
                          : 'border-amber-300 text-amber-950'
                      } focus:outline-none focus:ring-2 focus:ring-amber-500`}
                    />
                  </div>
                </div>
              </div>

            </div>
          ))}

          {/* Add Old Item Button */}
          <button
            type="button"
            onClick={handleAddItem}
            className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm active:scale-98 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            + Add Old Item
          </button>
        </div>

        {/* Section 3 Summary Card Container */}
        <div className="p-4 bg-white border-t border-slate-200 space-y-3">
          <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 flex items-center justify-between text-amber-950 shadow-sm">
            <div>
              <p className="text-xs uppercase font-extrabold tracking-wider text-amber-950 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Section 3 Total Trade-In Summary
              </p>
              <p className="text-xs text-amber-900 mt-0.5 font-medium">
                {summary.itemsCount} Item(s) • Net Wt: <span className="font-bold text-amber-950">{summary.totalNetWeight}g</span> (Gross: {summary.totalGrossWeight}g)
              </p>
            </div>

            <div className="text-right">
              <p className="text-[10px] text-amber-800 font-semibold uppercase">Total Deductible Credit</p>
              <p className="text-xl font-extrabold text-amber-950">
                - ₹{summary.totalTradeInCredit.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClear}
              className="py-3 px-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl font-bold text-xs hover:bg-rose-100 transition-colors"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl font-bold text-xs shadow-md shadow-amber-500/20 flex items-center justify-center gap-1.5 transition-transform active:scale-98"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              Save Trade-In Item
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
