import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { evaluateItemState, roundWeight, roundMoney } from '../utils/jewelleryMath';
import { X, Check, Edit3, RefreshCw, AlertTriangle, Sparkles } from 'lucide-react';

const PRESET_ITEMS = [
  '22K Antique Lakshmi Haran',
  '22K Solid Gold Bangles (Pair)',
  '22K Wedding Chain',
  '22K Diamond Ring',
  '18K Mens Designer Ring',
  '925 Silver Puja Set',
  '925 Silver Payal / Anklet',
  'Pt950 Platinum Couple Band'
];

export default function ItemEntryModal({ isOpen, onClose, editingItem, itemIndex, onSave }) {
  const { rates } = useApp();

  const getInitialState = () => {
    if (editingItem) return { ...editingItem };
    return {
      id: `item-${Date.now()}`,
      itemName: '22K Antique Lakshmi Haran',
      metal: 'Gold',
      purity: '22K',
      grossWeight: 10.0,
      netWeight: 10.0,
      wastagePct: 5.0,
      wastageGrams: 0.5,
      isManualWastage: false,
      effectiveWeight: 10.5,
      isManualEffective: false,
      ratePerGram: rates?.gold22k || 6830,
      metalValue: 71715,
      isManualMetalValue: false,
      makingType: 'per_gram', // 'per_gram' | 'flat'
      makingRate: 450,
      makingCharges: 4500,
      isManualMaking: false,
      stoneWeight: 0,
      stoneAmount: 0,
      itemTotal: 76215,
      isManualItemTotal: false
    };
  };

  const [form, setForm] = useState(getInitialState);
  const [showOverridePrompt, setShowOverridePrompt] = useState(null); // field name if asking user

  useEffect(() => {
    if (isOpen) {
      setForm(getInitialState());
    }
  }, [isOpen, editingItem]);

  // Sync rate when purity changes
  const handlePurityChange = (newPurity) => {
    let rate = rates.gold22k;
    let metal = 'Gold';
    if (newPurity === '24K') rate = rates.gold24k;
    else if (newPurity === '22K') rate = rates.gold22k;
    else if (newPurity === '18K') rate = rates.gold18k;
    else if (newPurity === '14K') rate = rates.gold14k;
    else if (newPurity === '999') { rate = rates.silver999; metal = 'Silver'; }
    else if (newPurity === '925') { rate = rates.silver925; metal = 'Silver'; }
    else if (newPurity === 'Pt950') { rate = rates.platinumPt950; metal = 'Platinum'; }

    const updated = {
      ...form,
      purity: newPurity,
      metal,
      ratePerGram: rate
    };
    setForm(evaluateItemState(updated));
  };

  // Upstream input change (Net Weight or Wastage %)
  const handleInputChange = (field, value) => {
    const numericValue = Number(value) || 0;
    const hasManualOverrides = form.isManualWastage || form.isManualEffective || form.isManualMetalValue;

    if (field === 'netWeight' && hasManualOverrides) {
      setShowOverridePrompt({ field, value: numericValue });
      return;
    }

    const updated = {
      ...form,
      [field]: value
    };
    setForm(evaluateItemState(updated));
  };

  // User manual field overrides
  const handleManualOverride = (field, val) => {
    const num = Number(val) || 0;
    let overrideKey = '';

    if (field === 'wastageGrams') overrideKey = 'isManualWastage';
    if (field === 'effectiveWeight') overrideKey = 'isManualEffective';
    if (field === 'metalValue') overrideKey = 'isManualMetalValue';
    if (field === 'makingCharges') overrideKey = 'isManualMaking';
    if (field === 'itemTotal') overrideKey = 'isManualItemTotal';

    const updated = {
      ...form,
      [field]: num,
      [overrideKey]: true
    };
    setForm(evaluateItemState(updated));
  };

  // Reset manual override back to auto calculation
  const resetOverride = (overrideKey) => {
    const updated = {
      ...form,
      [overrideKey]: false
    };
    setForm(evaluateItemState(updated));
  };

  const handleSave = () => {
    onSave(form);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-200 animate-in slide-in-from-bottom duration-200">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-amber-500/30 shrink-0">
          <div>
            <h3 className="font-bold text-base text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              {editingItem ? 'Edit Jewellery Item' : 'Add Jewellery Item'}
            </h3>
            <p className="text-xs text-slate-400">Jewellery math & instant live pricing</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          {/* Preset Quick Select */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Item Title</label>
            <input
              type="text"
              value={form.itemName}
              onChange={(e) => setForm({ ...form, itemName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
              placeholder="Enter jewellery item title"
            />
            <div className="flex gap-1.5 overflow-x-auto pt-2 pb-1 text-[11px]">
              {PRESET_ITEMS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setForm({ ...form, itemName: item })}
                  className="bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 px-2.5 py-1 rounded-lg shrink-0 font-medium border border-slate-200 transition-colors"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Metal & Purity Selector */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Purity Grade</label>
              <select
                value={form.purity}
                onChange={(e) => handlePurityChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white focus:ring-2 focus:ring-amber-500"
              >
                <option value="22K">22K Gold (Standard)</option>
                <option value="24K">24K Pure Gold</option>
                <option value="18K">18K Gold</option>
                <option value="14K">14K Gold</option>
                <option value="999">Silver 999 Fine</option>
                <option value="925">Silver 925 Sterling</option>
                <option value="Pt950">Platinum Pt950</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Metal Rate (₹/g)</label>
              <input
                type="number"
                value={form.ratePerGram}
                onChange={(e) => handleInputChange('ratePerGram', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-amber-50/50 text-amber-950 focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Weights Section */}
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Weight & Wastage Breakdown</h4>
            
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block">Gross Wt (g)</label>
                <input
                  type="number"
                  step="0.001"
                  value={form.grossWeight}
                  onChange={(e) => setForm({ ...form, grossWeight: e.target.value, netWeight: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold text-sm"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 block">Net Wt (g)</label>
                <input
                  type="number"
                  step="0.001"
                  value={form.netWeight}
                  onChange={(e) => handleInputChange('netWeight', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold text-sm text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 block">Wastage %</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.wastagePct}
                  onChange={(e) => handleInputChange('wastagePct', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold text-sm"
                />
              </div>
            </div>

            {/* Calculated Wastage Grams & Effective Weight with Manual Badges */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200">
              {/* Wastage Grams Input */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-600">Wastage (g)</label>
                  {form.isManualWastage ? (
                    <button
                      type="button"
                      onClick={() => resetOverride('isManualWastage')}
                      className="text-[10px] text-amber-700 bg-amber-100 font-extrabold px-1.5 py-0.5 rounded flex items-center gap-0.5"
                    >
                      <Edit3 className="w-2.5 h-2.5" /> ✏ Manual Override
                    </button>
                  ) : (
                    <span className="text-[10px] text-emerald-600 font-bold">Auto</span>
                  )}
                </div>
                <input
                  type="number"
                  step="0.001"
                  value={form.wastageGrams}
                  onChange={(e) => handleManualOverride('wastageGrams', e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border font-bold text-sm ${
                    form.isManualWastage ? 'border-amber-400 bg-amber-50 text-amber-950' : 'border-slate-300 bg-slate-100'
                  }`}
                />
              </div>

              {/* Effective Weight Input */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-600">Effective Wt (g)</label>
                  {form.isManualEffective ? (
                    <button
                      type="button"
                      onClick={() => resetOverride('isManualEffective')}
                      className="text-[10px] text-amber-700 bg-amber-100 font-extrabold px-1.5 py-0.5 rounded flex items-center gap-0.5"
                    >
                      <Edit3 className="w-2.5 h-2.5" /> ✏ Manual Override
                    </button>
                  ) : (
                    <span className="text-[10px] text-emerald-600 font-bold">Auto</span>
                  )}
                </div>
                <input
                  type="number"
                  step="0.001"
                  value={form.effectiveWeight}
                  onChange={(e) => handleManualOverride('effectiveWeight', e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border font-bold text-sm ${
                    form.isManualEffective ? 'border-amber-400 bg-amber-50 text-amber-950' : 'border-slate-300 bg-slate-100'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Metal Value & Making Charges Section */}
          <div className="grid grid-cols-2 gap-3">
            {/* Metal Value */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Metal Value (₹)</label>
                {form.isManualMetalValue ? (
                  <button
                    type="button"
                    onClick={() => resetOverride('isManualMetalValue')}
                    className="text-[10px] text-amber-700 bg-amber-100 font-extrabold px-1.5 py-0.5 rounded"
                  >
                    ✏ Manual
                  </button>
                ) : null}
              </div>
              <input
                type="number"
                value={form.metalValue}
                onChange={(e) => handleManualOverride('metalValue', e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border font-extrabold text-sm ${
                  form.isManualMetalValue ? 'border-amber-400 bg-amber-50' : 'border-slate-300 bg-slate-50'
                }`}
              />
            </div>

            {/* Making Charges */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Making Charges (₹)</label>
                <div className="flex gap-1 text-[10px]">
                  <button
                    type="button"
                    onClick={() => handleInputChange('makingType', 'per_gram')}
                    className={`px-1.5 py-0.5 rounded font-bold ${
                      form.makingType === 'per_gram' ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    /g
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInputChange('makingType', 'flat')}
                    className={`px-1.5 py-0.5 rounded font-bold ${
                      form.makingType === 'flat' ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    Flat
                  </button>
                </div>
              </div>
              <div className="flex gap-1">
                <input
                  type="number"
                  placeholder={form.makingType === 'per_gram' ? 'Rate/g' : 'Flat ₹'}
                  value={form.makingRate}
                  onChange={(e) => handleInputChange('makingRate', e.target.value)}
                  className="w-full px-2 py-2 rounded-xl border border-slate-300 font-bold text-sm"
                />
              </div>
            </div>
          </div>

          {/* Stone Charges */}
          <div className="grid grid-cols-2 gap-3 bg-amber-50/40 p-3 rounded-2xl border border-amber-200/50">
            <div>
              <label className="text-xs font-bold text-amber-900 block mb-0.5">Stone Wt (cts/g)</label>
              <input
                type="number"
                step="0.01"
                value={form.stoneWeight}
                onChange={(e) => handleInputChange('stoneWeight', e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-amber-300 font-bold text-sm bg-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-amber-900 block mb-0.5">Stone Cost (₹)</label>
              <input
                type="number"
                value={form.stoneAmount}
                onChange={(e) => handleInputChange('stoneAmount', e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-amber-300 font-bold text-sm bg-white"
              />
            </div>
          </div>

          {/* Item Final Total */}
          <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between">
            <div>
              <p className="text-xs text-amber-400 font-bold">Computed Item Subtotal</p>
              <p className="text-[10px] text-slate-400">Metal + Making + Stone</p>
            </div>
            <div className="text-right">
              <span className="text-xl font-extrabold text-white">₹{form.itemTotal?.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl font-bold text-slate-700 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl font-bold text-sm shadow-md shadow-amber-500/20 flex items-center justify-center gap-1.5 transition-transform active:scale-98"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            Save Purchase Item to Bill
          </button>
        </div>
      </div>

      {/* Manual Override Confirmation Dialog */}
      {showOverridePrompt && (
        <div className="absolute inset-0 bg-slate-950/80 z-60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-xs w-full space-y-3 text-center border border-amber-400 shadow-2xl">
            <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
            <h4 className="font-extrabold text-slate-900 text-sm">Manual Overrides Active!</h4>
            <p className="text-xs text-slate-600">
              You changed Net Weight to <span className="font-bold">{showOverridePrompt.value}g</span>. Do you want to keep your manual values or recalculate automatically?
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const updated = {
                    ...form,
                    netWeight: showOverridePrompt.value,
                    isManualWastage: false,
                    isManualEffective: false,
                    isManualMetalValue: false
                  };
                  setForm(evaluateItemState(updated));
                  setShowOverridePrompt(null);
                }}
                className="flex-1 py-2 bg-amber-500 text-slate-950 rounded-xl font-bold text-xs"
              >
                Recalculate
              </button>
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({ ...prev, netWeight: showOverridePrompt.value }));
                  setShowOverridePrompt(null);
                }}
                className="flex-1 py-2 bg-slate-200 text-slate-800 rounded-xl font-bold text-xs"
              >
                Keep Manual
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
