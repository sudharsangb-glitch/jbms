import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { cleanNumberString } from '../utils/jewelleryMath';
import { TrendingUp, Check, ShieldCheck, Sparkles, Hammer, Gem, Scale, Tag } from 'lucide-react';

export default function MetalRates() {
  const { rates, updateRates, setActiveTab } = useApp();

  const [form, setForm] = useState({
    gold24k: rates.gold24k || 0,
    gold22k: rates.gold22k || 0,
    gold18k: rates.gold18k || 0,
    gold14k: rates.gold14k || 0,
    silver999: rates.silver999 || 0,
    silver925: rates.silver925 || 0,
    platinumPt950: rates.platinumPt950 || 0,
    makingType: rates.makingType || 'per_gram',
    makingRatePerGram: rates.makingRatePerGram || 0,
    makingPct: rates.makingPct || 0,
    stoneRate: rates.stoneRate || 0,
    stoneUnit: rates.stoneUnit || 'per_carat',
    wastageType: rates.wastageType || 'percentage',
    wastagePct: rates.wastagePct || 0,
    wastageGrams: rates.wastageGrams || 0,
    gstPct: rates.gstPct !== undefined ? rates.gstPct : 3.0,
    goldGstPct: rates.goldGstPct !== undefined ? rates.goldGstPct : 3.0,
    silverGstPct: rates.silverGstPct !== undefined ? rates.silverGstPct : 3.0
  });

  // Keep local form in sync with rates from context
  useEffect(() => {
    setForm({
      gold24k: rates.gold24k || 0,
      gold22k: rates.gold22k || 0,
      gold18k: rates.gold18k || 0,
      gold14k: rates.gold14k || 0,
      silver999: rates.silver999 || 0,
      silver925: rates.silver925 || 0,
      platinumPt950: rates.platinumPt950 || 0,
      makingType: rates.makingType || 'per_gram',
      makingRatePerGram: rates.makingRatePerGram || 0,
      makingPct: rates.makingPct || 0,
      stoneRate: rates.stoneRate || 0,
      stoneUnit: rates.stoneUnit || 'per_carat',
      wastageType: rates.wastageType || 'percentage',
      wastagePct: rates.wastagePct || 0,
      wastageGrams: rates.wastageGrams || 0,
      gstPct: rates.gstPct !== undefined ? rates.gstPct : 3.0,
      goldGstPct: rates.goldGstPct !== undefined ? rates.goldGstPct : 3.0,
      silverGstPct: rates.silverGstPct !== undefined ? rates.silverGstPct : 3.0
    });
  }, [rates]);

  const [toastMessage, setToastMessage] = useState(null);

  // Auto compute Gold purities based on 24k
  const handleGold24kChange = (rawVal) => {
    const cleanStr = cleanNumberString(rawVal);
    const num = cleanStr === '' ? '' : (Number(cleanStr) || 0);
    const numVal = Number(num) || 0;

    setForm((prev) => ({
      ...prev,
      gold24k: num,
      gold22k: numVal > 0 ? Math.round((numVal * 22) / 24) : '',
      gold18k: numVal > 0 ? Math.round((numVal * 18) / 24) : '',
      gold14k: numVal > 0 ? Math.round((numVal * 14) / 24) : ''
    }));
  };

  // Auto compute Gold purities based on 22k
  const handleGold22kChange = (rawVal) => {
    const cleanStr = cleanNumberString(rawVal);
    const num = cleanStr === '' ? '' : (Number(cleanStr) || 0);
    const numVal = Number(num) || 0;

    setForm((prev) => ({
      ...prev,
      gold22k: num,
      gold24k: numVal > 0 ? Math.round((numVal * 24) / 22) : '',
      gold18k: numVal > 0 ? Math.round((numVal * 18) / 22) : '',
      gold14k: numVal > 0 ? Math.round((numVal * 14) / 22) : ''
    }));
  };

  // Auto compute Gold purities based on 18k
  const handleGold18kChange = (rawVal) => {
    const cleanStr = cleanNumberString(rawVal);
    const num = cleanStr === '' ? '' : (Number(cleanStr) || 0);
    const numVal = Number(num) || 0;

    setForm((prev) => ({
      ...prev,
      gold18k: num,
      gold24k: numVal > 0 ? Math.round((numVal * 24) / 18) : '',
      gold22k: numVal > 0 ? Math.round((numVal * 22) / 18) : '',
      gold14k: numVal > 0 ? Math.round((numVal * 14) / 18) : ''
    }));
  };

  // Auto compute Gold purities based on 14k
  const handleGold14kChange = (rawVal) => {
    const cleanStr = cleanNumberString(rawVal);
    const num = cleanStr === '' ? '' : (Number(cleanStr) || 0);
    const numVal = Number(num) || 0;

    setForm((prev) => ({
      ...prev,
      gold14k: num,
      gold24k: numVal > 0 ? Math.round((numVal * 24) / 14) : '',
      gold22k: numVal > 0 ? Math.round((numVal * 22) / 14) : '',
      gold18k: numVal > 0 ? Math.round((numVal * 18) / 14) : ''
    }));
  };

  // Auto compute Silver 925 when Silver 999 changes
  const handleSilver999Change = (rawVal) => {
    const cleanStr = cleanNumberString(rawVal);
    const num = cleanStr === '' ? '' : (Number(cleanStr) || 0);
    const numVal = Number(num) || 0;

    setForm((prev) => ({
      ...prev,
      silver999: num,
      silver925: numVal > 0 ? Math.round((numVal * 92.5) / 99.9) : ''
    }));
  };

  // Auto compute Silver 999 when Silver 925 changes
  const handleSilver925Change = (rawVal) => {
    const cleanStr = cleanNumberString(rawVal);
    const num = cleanStr === '' ? '' : (Number(cleanStr) || 0);
    const numVal = Number(num) || 0;

    setForm((prev) => ({
      ...prev,
      silver925: num,
      silver999: numVal > 0 ? Math.round((numVal * 99.9) / 92.5) : ''
    }));
  };

  // Helper for all other input fields to automatically remove prefix zeros
  const handleFieldChange = (field, rawVal) => {
    const cleanStr = cleanNumberString(rawVal);
    const num = cleanStr === '' ? '' : (isNaN(Number(cleanStr)) ? cleanStr : Number(cleanStr));
    setForm((prev) => ({
      ...prev,
      [field]: num
    }));
  };

  const handleSave = () => {
    const sanitizedToSave = {
      ...form,
      gold24k: Number(form.gold24k) || 0,
      gold22k: Number(form.gold22k) || 0,
      gold18k: Number(form.gold18k) || 0,
      gold14k: Number(form.gold14k) || 0,
      silver999: Number(form.silver999) || 0,
      silver925: Number(form.silver925) || 0,
      platinumPt950: Number(form.platinumPt950) || 0,
      makingRatePerGram: Number(form.makingRatePerGram) || 0,
      makingPct: Number(form.makingPct) || 0,
      stoneRate: Number(form.stoneRate) || 0,
      wastagePct: Number(form.wastagePct) || 0,
      wastageGrams: Number(form.wastageGrams) || 0,
      gstPct: Number(form.goldGstPct) !== undefined ? Number(form.goldGstPct) : 3.0,
      goldGstPct: Number(form.goldGstPct) !== undefined ? Number(form.goldGstPct) : 3.0,
      silverGstPct: Number(form.silverGstPct) !== undefined ? Number(form.silverGstPct) : 3.0
    };
    updateRates(sanitizedToSave);
    setToastMessage('Store selling rates & charges updated successfully!');
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-4 pb-0 max-w-full md:max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl border border-amber-500/30 shadow-lg flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-amber-400 font-bold mb-0.5">
            <TrendingUp className="w-4 h-4" />
            Daily Store Rates & Pricing Settings
          </div>
          <h2 className="text-lg font-bold">Manage Selling Rates, Making & Wastage</h2>
        </div>
        <div className="flex items-center gap-1 text-[11px] bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-500/30">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Active</span>
        </div>
      </div>

      {/* Settings Sub-Tab Navigation */}
      <div className="flex bg-slate-200 p-1 rounded-2xl gap-1 text-xs font-bold shadow-inner">
        <button
          type="button"
          className="flex-1 py-2 px-3 rounded-xl bg-amber-500 text-slate-950 font-extrabold shadow flex items-center justify-center gap-1.5"
        >
          <TrendingUp className="w-4 h-4" />
          Rate setting
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('categories')}
          className="flex-1 py-2 px-3 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center gap-1.5 transition-colors"
        >
          <Tag className="w-4 h-4" />
          Category setting (Gold)
        </button>
      </div>

      {/* Toast Alert */}
      {toastMessage && (
        <div className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-lg animate-in fade-in">
          <Check className="w-4 h-4" />
          {toastMessage}
        </div>
      )}

      {/* Gold Rates Grid */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" />
          Gold Rates (Per Gram in ₹)
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Gold 24K (Pure Base Rate)</label>
            <input
              type="number"
              value={form.gold24k}
              onChange={(e) => handleGold24kChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-amber-400 font-extrabold text-base bg-amber-50 text-slate-950 focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Gold 22K (Standard Jewellery)</label>
            <input
              type="number"
              value={form.gold22k}
              onChange={(e) => handleGold22kChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-extrabold text-base text-slate-900 bg-white"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Gold 18K</label>
            <input
              type="number"
              value={form.gold18k}
              onChange={(e) => handleGold18kChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Gold 14K</label>
            <input
              type="number"
              value={form.gold14k}
              onChange={(e) => handleGold14kChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
            />
          </div>
        </div>
      </div>

      {/* Silver & Platinum Grid */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-700">Silver &amp; Platinum Rates</h3>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Silver 999 (₹/g)</label>
            <input
              type="number"
              step="0.1"
              value={form.silver999}
              onChange={(e) => handleSilver999Change(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 font-bold text-sm"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Silver 925 (₹/g)</label>
            <input
              type="number"
              step="0.1"
              value={form.silver925}
              onChange={(e) => handleSilver925Change(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 font-bold text-sm"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Platinum Pt950</label>
            <input
              type="number"
              value={form.platinumPt950}
              onChange={(e) => handleFieldChange('platinumPt950', e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 font-bold text-sm"
            />
          </div>
        </div>
      </div>

      {/* Making Charges Rate Settings */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
            <Hammer className="w-4 h-4" />
            Making Charges Rate Setting (Per Gram / Percentage)
          </h3>
          <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setForm({ ...form, makingType: 'per_gram' })}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                form.makingType === 'per_gram' ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Per Gram (₹/g)
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, makingType: 'percentage' })}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                form.makingType === 'percentage' ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Percentage (%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Making Rate (Per Gram in ₹)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-xs text-slate-400 font-bold">₹</span>
              <input
                type="number"
                value={form.makingRatePerGram}
                onChange={(e) => handleFieldChange('makingRatePerGram', e.target.value)}
                className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
              />
            </div>
            <p className="text-[10px] text-slate-500 mt-1">Default rate used when making is billed per gram</p>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Making Charge Percentage (%)
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.1"
                value={form.makingPct}
                onChange={(e) => handleFieldChange('makingPct', e.target.value)}
                className="w-full pl-3 pr-7 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
              />
              <span className="absolute right-3 top-2 text-xs text-slate-400 font-bold">%</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">Default percentage of metal base value</p>
          </div>
        </div>
      </div>

      {/* Wastage Rate Settings */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
            <Scale className="w-4 h-4" />
            Wastage Rate Setting (Per Gram / Percentage)
          </h3>
          <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setForm({ ...form, wastageType: 'percentage' })}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                form.wastageType === 'percentage' ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Percentage (%)
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, wastageType: 'per_gram' })}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                form.wastageType === 'per_gram' ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Per Gram (g)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Wastage Percentage (%)
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.1"
                value={form.wastagePct}
                onChange={(e) => handleFieldChange('wastagePct', e.target.value)}
                className="w-full pl-3 pr-7 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
              />
              <span className="absolute right-3 top-2 text-xs text-slate-400 font-bold">%</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">Default percentage added to net weight</p>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Wastage Rate (₹/g)
            </label>
            <div className="relative">
              <input
                type="number"
                step="1"
                value={form.wastageGrams}
                onChange={(e) => handleFieldChange('wastageGrams', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
              />
            </div>
            <p className="text-[10px] text-slate-500 mt-1">Rupees per gram added for wastage (e.g. ₹80/g)</p>
          </div>
        </div>
      </div>

      {/* GST Tax Rate Setting (Separate for Gold & Silver) */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            GST Tax Rate Settings (%) — Gold & Silver
          </h3>
          <span className="text-[11px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md">
            Separate Metal GST
          </span>
        </div>

        {/* Gold GST Rate */}
        <div className="bg-amber-50/60 p-3 rounded-xl border border-amber-200/70 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
              Gold GST Rate (%)
            </label>
            <span className="text-[10px] font-bold text-amber-700">Pre-filled in Gold items</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <input
                type="number"
                step="0.1"
                value={form.goldGstPct}
                onChange={(e) => handleFieldChange('goldGstPct', e.target.value)}
                className="w-full pl-3 pr-7 py-2 rounded-xl border border-amber-300 font-bold text-sm bg-white focus:ring-2 focus:ring-amber-500"
              />
              <span className="absolute right-3 top-2 text-xs text-amber-600 font-bold">%</span>
            </div>

            <div className="flex flex-wrap gap-1.5 items-center">
              {['0.0', '1.5', '3.0', '5.0', '12.0', '18.0'].map((preset) => (
                <button
                  key={`gold-${preset}`}
                  type="button"
                  onClick={() => setForm({ ...form, goldGstPct: Number(preset) })}
                  className={`px-2.5 py-1 rounded-lg font-bold text-xs border transition-colors ${
                    Number(form.goldGstPct) === Number(preset)
                      ? 'bg-amber-500 text-slate-950 border-amber-600 font-extrabold shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-amber-100 border-amber-200'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Silver GST Rate */}
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block"></span>
              Silver GST Rate (%)
            </label>
            <span className="text-[10px] font-bold text-slate-500">Pre-filled in Silver items</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <input
                type="number"
                step="0.1"
                value={form.silverGstPct}
                onChange={(e) => handleFieldChange('silverGstPct', e.target.value)}
                className="w-full pl-3 pr-7 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white focus:ring-2 focus:ring-amber-500"
              />
              <span className="absolute right-3 top-2 text-xs text-slate-400 font-bold">%</span>
            </div>

            <div className="flex flex-wrap gap-1.5 items-center">
              {['0.0', '1.5', '3.0', '5.0', '12.0', '18.0'].map((preset) => (
                <button
                  key={`silver-${preset}`}
                  type="button"
                  onClick={() => setForm({ ...form, silverGstPct: Number(preset) })}
                  className={`px-2.5 py-1 rounded-lg font-bold text-xs border transition-colors ${
                    Number(form.silverGstPct) === Number(preset)
                      ? 'bg-slate-900 text-amber-400 border-slate-950 font-extrabold shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <button
        onClick={handleSave}
        className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-2xl font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-transform"
      >
        <Check className="w-5 h-5 stroke-[3]" />
        Update & Propagate to Invoices
      </button>
    </div>
  );
}
