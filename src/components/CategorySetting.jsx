import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Tag, Plus, Trash2, Check, Sparkles, ShieldCheck, TrendingUp } from 'lucide-react';

export default function CategorySetting() {
  const { categories, addCategory, deleteCategory, setActiveTab } = useApp();
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newMetal, setNewMetal] = useState('Gold');
  const [selectedMetalTab, setSelectedMetalTab] = useState('ALL');
  const [toastMessage, setToastMessage] = useState(null);

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim()) return;

    const codeUpper = newCode.trim().toUpperCase();
    const nameFormatted = newName.trim();

    // Check duplicate
    if (categories.some((c) => c.code.toUpperCase() === codeUpper)) {
      setToastMessage(`Category code "${codeUpper}" already exists!`);
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    addCategory({ code: codeUpper, name: nameFormatted, metal: newMetal });
    setNewCode('');
    setNewName('');
    setToastMessage(`Category "${codeUpper} - ${nameFormatted}" (${newMetal}) added successfully!`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleDelete = (code, name) => {
    deleteCategory(code);
    setToastMessage(`Category "${code} - ${name}" removed.`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const filteredCategories = categories.filter((cat) => {
    if (selectedMetalTab === 'Gold') return cat.metal !== 'Silver';
    if (selectedMetalTab === 'Silver') return cat.metal === 'Silver';
    return true;
  });

  const goldCount = categories.filter((c) => c.metal !== 'Silver').length;
  const silverCount = categories.filter((c) => c.metal === 'Silver').length;

  return (
    <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-4 pb-0 max-w-full md:max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl border border-amber-500/30 shadow-lg flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-amber-400 font-bold mb-0.5">
            <Tag className="w-4 h-4" />
            Category Settings & Master Data
          </div>
          <h2 className="text-lg font-bold">Item Categories (Gold & Silver)</h2>
        </div>
        <div className="flex items-center gap-1 text-[11px] bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded-full border border-amber-500/30">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{categories.length} Categories Active</span>
        </div>
      </div>

      {/* Settings Sub-Tab Navigation */}
      <div className="flex bg-slate-200 p-1 rounded-2xl gap-1 text-xs font-bold shadow-inner">
        <button
          type="button"
          onClick={() => setActiveTab('rates')}
          className="flex-1 py-2 px-3 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center gap-1.5 transition-colors"
        >
          <TrendingUp className="w-4 h-4" />
          Rate setting
        </button>
        <button
          type="button"
          className="flex-1 py-2 px-3 rounded-xl bg-amber-500 text-slate-950 font-extrabold shadow flex items-center justify-center gap-1.5"
        >
          <Tag className="w-4 h-4" />
          Category setting (Gold & Silver)
        </button>
      </div>

      {/* Toast Alert */}
      {toastMessage && (
        <div className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-lg animate-in fade-in">
          <Check className="w-4 h-4" />
          {toastMessage}
        </div>
      )}

      {/* Add New Category Form */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" />
          Add New Item Category
        </h3>

        <form onSubmit={handleAddCategory} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Metal Type</label>
            <select
              value={newMetal}
              onChange={(e) => setNewMetal(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white focus:ring-2 focus:ring-amber-500"
            >
              <option value="Gold">Gold</option>
              <option value="Silver">Silver</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Code (e.g. SI / BR)</label>
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toUpperCase())}
              placeholder="e.g. SI"
              maxLength={6}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-extrabold text-sm uppercase bg-slate-50 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Category Name (e.g. Silver item)</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Silver item"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-sm bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-extrabold text-xs shadow-md flex items-center justify-center gap-1.5 active:scale-95 transition-transform"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              Add Category
            </button>
          </div>
        </form>
      </div>

      {/* Gold & Silver Categories List */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <Tag className="w-4 h-4 text-amber-600" />
            Configured Item Categories
          </h3>

          <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-bold border border-slate-200">
            <button
              type="button"
              onClick={() => setSelectedMetalTab('ALL')}
              className={`px-3 py-1 rounded-md transition-colors ${
                selectedMetalTab === 'ALL' ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({categories.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedMetalTab('Gold')}
              className={`px-3 py-1 rounded-md transition-colors ${
                selectedMetalTab === 'Gold' ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Gold ({goldCount})
            </button>
            <button
              type="button"
              onClick={() => setSelectedMetalTab('Silver')}
              className={`px-3 py-1 rounded-md transition-colors ${
                selectedMetalTab === 'Silver' ? 'bg-slate-900 text-amber-400 font-extrabold shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Silver ({silverCount})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filteredCategories.map((cat, idx) => (
            <div
              key={cat.code}
              className="flex items-center justify-between p-3 bg-slate-50 hover:bg-amber-50/50 rounded-xl border border-slate-200 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <span className={`w-10 h-10 rounded-xl font-black text-xs flex items-center justify-center shadow-sm shrink-0 ${
                  cat.metal === 'Silver' ? 'bg-slate-700 text-white' : 'bg-slate-900 text-amber-400'
                }`}>
                  #{idx + 1}
                </span>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">
                    {cat.code} - {cat.name}
                  </h4>
                  <p className="text-[10px] text-slate-500 font-semibold">
                    Metal: <span className={cat.metal === 'Silver' ? 'text-slate-700 font-bold' : 'text-amber-700 font-bold'}>{cat.metal || 'Gold'}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDelete(cat.code, cat.name)}
                className="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center opacity-70 hover:opacity-100 transition-opacity"
                title="Delete Category"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

