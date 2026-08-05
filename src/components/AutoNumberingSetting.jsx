import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatDocNumber, getFinancialYear } from '../utils/numberingUtils';
import { 
  Hash, 
  FileText, 
  Printer, 
  Save, 
  RotateCcw, 
  Sparkles, 
  CheckCircle2, 
  Layers,
  Sliders,
  Check,
  Archive
} from 'lucide-react';

export default function AutoNumberingSetting() {
  const { numberingSettings, updateNumberingSettings, refreshInvoiceNumber } = useApp();
  const [formData, setFormData] = useState(() => JSON.parse(JSON.stringify(numberingSettings)));
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [viewMode, setViewMode] = useState('all'); // 'all' | 'invoice' | 'estimate' | 'print'

  const currentFY = getFinancialYear(new Date());

  const handleInvoiceChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      invoice: {
        ...prev.invoice,
        [field]: value
      }
    }));
  };

  const handleEstimateChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      estimate: {
        ...prev.estimate,
        [field]: value
      }
    }));
  };

  const handleStockItemChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      stockItem: {
        ...(prev.stockItem || { prefix: 'STK', nextNumber: 101, padding: 0, autoIncrement: true }),
        [field]: value
      }
    }));
  };

  const handlePrintChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      printFormat: {
        ...prev.printFormat,
        [field]: value
      }
    }));
  };

  const handleInsertToken = (targetDocType, token) => {
    if (targetDocType === 'print') {
      const currentPattern = formData.printFormat.printFormatPattern === 'DEFAULT'
        ? '{PREFIX}-{YYYY}-{SEQ}{SUFFIX}'
        : (formData.printFormat.printFormatPattern || '');
      handlePrintChange('printFormatPattern', currentPattern + token);
    } else {
      const currentPattern = formData[targetDocType]?.formatPattern || '';
      if (targetDocType === 'invoice') {
        handleInvoiceChange('formatPattern', currentPattern + token);
      } else if (targetDocType === 'estimate') {
        handleEstimateChange('formatPattern', currentPattern + token);
      } else {
        handleStockItemChange('formatPattern', currentPattern + token);
      }
    }
  };

  const handleSave = () => {
    updateNumberingSettings(formData);
    refreshInvoiceNumber();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleResetDefaults = () => {
    const defaults = {
      invoice: {
        prefix: 'SJ',
        nextNumber: 1001,
        padding: 4,
        suffix: '',
        formatPattern: '{PREFIX}-{YYYY}-{SEQ}{SUFFIX}',
        autoIncrement: true,
      },
      estimate: {
        prefix: 'EST',
        nextNumber: 1001,
        padding: 4,
        suffix: '',
        formatPattern: '{PREFIX}-{YYYY}-{SEQ}{SUFFIX}',
        autoIncrement: true,
      },
      stockItem: {
        prefix: 'STK',
        nextNumber: 101,
        padding: 0,
        suffix: '',
        formatPattern: '{PREFIX}-{SEQ}',
        autoIncrement: true,
      },
      printFormat: {
        invoiceTitle: 'TAX INVOICE',
        estimateTitle: 'ESTIMATE / QUOTATION',
        printFormatPattern: 'DEFAULT',
        showDocTypeInHeader: true,
      }
    };
    setFormData(defaults);
    updateNumberingSettings(defaults);
    refreshInvoiceNumber();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // Live previews
  const previewInvoiceNo = formatDocNumber('invoice', formData);
  const previewEstimateNo = formatDocNumber('estimate', formData);
  const previewStockNo = formatDocNumber('stockItem', formData);

  const tokens = [
    { label: '{PREFIX}', desc: 'Prefix string' },
    { label: '{FY}', desc: `Full FY (${currentFY.full})` },
    { label: '{FY_SHORT}', desc: `Short FY (${currentFY.short})` },
    { label: '{YYYY}', desc: '4-digit Year' },
    { label: '{YY}', desc: '2-digit Year' },
    { label: '{MM}', desc: '2-digit Month' },
    { label: '{SEQ}', desc: 'Padded sequence number' },
    { label: '{SUFFIX}', desc: 'Suffix string' }
  ];

  return (
    <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-5 pb-0 max-w-full md:max-w-5xl mx-auto">
      {/* Top Header Banner */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl border border-amber-500/30 shadow-lg space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-400">
              <Hash className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-extrabold text-base text-amber-400 tracking-wide">
                Document Number Series Settings
              </h2>
              <p className="text-xs text-slate-300">
                Manage 2 separate number series for <span className="text-amber-300 font-bold">Tax Invoices</span> and <span className="text-sky-300 font-bold">Estimates</span> independently.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleSave}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl shadow flex items-center gap-1.5 transition-all active:scale-95"
            >
              <Save className="w-4 h-4" />
              <span>Save Series Settings</span>
            </button>
          </div>
        </div>
      </div>

      {/* Success Notification Banner */}
      {savedSuccess && (
        <div className="bg-emerald-600 text-white p-3.5 rounded-2xl shadow-md flex items-center justify-between border border-emerald-400 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-xs font-bold">
            <CheckCircle2 className="w-5 h-5 text-white" />
            <span>Number series settings updated successfully! Both Invoice and Estimate series saved.</span>
          </div>
        </div>
      )}

      {/* Quick View Filter Tabs */}
      <div className="flex bg-slate-200 p-1.5 rounded-2xl gap-1 overflow-x-auto">
        <button
          onClick={() => setViewMode('all')}
          className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
            viewMode === 'all'
              ? 'bg-slate-900 text-amber-400 shadow-md font-extrabold'
              : 'text-slate-700 hover:bg-slate-300/60'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>All Series Settings</span>
        </button>

        <button
          onClick={() => setViewMode('invoice')}
          className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
            viewMode === 'invoice'
              ? 'bg-slate-900 text-amber-400 shadow-md font-extrabold'
              : 'text-slate-700 hover:bg-slate-300/60'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>1. Invoice Series Only</span>
        </button>

        <button
          onClick={() => setViewMode('estimate')}
          className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
            viewMode === 'estimate'
              ? 'bg-slate-900 text-amber-400 shadow-md font-extrabold'
              : 'text-slate-700 hover:bg-slate-300/60'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>2. Estimate Series Only</span>
        </button>

        <button
          onClick={() => setViewMode('stockItem')}
          className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
            viewMode === 'stockItem'
              ? 'bg-slate-900 text-amber-400 shadow-md font-extrabold'
              : 'text-slate-700 hover:bg-slate-300/60'
          }`}
        >
          <Archive className="w-3.5 h-3.5" />
          <span>3. Stock Item Code Series</span>
        </button>

        <button
          onClick={() => setViewMode('print')}
          className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${
            viewMode === 'print'
              ? 'bg-slate-900 text-amber-400 shadow-md font-extrabold'
              : 'text-slate-700 hover:bg-slate-300/60'
          }`}
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Format Layout</span>
        </button>
      </div>

      {/* SECTION 1: INVOICE NUMBER SERIES SETTINGS */}
      {(viewMode === 'all' || viewMode === 'invoice') && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center shadow-sm">
                1
              </span>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
                  Tax Invoice Number Series Settings
                </h3>
                <p className="text-[11px] text-slate-500">Dedicated sequence counter and format rules for official sales invoices</p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl text-amber-950">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900">Next Invoice No:</span>
              <span className="font-mono font-black text-sm text-slate-950 bg-white px-2 py-0.5 rounded border border-amber-300 shadow-sm">
                {previewInvoiceNo}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Invoice Series Prefix
              </label>
              <input
                type="text"
                value={formData.invoice.prefix}
                onChange={(e) => handleInvoiceChange('prefix', e.target.value)}
                placeholder="e.g. SJ or INV"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Prefix tag for invoice series</span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Next Invoice Sequence Number
              </label>
              <input
                type="number"
                min="1"
                value={formData.invoice.nextNumber}
                onChange={(e) => handleInvoiceChange('nextNumber', Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Starting sequence for next sale</span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Digit Padding Length
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={formData.invoice.padding}
                onChange={(e) => handleInvoiceChange('padding', Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">e.g. 4 padding -&gt; 0001</span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Invoice Series Suffix (Optional)
              </label>
              <input
                type="text"
                value={formData.invoice.suffix}
                onChange={(e) => handleInvoiceChange('suffix', e.target.value)}
                placeholder="e.g. -2026 or /TAX"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Appears after sequence</span>
            </div>
          </div>

          {/* Pattern Builder */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 block">
                Invoice Number Series Format Pattern
              </label>
              <span className="text-[10px] text-slate-500 font-mono">Template: {formData.invoice.formatPattern}</span>
            </div>

            <input
              type="text"
              value={formData.invoice.formatPattern}
              onChange={(e) => handleInvoiceChange('formatPattern', e.target.value)}
              placeholder="{PREFIX}-{YYYY}-{SEQ}{SUFFIX}"
              className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono font-bold text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />

            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="text-[11px] font-bold text-slate-600 self-center mr-1">Insert Token:</span>
              {tokens.map((tk) => (
                <button
                  key={tk.label}
                  type="button"
                  onClick={() => handleInsertToken('invoice', tk.label)}
                  className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-mono font-bold transition-all"
                >
                  + {tk.label}
                </button>
              ))}
            </div>
          </div>

          {/* Auto Increment Toggle */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 bg-slate-50 p-3 rounded-xl">
            <div>
              <span className="text-xs font-extrabold text-slate-900 block">
                Auto-Increment Invoice Number Series
              </span>
              <span className="text-[11px] text-slate-500">
                Automatically increase the next invoice number by +1 after each completed tax invoice sale.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.invoice.autoIncrement}
                onChange={(e) => handleInvoiceChange('autoIncrement', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>
        </div>
      )}

      {/* SECTION 2: ESTIMATE NUMBER SERIES SETTINGS */}
      {(viewMode === 'all' || viewMode === 'estimate') && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-sky-500 text-white font-black text-xs flex items-center justify-center shadow-sm">
                2
              </span>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
                  Estimate / Quotation Number Series Settings
                </h3>
                <p className="text-[11px] text-slate-500">Separate dedicated sequence counter and format rules for estimates</p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-xl text-sky-950">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-900">Next Estimate No:</span>
              <span className="font-mono font-black text-sm text-slate-950 bg-white px-2 py-0.5 rounded border border-sky-300 shadow-sm">
                {previewEstimateNo}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Estimate Series Prefix
              </label>
              <input
                type="text"
                value={formData.estimate.prefix}
                onChange={(e) => handleEstimateChange('prefix', e.target.value)}
                placeholder="e.g. EST"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Prefix tag for estimate series</span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Next Estimate Sequence Number
              </label>
              <input
                type="number"
                min="1"
                value={formData.estimate.nextNumber}
                onChange={(e) => handleEstimateChange('nextNumber', Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Starting sequence for next estimate</span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Digit Padding Length
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={formData.estimate.padding}
                onChange={(e) => handleEstimateChange('padding', Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">e.g. 4 padding -&gt; 0001</span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Estimate Series Suffix (Optional)
              </label>
              <input
                type="text"
                value={formData.estimate.suffix}
                onChange={(e) => handleEstimateChange('suffix', e.target.value)}
                placeholder="e.g. -EST or /QUOTE"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Appears after sequence</span>
            </div>
          </div>

          {/* Pattern Builder */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 block">
                Estimate Number Series Format Pattern
              </label>
              <span className="text-[10px] text-slate-500 font-mono">Template: {formData.estimate.formatPattern}</span>
            </div>

            <input
              type="text"
              value={formData.estimate.formatPattern}
              onChange={(e) => handleEstimateChange('formatPattern', e.target.value)}
              placeholder="{PREFIX}-{YYYY}-{SEQ}{SUFFIX}"
              className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono font-bold text-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />

            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="text-[11px] font-bold text-slate-600 self-center mr-1">Insert Token:</span>
              {tokens.map((tk) => (
                <button
                  key={tk.label}
                  type="button"
                  onClick={() => handleInsertToken('estimate', tk.label)}
                  className="px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-300 rounded-lg text-[11px] font-mono font-bold transition-all"
                >
                  + {tk.label}
                </button>
              ))}
            </div>
          </div>

          {/* Auto Increment Toggle */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 bg-slate-50 p-3 rounded-xl">
            <div>
              <span className="text-xs font-extrabold text-slate-900 block">
                Auto-Increment Estimate Number Series
              </span>
              <span className="text-[11px] text-slate-500">
                Automatically increase the next estimate sequence number by +1 after each saved estimate.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.estimate.autoIncrement}
                onChange={(e) => handleEstimateChange('autoIncrement', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-500"></div>
            </label>
          </div>
        </div>
      )}

      {/* SECTION 3: STOCK ITEM CODE SERIES SETTINGS (OPENING STOCK) */}
      {(viewMode === 'all' || viewMode === 'stockItem') && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center justify-center shadow-sm">
                3
              </span>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">
                  Opening Stock Item Code Series Settings
                </h3>
                <p className="text-[11px] text-slate-500">Auto-generated item code prefix and sequence number for Opening Stock inventory</p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-emerald-950">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-900">Next Stock Code:</span>
              <span className="font-mono font-black text-sm text-slate-950 bg-white px-2 py-0.5 rounded border border-emerald-300 shadow-sm">
                {previewStockNo}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Stock Item Code Prefix
              </label>
              <input
                type="text"
                value={formData.stockItem?.prefix || 'STK'}
                onChange={(e) => handleStockItemChange('prefix', e.target.value.toUpperCase())}
                placeholder="e.g. STK"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Default prefix string for item codes (e.g. STK)</span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Next Sequence Number
              </label>
              <input
                type="number"
                min="1"
                value={formData.stockItem?.nextNumber || 101}
                onChange={(e) => handleStockItemChange('nextNumber', Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">Starting sequence number (e.g. 101 or 3521)</span>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: PRINT FORMAT & HEADER LAYOUT */}
      {(viewMode === 'all' || viewMode === 'print') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Settings */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-md space-y-4">
            <h3 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-3">
              <Printer className="w-4 h-4 text-amber-500" />
              Printed Document Titles & Layout Format
            </h3>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Print Header Title for Tax Invoice
              </label>
              <input
                type="text"
                value={formData.printFormat.invoiceTitle}
                onChange={(e) => handlePrintChange('invoiceTitle', e.target.value)}
                placeholder="e.g. TAX INVOICE"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Print Header Title for Estimate
              </label>
              <input
                type="text"
                value={formData.printFormat.estimateTitle}
                onChange={(e) => handlePrintChange('estimateTitle', e.target.value)}
                placeholder="e.g. ESTIMATE / QUOTATION"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-700 block">
                Custom Printed Number Format Template
              </label>
              <select
                value={formData.printFormat.printFormatPattern === 'DEFAULT' ? 'DEFAULT' : 'CUSTOM'}
                onChange={(e) => {
                  if (e.target.value === 'DEFAULT') {
                    handlePrintChange('printFormatPattern', 'DEFAULT');
                  } else {
                    handlePrintChange('printFormatPattern', '{PREFIX}-{FY}/{SEQ}');
                  }
                }}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="DEFAULT">Same as Standard Series Format</option>
                <option value="CUSTOM">Custom Printed Number Format Pattern</option>
              </select>

              {formData.printFormat.printFormatPattern !== 'DEFAULT' && (
                <div className="space-y-2 mt-2">
                  <input
                    type="text"
                    value={formData.printFormat.printFormatPattern}
                    onChange={(e) => handlePrintChange('printFormatPattern', e.target.value)}
                    placeholder="{PREFIX}-{FY}/{SEQ}"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono font-bold text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <div className="flex flex-wrap gap-1">
                    {tokens.map((tk) => (
                      <button
                        key={tk.label}
                        type="button"
                        onClick={() => handleInsertToken('print', tk.label)}
                        className="px-2 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded text-[10px] font-mono font-bold"
                      >
                        + {tk.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Thermal Receipt Mockup */}
          <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-xl text-white space-y-3">
            <h4 className="font-extrabold text-xs text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Live Thermal Receipt Print Mockup
            </h4>

            <div className="bg-white text-slate-950 p-4 rounded-xl font-mono text-xs space-y-3 shadow-inner border border-slate-300">
              <div className="text-center border-b border-dashed border-slate-400 pb-2 space-y-0.5">
                <h5 className="font-black text-sm uppercase tracking-wider">SUMANGALI JEWELLERS</h5>
                <p className="text-[9px] text-slate-600">Showroom #42, North Car Street, Chennai</p>
                <div className="inline-block bg-slate-900 text-amber-400 font-bold px-2 py-0.5 rounded text-[9px] uppercase tracking-widest mt-1">
                  {formData.printFormat.invoiceTitle || 'TAX INVOICE'}
                </div>
              </div>

              <div className="text-[10px] space-y-1 border-b border-dashed border-slate-400 pb-2">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-500">Invoice No:</span>
                  <span className="text-amber-900 font-extrabold bg-amber-50 px-1 rounded">
                    {previewInvoiceNo}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-sky-900">
                  <span className="text-slate-500">Estimate No:</span>
                  <span className="text-sky-900 font-extrabold bg-sky-50 px-1 rounded">
                    {previewEstimateNo}
                  </span>
                </div>
              </div>

              <div className="text-[10px] space-y-0.5 font-bold pt-1">
                <div className="flex justify-between text-xs font-black text-slate-950">
                  <span>SAMPLE BILL TOTAL:</span>
                  <span>₹56,279</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Save & Reset Bar */}
      <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-md">
        <button
          onClick={handleResetDefaults}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Factory Defaults</span>
        </button>

        <button
          onClick={handleSave}
          className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs rounded-xl shadow-md flex items-center gap-2 transition-all active:scale-98"
        >
          <Save className="w-4 h-4" />
          <span>Save Both Series Settings</span>
        </button>
      </div>
    </div>
  );
}
