import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { calculateOldGoldExchange } from '../utils/jewelleryMath';
import { X, Check, Scale, Edit3, Sparkles } from 'lucide-react';

export default function OldGoldModal({ isOpen, onClose }) {
  const { activeInvoice, updateOldGold, rates } = useApp();

  const [form, setForm] = useState({
    scrapWeight: activeInvoice.oldGold?.scrapWeight || '',
    testedPurity: activeInvoice.oldGold?.testedPurity || 88.0,
    meltingLossPct: activeInvoice.oldGold?.meltingLossPct || 2.0,
    scrapRate: activeInvoice.oldGold?.scrapRate || rates.gold22k - 400,
    exchangeValue: activeInvoice.oldGold?.exchangeValue || 0,
    isManualExchange: activeInvoice.oldGold?.isManualExchange || false
  });

  useEffect(() => {
    if (isOpen) {
      setForm({
        scrapWeight: activeInvoice.oldGold?.scrapWeight || '',
        testedPurity: activeInvoice.oldGold?.testedPurity || 88.0,
        meltingLossPct: activeInvoice.oldGold?.meltingLossPct || 2.0,
        scrapRate: activeInvoice.oldGold?.scrapRate || rates.gold22k - 400,
        exchangeValue: activeInvoice.oldGold?.exchangeValue || 0,
        isManualExchange: activeInvoice.oldGold?.isManualExchange || false
      });
    }
  }, [isOpen, activeInvoice.oldGold, rates]);

  const handleChange = (field, value) => {
    const numericValue = Number(value) || 0;
    const updated = { ...form, [field]: value };

    if (!updated.isManualExchange) {
      const calc = calculateOldGoldExchange(
        field === 'scrapWeight' ? numericValue : updated.scrapWeight,
        field === 'testedPurity' ? numericValue : updated.testedPurity,
        field === 'meltingLossPct' ? numericValue : updated.meltingLossPct,
        field === 'scrapRate' ? numericValue : updated.scrapRate
      );
      updated.exchangeValue = calc.exchangeValue;
    }
    setForm(updated);
  };

  const handleManualValue = (val) => {
    setForm({
      ...form,
      exchangeValue: Number(val) || 0,
      isManualExchange: true
    });
  };

  const resetManual = () => {
    const calc = calculateOldGoldExchange(
      form.scrapWeight,
      form.testedPurity,
      form.meltingLossPct,
      form.scrapRate
    );
    setForm({
      ...form,
      exchangeValue: calc.exchangeValue,
      isManualExchange: false
    });
  };

  const handleSave = () => {
    updateOldGold(form);
    onClose();
  };

  const handleClear = () => {
    updateOldGold({
      scrapWeight: 0,
      testedPurity: 91.6,
      meltingLossPct: 0,
      scrapRate: rates.gold22k,
      exchangeValue: 0,
      isManualExchange: false
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-200 animate-in slide-in-from-bottom duration-200">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-bold text-base text-amber-400">Old Gold / Silver Exchange</h3>
              <p className="text-xs text-slate-400">Scrap trade-in valuation</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Scrap Wt (g)</label>
              <input
                type="number"
                step="0.001"
                placeholder="0.000"
                value={form.scrapWeight}
                onChange={(e) => handleChange('scrapWeight', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-extrabold text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Tested Purity %</label>
              <input
                type="number"
                step="0.1"
                value={form.testedPurity}
                onChange={(e) => handleChange('testedPurity', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Melting Loss %</label>
              <input
                type="number"
                step="0.1"
                value={form.meltingLossPct}
                onChange={(e) => handleChange('meltingLossPct', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Scrap Rate (₹/g)</label>
              <input
                type="number"
                value={form.scrapRate}
                onChange={(e) => handleChange('scrapRate', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-amber-50"
              />
            </div>
          </div>

          {/* Computed Deduction Card */}
          <div className="bg-amber-950 text-white p-4 rounded-2xl space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-amber-400 font-bold">Exchange Trade-In Deduction</span>
              {form.isManualExchange ? (
                <button
                  type="button"
                  onClick={resetManual}
                  className="text-[10px] bg-amber-400 text-slate-950 px-2 py-0.5 rounded font-extrabold flex items-center gap-1"
                >
                  <Edit3 className="w-2.5 h-2.5" /> ✏ Manual Override
                </button>
              ) : (
                <span className="text-[10px] text-emerald-400 font-bold">Auto Computed</span>
              )}
            </div>

            <div className="pt-1">
              <input
                type="number"
                value={form.exchangeValue}
                onChange={(e) => handleManualValue(e.target.value)}
                className="w-full bg-slate-900 border border-amber-500/40 text-amber-300 font-extrabold text-xl px-3 py-2 rounded-xl focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <p className="text-[11px] text-amber-200/70 pt-0.5">This total will be deducted from invoice taxable subtotal.</p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex gap-2">
          <button
            type="button"
            onClick={handleClear}
            className="py-3 px-4 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl font-bold text-xs hover:bg-rose-100"
          >
            Remove Trade-in
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-extrabold text-sm shadow-md flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            Apply Trade-in
          </button>
        </div>
      </div>
    </div>
  );
}
