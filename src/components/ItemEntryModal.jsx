import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { evaluateItemState, getMetalGstRate, roundWeight, roundMoney, cleanNumberString, limitDecimalPlaces, formatCurrency } from '../utils/jewelleryMath';
import { X, Check, Edit3, RefreshCw, AlertTriangle, Sparkles, Hammer, Gem, Scale } from 'lucide-react';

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

export default function ItemEntryModal({ isOpen, onClose, editingItem, itemToEdit, itemIndex, onSave, onSaveItem, isPurchase = false, isGstPurchase, defaultApplyGst = true }) {
  const { rates, categories, activeInvoice } = useApp();

  const targetItem = editingItem || itemToEdit;

  const getInitialState = useCallback(() => {
    const isEditingDoc = Boolean(activeInvoice?.isEditingExisting);
    const isDocNonGst = isGstPurchase === false || (isEditingDoc && activeInvoice?.invoiceOverrides?.applyGst === false);
    const docGstEnabled = !isDocNonGst && (defaultApplyGst !== false);

    if (targetItem) {
      const merged = {
        ...targetItem,
        grossWeight: targetItem.grossWeight ?? targetItem.weight ?? '',
        netWeight: targetItem.netWeight ?? targetItem.weight ?? '',
        // BUG FIX: Use || instead of ?? so a stored ratePerGram of 0 correctly
        // falls back to the live master rate rather than saving a zero price.
        ratePerGram: targetItem.ratePerGram || targetItem.rate || rates?.gold22k || 6830,
        jewelDetails: targetItem.jewelDetails || '',
        categoryCode: targetItem.categoryCode || 'G',
        categoryName: targetItem.categoryName || targetItem.category || 'Gold ornament',
        purity: targetItem.purity || '22K',
        metal: targetItem.metal || 'Gold',
        applyGst: isGstPurchase === false ? false : (targetItem.applyGst !== false && docGstEnabled),
        gstRate: isGstPurchase === false ? 0 : (targetItem.gstRate || 0)
      };
      return evaluateItemState(merged, rates);
    }

    const isInvoiceGstEnabled = docGstEnabled;
    const initialMetal = 'Gold';
    const metalGst = isInvoiceGstEnabled ? getMetalGstRate(initialMetal, rates) : 0;

    const makingType = rates?.makingType || 'per_gram';
    const wastageType = rates?.wastageType || 'percentage';
    const stoneUnit = rates?.stoneUnit || 'per_carat';

    // BUG FIX: Pre-fill wastage and making defaults from master rates.
    // wastagePct/wastageGrams and makingRate were all initialized to '' (empty),
    // so the fields always showed 0 on new items even when the shop had defaults set.
    const defaultWastagePct = Number(rates?.wastagePct) || 0;
    const defaultWastageGrams = Number(rates?.wastageGrams) || 0;
    const defaultMakingRate = makingType === 'per_gram'
      ? (Number(rates?.makingRatePerGram) || 0)
      : makingType === 'percentage'
        ? (Number(rates?.makingPct) || 0)
        : 0;

    // Find default Gold Category (G - Gold ornament)
    const defaultGoldCat = (categories || []).find((c) => c.code === 'G' && c.metal !== 'Silver') || 
                           (categories || []).find((c) => c.metal !== 'Silver') || 
                           { code: 'G', name: 'Gold ornament' };

    const initialCatCode = defaultGoldCat.code || 'G';
    const initialCatName = defaultGoldCat.name || 'Gold ornament';
    const initialCatStr = `${initialCatName} (${initialCatCode})`;

    const baseState = {
      id: `item-${Date.now()}`,
      categoryCode: initialCatCode,
      categoryName: initialCatName,
      jewelDetails: '',
      itemName: initialCatStr,
      metal: initialMetal,
      purity: '22K',
      grossWeight: '',
      netWeight: '',
      wastageType,
      wastagePct: defaultWastagePct,
      wastageGrams: defaultWastageGrams,
      isManualWastage: false,
      effectiveWeight: 0,
      isManualEffective: false,
      ratePerGram: Number(rates?.gold22k) || 6830,
      metalValue: 0,
      isManualMetalValue: false,
      makingType,
      makingRate: defaultMakingRate,
      makingCharges: 0,
      isManualMaking: false,
      stoneWeight: '',
      stoneRate: rates?.stoneRate ? Number(rates.stoneRate) : '',
      stoneUnit,
      stoneAmount: 0,
      isManualStone: false,
      applyGst: isInvoiceGstEnabled,
      gstRate: isInvoiceGstEnabled ? metalGst : 0,
      itemTotal: 0,
      isManualItemTotal: false
    };

    return evaluateItemState(baseState, rates);
  }, [rates, categories, targetItem, activeInvoice, isGstPurchase, defaultApplyGst]);

  const [form, setForm] = useState(getInitialState);
  const [showOverridePrompt, setShowOverridePrompt] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setForm(getInitialState());
    }
  }, [isOpen, getInitialState]);

  // Sync rate and auto-switch category & GST rate when purity changes
  const handlePurityChange = (newPurity) => {
    // BUG FIX: Guard every rate lookup with a fallback — if a rate field is 0 or
    // missing in master data, fall through to the next sensible default.
    let rate = rates.gold22k || 0;
    let metal = 'Gold';
    if (newPurity === '24K')   { rate = rates.gold24k || rates.gold22k || 0; metal = 'Gold'; }
    else if (newPurity === '22K') { rate = rates.gold22k || 0; metal = 'Gold'; }
    else if (newPurity === '18K') { rate = rates.gold18k || rates.gold22k || 0; metal = 'Gold'; }
    else if (newPurity === '14K') { rate = rates.gold14k || rates.gold18k || rates.gold22k || 0; metal = 'Gold'; }
    else if (newPurity === '999') { rate = rates.silver999 || 0; metal = 'Silver'; }
    else if (newPurity === '925') { rate = rates.silver925 || rates.silver999 || 0; metal = 'Silver'; }
    else if (newPurity === 'Pt950') { rate = rates.platinumPt950 || 0; metal = 'Platinum'; }

    // BUG FIX: Auto-select category based on metal type with Platinum branch added.
    // Previously Platinum fell into the Gold branch, mixing categories.
    let matchedCat;
    if (metal === 'Silver') {
      matchedCat = (categories || []).find((c) => c.code === 'S' && c.metal === 'Silver') ||
                   (categories || []).find((c) => c.code === 'SI' && c.metal === 'Silver') ||
                   (categories || []).find((c) => c.metal === 'Silver') ||
                   { code: 'S', name: 'Silver item', metal: 'Silver' };
    } else if (metal === 'Platinum') {
      matchedCat = (categories || []).find((c) => c.metal === 'Platinum') ||
                   (categories || []).find((c) => c.code === 'PT') ||
                   (categories || []).find((c) => c.metal !== 'Silver') ||
                   { code: 'PT', name: 'Platinum item', metal: 'Platinum' };
    } else {
      // Gold
      matchedCat = (categories || []).find((c) => c.code === 'G' && c.metal !== 'Silver') ||
                   (categories || []).find((c) => c.metal !== 'Silver' && c.metal !== 'Platinum') ||
                   (categories || []).find((c) => c.metal !== 'Silver') ||
                   { code: 'G', name: 'Gold ornament', metal: 'Gold' };
    }

    const catCode = matchedCat.code || '';
    const catName = matchedCat.name || '';
    const catStr = catName ? (catCode ? `${catName} (${catCode})` : catName) : '';
    const details = form.jewelDetails || '';
    const fullTitle = details.trim() ? (catStr ? `${catStr} - ${details.trim()}` : details.trim()) : catStr;
    const metalGst = getMetalGstRate(metal, rates);

    const updated = {
      ...form,
      purity: newPurity,
      metal,
      ratePerGram: rate,
      categoryCode: catCode,
      categoryName: catName,
      itemName: fullTitle,
      applyGst: isGstPurchase === false ? false : (form.applyGst !== false),
      gstRate: isGstPurchase === false ? 0 : (form.applyGst !== false ? metalGst : 0)
    };
    setForm(evaluateItemState(updated, rates));
  };

  // Switch making charge mode (/g vs % vs Flat)
  const handleMakingTypeChange = (newType) => {
    let defaultRate = form.makingRate;
    if (defaultRate === '' || defaultRate === undefined || defaultRate === null) {
      if (newType === 'per_gram') {
        defaultRate = Number(rates?.makingRatePerGram) || 0;
      } else if (newType === 'percentage') {
        defaultRate = Number(rates?.makingPct) || 0;
      }
    }

    const updated = {
      ...form,
      makingType: newType,
      makingRate: defaultRate,
      isManualMaking: false
    };
    setForm(evaluateItemState(updated, rates));
  };

  // Switch wastage calculation mode (% vs /g)
  const handleWastageTypeChange = (newType) => {
    const updated = {
      ...form,
      wastageType: newType,
      isManualWastage: false,
      wastageGrams: (form.wastageGrams !== '' && form.wastageGrams !== undefined) ? form.wastageGrams : (Number(rates?.wastageGrams) || 0),
      wastagePct: (form.wastagePct !== '' && form.wastagePct !== undefined) ? form.wastagePct : (Number(rates?.wastagePct) || 0)
    };
    setForm(evaluateItemState(updated, rates));
  };

  // Upstream input change (cleaning prefix zeros & capping decimal precision: 3 for weights, 2 for rates/amounts)
  const handleInputChange = (field, value) => {
    const isWeight = ['grossWeight', 'netWeight', 'stoneWeight', 'wastageGrams', 'effectiveWeight', 'weight'].includes(field);
    const maxDec = isWeight ? 3 : 2;
    const cleanStr = limitDecimalPlaces(value, maxDec);
    const numericValue = cleanStr === '' ? '' : (cleanStr.endsWith('.') ? cleanStr : (isNaN(Number(cleanStr)) ? cleanStr : Number(cleanStr)));
    const hasManualOverrides = form.isManualWastage || form.isManualEffective || form.isManualMetalValue;

    if (field === 'netWeight' && hasManualOverrides) {
      setShowOverridePrompt({ field, value: numericValue });
      return;
    }

    const updated = {
      ...form,
      [field]: numericValue
    };

    if (field === 'stoneWeight' || field === 'stoneRate') {
      updated.isManualStone = false;
    }

    setForm(evaluateItemState(updated, rates));
  };

  // User manual field overrides (cleaning prefix zeros & capping decimal precision)
  const handleManualOverride = (field, val) => {
    const isWeight = ['wastageGrams', 'effectiveWeight'].includes(field);
    const maxDec = isWeight ? 3 : 2;
    const cleanStr = limitDecimalPlaces(val, maxDec);
    const num = cleanStr === '' ? '' : (cleanStr.endsWith('.') ? cleanStr : (isNaN(Number(cleanStr)) ? cleanStr : Number(cleanStr)));
    let overrideKey = '';

    if (field === 'wastageGrams') overrideKey = 'isManualWastage';
    if (field === 'effectiveWeight') overrideKey = 'isManualEffective';
    if (field === 'metalValue') overrideKey = 'isManualMetalValue';
    if (field === 'makingCharges') overrideKey = 'isManualMaking';
    if (field === 'stoneAmount') overrideKey = 'isManualStone';
    if (field === 'itemTotal') overrideKey = 'isManualItemTotal';

    const updated = {
      ...form,
      [field]: num,
      ...(overrideKey ? { [overrideKey]: true } : {})
    };
    setForm(evaluateItemState(updated, rates));
  };

  // Reset manual override back to auto calculation
  const resetOverride = (overrideKey) => {
    const updated = {
      ...form,
      [overrideKey]: false
    };
    setForm(evaluateItemState(updated, rates));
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
            <p className="text-xs text-slate-400">Jewellery math & instant rate settings application</p>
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
          {/* Frozen GST Notice Banner when editing an existing saved document */}
          {activeInvoice?.isEditingExisting && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between shadow-xs">
              <span className="flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>Editing item in saved document: <strong className="text-amber-950">{activeInvoice.invoiceNo}</strong></span>
              </span>
              <span className="text-[10px] bg-amber-200/80 text-amber-950 px-2 py-0.5 rounded font-extrabold shrink-0 border border-amber-300">
                🔒 GST Frozen ({activeInvoice.invoiceOverrides?.applyGst !== false ? 'GST Active' : 'No GST'})
              </span>
            </div>
          )}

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

          {/* Category & Details Select */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Category
              </label>
              <select
                value={form.categoryCode || ''}
                onChange={(e) => {
                  const selCode = e.target.value;
                  const matched = (categories || []).find((c) => c.code === selCode);
                  const catName = matched ? matched.name : '';
                  const catStr = catName ? (selCode ? `${catName} (${selCode})` : catName) : '';
                  const details = form.jewelDetails || '';
                  const fullTitle = details.trim() ? (catStr ? `${catStr} - ${details.trim()}` : details.trim()) : catStr;
                  setForm((prev) => ({
                    ...prev,
                    categoryCode: selCode,
                    categoryName: catName,
                    itemName: fullTitle
                  }));
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white focus:ring-2 focus:ring-amber-500"
              >
                <option value="">-- Select Category --</option>
                {(categories || [])
                  .filter((c) => {
                    // BUG FIX: Improved category filtering with 3-way branch.
                    // Previously only Silver vs non-Silver was checked, which mixed
                    // Gold and Platinum categories together, and failed when categories
                    // didn't have the `metal` field set.
                    const isSilver = form.purity === '999' || form.purity === '925' || form.metal === 'Silver';
                    const isPlatinum = form.purity === 'Pt950' || form.metal === 'Platinum';
                    if (isSilver) return c.metal === 'Silver';
                    if (isPlatinum) {
                      // Show Platinum-specific categories; fall back to all non-Silver if none exist
                      const hasPlatCats = (categories || []).some((cat) => cat.metal === 'Platinum');
                      return hasPlatCats ? c.metal === 'Platinum' : c.metal !== 'Silver';
                    }
                    // Gold: exclude Silver and Platinum-specific categories
                    return c.metal !== 'Silver' && c.metal !== 'Platinum';
                  })
                  .map((cat, idx) => (
                    <option key={cat.code} value={cat.code}>
                      {idx + 1}. {cat.code} - {cat.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Jewel Details / Spec <span className="text-rose-600 font-extrabold">*</span>
              </label>
              <input
                type="text"
                value={form.jewelDetails || ''}
                onChange={(e) => {
                  const details = e.target.value;
                  const catCode = form.categoryCode || '';
                  const catName = form.categoryName || '';
                  const catStr = catName ? (catCode ? `${catName} (${catCode})` : catName) : '';
                  const fullTitle = details.trim() ? (catStr ? `${catStr} - ${details.trim()}` : details.trim()) : catStr;
                  setForm((prev) => ({
                    ...prev,
                    jewelDetails: details,
                    itemName: fullTitle
                  }));
                }}
                className={`w-full px-3 py-2 rounded-xl border text-sm font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none transition-colors ${
                  !form.jewelDetails?.trim() ? 'border-rose-300 bg-rose-50/10' : 'border-slate-300 bg-white'
                }`}
                placeholder="e.g. Antique Haran"
                required
              />
            </div>
          </div>

          {/* Weights, Wastage & Making Charge Section (All Inputs) */}
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-1.5">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Scale className="w-3.5 h-3.5 text-amber-600" />
                Weight, Wastage &amp; Making Charge Breakdown
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* 1. Gross Wt Input */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Gross Wt (g)</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.001"
                    placeholder="0.000"
                    value={form.grossWeight}
                    onChange={(e) => {
                      const cleanStr = cleanNumberString(e.target.value);
                      const num = cleanStr === '' ? '' : (isNaN(Number(cleanStr)) ? cleanStr : Number(cleanStr));
                      const updated = { ...form, grossWeight: num, netWeight: num };
                      setForm(evaluateItemState(updated, rates));
                    }}
                    className="w-full pl-3 pr-8 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
                  />
                  <span className="absolute right-3 top-2 text-xs font-extrabold text-slate-400">g</span>
                </div>
                {Number(form.stoneWeight) > 0 && (
                  <p className="text-[10px] text-slate-500 font-semibold mt-1">
                    Net Wt: <span className="font-bold text-slate-800">{form.netWeight}g</span> (-{form.stoneWeight}g stone)
                  </p>
                )}
              </div>

              {/* 2. Wastage Input */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    {form.wastageType === 'percentage' ? 'Wastage (%)' : 'Wastage Rate (₹/g)'}
                  </label>
                  <div className="flex gap-1 text-[10px]">
                    <button
                      type="button"
                      onClick={() => handleWastageTypeChange('percentage')}
                      className={`px-1.5 py-0.5 rounded font-bold transition-colors ${
                        form.wastageType === 'percentage'
                          ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      onClick={() => handleWastageTypeChange('per_gram')}
                      className={`px-1.5 py-0.5 rounded font-bold transition-colors ${
                        form.wastageType === 'per_gram'
                          ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      /g
                    </button>
                  </div>
                </div>

                <div className="relative">
                  {form.wastageType === 'percentage' ? (
                    <input
                      type="number"
                      step="0.1"
                      placeholder="0.0%"
                      value={form.wastagePct}
                      onChange={(e) => handleInputChange('wastagePct', e.target.value)}
                      className="w-full pl-3 pr-10 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
                    />
                  ) : (
                    <input
                      type="number"
                      step="1"
                      placeholder="Rate/g (₹)"
                      value={form.wastageGrams}
                      onChange={(e) => handleInputChange('wastageGrams', e.target.value)}
                      className="w-full pl-3 pr-12 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
                    />
                  )}
                  <span className="absolute right-3 top-2 text-xs font-extrabold text-amber-600">
                    {form.wastageType === 'percentage' ? '%' : '₹/g'}
                  </span>
                </div>

                <p className="text-[10px] text-slate-500 font-medium pt-0.5">
                  = <span className="font-bold text-slate-800">+{roundWeight(Number(form.netWeight) > 0 ? (form.wastageType === 'percentage' ? ((Number(form.netWeight) * Number(form.wastagePct)) / 100) : (Number(form.ratePerGram) > 0 ? ((Number(form.wastageGrams) / Number(form.ratePerGram)) * Number(form.netWeight)) : 0)) : 0)}g</span>
                  {form.wastageType === 'percentage'
                    ? ` (${form.wastagePct}% × ${form.netWeight || 0}g)`
                    : ` (₹${form.wastageGrams || 0}/g)`}
                </p>
              </div>

              {/* 3. Making Charges Input */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    {form.makingType === 'percentage'
                      ? 'Making Charge (%)'
                      : (form.makingType === 'flat' ? 'Making Charge (Flat ₹)' : 'Making Charge (₹/g)')}
                  </label>
                  <div className="flex gap-1 text-[10px]">
                    <button
                      type="button"
                      onClick={() => handleMakingTypeChange('per_gram')}
                      className={`px-1.5 py-0.5 rounded font-bold transition-colors ${
                        form.makingType === 'per_gram' ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      /g
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMakingTypeChange('percentage')}
                      className={`px-1.5 py-0.5 rounded font-bold transition-colors ${
                        form.makingType === 'percentage' ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMakingTypeChange('flat')}
                      className={`px-1.5 py-0.5 rounded font-bold transition-colors ${
                        form.makingType === 'flat' ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      Flat
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="number"
                    step={form.makingType === 'percentage' ? '0.1' : '1'}
                    placeholder={
                      form.makingType === 'per_gram' ? 'Rate/g (₹)' : (form.makingType === 'percentage' ? 'Percentage %' : 'Flat Amount ₹')
                    }
                    value={form.makingRate}
                    onChange={(e) => handleInputChange('makingRate', e.target.value)}
                    className="w-full pl-3 pr-12 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
                  />
                  <span className="absolute right-3 top-2 text-xs font-extrabold text-amber-600">
                    {form.makingType === 'percentage' ? '%' : (form.makingType === 'flat' ? '₹' : '₹/g')}
                  </span>
                </div>

                <p className="text-[10px] text-slate-500 font-medium pt-0.5">
                  = <span className="font-bold text-slate-800">{formatCurrency(form.makingCharges)}</span>
                  {form.makingType === 'percentage' ? ` (${form.makingRate}% of metal value)` : (form.makingType === 'per_gram' ? ` (${formatCurrency(form.makingRate)} × ${form.netWeight || 0}g)` : ' (flat)')}
                </p>
              </div>
            </div>
          </div>

          {/* Effective Weight & Metal Value Section (Calculated Outputs) */}
          <div className="grid grid-cols-2 gap-3">
            {/* Effective Wt (g) - Left Column */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Effective Wt (g)</label>
                {form.isManualEffective ? (
                  <button
                    type="button"
                    onClick={() => resetOverride('isManualEffective')}
                    className="text-[10px] text-amber-700 bg-amber-100 font-extrabold px-1.5 py-0.5 rounded"
                  >
                    ✏ Manual
                  </button>
                ) : (
                  <span className="text-[10px] text-emerald-600 font-bold">Auto</span>
                )}
              </div>

              <div className="relative">
                <input
                  type="number"
                  step="0.001"
                  value={form.effectiveWeight}
                  onChange={(e) => handleManualOverride('effectiveWeight', e.target.value)}
                  className={`w-full pl-3 pr-8 py-2 rounded-xl border font-extrabold text-sm ${
                    form.isManualEffective ? 'border-amber-400 bg-amber-50 text-amber-950' : 'border-slate-300 bg-slate-100 text-slate-900'
                  }`}
                />
                <span className="absolute right-3 top-2 text-xs font-extrabold text-amber-600">g</span>
              </div>

              <p className="text-[10px] text-slate-500 font-medium pt-0.5">
                = Net Wt + Wastage
              </p>
            </div>

            {/* Metal Value (₹) - Right Column */}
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

              <div className="relative">
                <input
                  type="number"
                  value={form.metalValue}
                  onChange={(e) => handleManualOverride('metalValue', e.target.value)}
                  className={`w-full pl-3 pr-8 py-2 rounded-xl border font-extrabold text-sm ${
                    form.isManualMetalValue ? 'border-amber-400 bg-amber-50 text-amber-950' : 'border-slate-300 bg-slate-100 text-slate-900'
                  }`}
                />
                <span className="absolute right-3 top-2 text-xs font-extrabold text-amber-600">₹</span>
              </div>

              <p className="text-[10px] text-slate-500 font-medium pt-0.5">
                = Effective Wt × {formatCurrency(form.ratePerGram)}/g
              </p>
            </div>
          </div>

          {/* Stone Charges Section */}
          <div className="bg-amber-50/40 p-3 rounded-2xl border border-amber-200/50 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1">
                <Gem className="w-3.5 h-3.5 text-amber-600" />
                Stone Details & Pricing
              </h4>
              <div className="flex bg-amber-100/80 p-0.5 rounded-lg text-[10px] font-bold border border-amber-300/60">
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...form, stoneUnit: 'per_carat', isManualStone: false };
                    setForm(evaluateItemState(updated));
                  }}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    form.stoneUnit === 'per_carat' ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm' : 'text-amber-900'
                  }`}
                >
                  ct Mode
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...form, stoneUnit: 'per_gram', isManualStone: false };
                    setForm(evaluateItemState(updated));
                  }}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    form.stoneUnit === 'per_gram' ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm' : 'text-amber-900'
                  }`}
                >
                  g Mode
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-amber-950 block mb-0.5">Stone Wt ({form.stoneUnit === 'per_carat' ? 'ct' : 'g'})</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={form.stoneWeight}
                  onChange={(e) => handleInputChange('stoneWeight', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-amber-300 font-bold text-sm bg-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-amber-950 block mb-0.5">Stone Rate (₹)</label>
                <input
                  type="number"
                  value={form.stoneRate}
                  onChange={(e) => handleInputChange('stoneRate', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-amber-300 font-bold text-sm bg-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-amber-950 block mb-0.5">Stone Cost (₹)</label>
                <input
                  type="number"
                  value={form.stoneAmount}
                  onChange={(e) => handleManualOverride('stoneAmount', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-amber-300 font-bold text-sm bg-amber-50"
                />
              </div>
            </div>
          </div>

          {/* GST Applicable Checkbox & Calculation Bar */}
          <div className={`bg-amber-50/70 px-3.5 py-2 rounded-xl border border-amber-200/80 flex items-center justify-between transition-colors ${
            (activeInvoice?.isEditingExisting || isGstPurchase === false) ? 'opacity-75 cursor-not-allowed' : ''
          }`}>
            <label className={`flex items-center gap-2 select-none ${
              (activeInvoice?.isEditingExisting || isGstPurchase === false) ? 'cursor-not-allowed' : 'cursor-pointer'
            }`}>
              <input
                type="checkbox"
                disabled={Boolean(activeInvoice?.isEditingExisting || isGstPurchase === false)}
                checked={isGstPurchase !== false && form.applyGst !== false}
                onChange={(e) => {
                  if (!activeInvoice?.isEditingExisting && isGstPurchase !== false) {
                    const checked = e.target.checked;
                    const metalGst = getMetalGstRate(form.metal, rates);
                    const updated = {
                      ...form,
                      applyGst: checked,
                      gstRate: checked ? metalGst : 0
                    };
                    setForm(evaluateItemState(updated, rates));
                  }
                }}
                className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 accent-amber-600 cursor-pointer disabled:cursor-not-allowed shrink-0"
              />
              <span className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                {isGstPurchase === false ? (
                  <span>Non-GST Purchase: Tax Exempt (0%)</span>
                ) : (
                  <span>Apply {form.gstRate || getMetalGstRate(form.metal, rates)}% GST Tax ({form.metal || 'Gold'})</span>
                )}
                {isGstPurchase === false ? (
                  <span className="text-[10px] bg-emerald-100 text-emerald-950 px-1.5 py-0.2 rounded font-extrabold border border-emerald-300">
                    🔒 Non-GST Purchase (0%)
                  </span>
                ) : activeInvoice?.isEditingExisting ? (
                  <span className="text-[10px] bg-amber-200/80 text-amber-950 px-1.5 py-0.2 rounded font-extrabold border border-amber-300">
                    🔒 Frozen (Edit Mode)
                  </span>
                ) : null}
              </span>
            </label>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-amber-800">
                GST ({isGstPurchase === false ? 0 : (form.gstRate || getMetalGstRate(form.metal, rates))}%):
              </span>
              <span className="font-extrabold text-xs text-slate-900">
                {formatCurrency(isGstPurchase === false ? 0 : (form.gstAmount || 0))}
              </span>
            </div>
          </div>

          {/* Item Final Total */}
          <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between">
            <div>
              <p className="text-xs text-amber-400 font-bold">Computed Item Subtotal</p>
              <p className="text-[10px] text-slate-400">
                Metal + Making + Stone {form.applyGst !== false ? `+ GST ${form.gstRate || getMetalGstRate(form.metal, rates)}% (${formatCurrency(form.gstAmount || 0)})` : '(Excl. Tax)'}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xl font-extrabold text-white">₹{form.itemTotal?.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Modal Footer: Add Item & Save as Draft & Print */}
        {(() => {
          const isSubtotalValid = Number(form.itemTotal) > 0;
          const isWeightValid = (Number(form.grossWeight) > 0 || Number(form.netWeight) > 0 || Number(form.effectiveWeight) > 0);
          const isJewelDetailsValid = Boolean(form.jewelDetails?.trim());
          const isFormValid = isSubtotalValid && isWeightValid && isJewelDetailsValid;
          const saveHandler = onSaveItem || onSave;
          const isEditingItem = Boolean(targetItem);
          const isPurchaseTx = isPurchase || isGstPurchase !== undefined;

          const buttonText = isPurchaseTx
            ? (isEditingItem ? 'Update Purchase Item' : '+ Add Purchase Item')
            : (isEditingItem ? 'Update Sales Item' : '+ Add Sales Item');

          return (
            <div className="p-3 bg-slate-50 border-t border-slate-200 space-y-2 shrink-0">
              <button
                type="button"
                disabled={!isFormValid}
                onClick={() => saveHandler && saveHandler(form, 'add_item')}
                className={`w-full py-2.5 rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1 ${
                  isFormValid
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-95 cursor-pointer'
                    : 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-50'
                }`}
              >
                {buttonText}
              </button>

              {!isPurchaseTx && (
                <button
                  type="button"
                  disabled={!isFormValid}
                  onClick={() => saveHandler && saveHandler(form, 'draft_print')}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1 ${
                    isFormValid
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95 cursor-pointer'
                      : 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-50'
                  }`}
                >
                  🖨️ Save as Draft & Print
                </button>
              )}
            </div>
          );
        })()}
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
