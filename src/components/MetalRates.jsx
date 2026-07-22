import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { TrendingUp, Check, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';

export default function MetalRates() {
  const { rates, updateRates } = useApp();

  const [form, setForm] = useState({
    gold24k: rates.gold24k || 7450,
    gold22k: rates.gold22k || 6830,
    gold18k: rates.gold18k || 5580,
    gold14k: rates.gold14k || 4350,
    silver999: rates.silver999 || 92.0,
    silver925: rates.silver925 || 85.0,
    platinumPt950: rates.platinumPt950 || 3150.0
  });

  const [toastMessage, setToastMessage] = useState(null);

  // Auto compute Gold 22k, 18k, 14k when 24k base rate changes
  const handleGold24kChange = (val) => {
    const num = Number(val) || 0;
    setForm({
      gold24k: num,
      gold22k: Math.round((num * 22) / 24),
      gold18k: Math.round((num * 18) / 24),
      gold14k: Math.round((num * 14) / 24),
      silver999: form.silver999,
      silver925: form.silver925,
      platinumPt950: form.platinumPt950
    });
  };

  const handleSave = () => {
    updateRates(form);
    setToastMessage('Daily metal rates updated successfully!');
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="p-3 sm:p-4 space-y-4 pb-28 max-w-md md:max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl border border-amber-500/30 shadow-lg flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-amber-400 font-bold mb-0.5">
            <TrendingUp className="w-4 h-4" />
            Daily Metal Rates Panel
          </div>
          <h2 className="text-lg font-bold">Manage Store Selling Rates</h2>
        </div>
        <div className="flex items-center gap-1 text-[11px] bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-500/30">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Active</span>
        </div>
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
              onChange={(e) => setForm({ ...form, gold22k: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-extrabold text-base text-slate-900 bg-white"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Gold 18K</label>
            <input
              type="number"
              value={form.gold18k}
              onChange={(e) => setForm({ ...form, gold18k: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Gold 14K</label>
            <input
              type="number"
              value={form.gold14k}
              onChange={(e) => setForm({ ...form, gold14k: Number(e.target.value) || 0 })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white"
            />
          </div>
        </div>
      </div>

      {/* Silver & Platinum Grid */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-700">Silver & Platinum Rates</h3>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Silver 999 (₹/g)</label>
            <input
              type="number"
              step="0.1"
              value={form.silver999}
              onChange={(e) => setForm({ ...form, silver999: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 font-bold text-sm"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Silver 925 (₹/g)</label>
            <input
              type="number"
              step="0.1"
              value={form.silver925}
              onChange={(e) => setForm({ ...form, silver925: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 font-bold text-sm"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">Platinum Pt950</label>
            <input
              type="number"
              value={form.platinumPt950}
              onChange={(e) => setForm({ ...form, platinumPt950: Number(e.target.value) || 0 })}
              className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 font-bold text-sm"
            />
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
