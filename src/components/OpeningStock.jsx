import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { exportToExcel } from '../utils/exportUtils';
import { Archive, Plus, Search, Layers, Scale, DollarSign, Tag, Sparkles, Download, Upload, CheckCircle, FileText, Edit3, Trash2 } from 'lucide-react';

export default function OpeningStock() {
  const { 
    openingStock = [], 
    addOpeningStockItem, 
    deleteOpeningStockItem,
    deleteMultipleOpeningStockItems,
    bulkAddOpeningStock, 
    categories = [], 
    rates = {}, 
    numberingSettings = {}, 
    setActiveTab 
  } = useApp();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importedItems, setImportedItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMetalFilter, setSelectedMetalFilter] = useState('ALL'); // 'ALL' | 'Gold' | 'Silver'
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [editingItem, setEditingItem] = useState(null);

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

  const stockList = Array.isArray(openingStock) ? openingStock : [];

  const filteredStock = stockList.filter((s) => {
    const matchesSearch =
      (s.itemName && s.itemName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (s.jewelDetails && s.jewelDetails.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (s.code && s.code.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (s.category && s.category.toLowerCase().includes(searchTerm.toLowerCase()));

    const itemMetal = (s.metal || 'Gold').toLowerCase();
    const matchesMetal =
      selectedMetalFilter === 'ALL'
        ? true
        : selectedMetalFilter === 'Gold'
        ? (itemMetal.includes('gold') || !itemMetal)
        : itemMetal.includes('silver');

    return matchesSearch && matchesMetal;
  });

  // Sort stock items by numeric item code sequence in descending order (new higher numbers on top)
  const getItemCodeSeq = (item) => {
    const codeStr = String(item.code || item.id || '').trim();
    const match = codeStr.match(/(\d+)$/);
    return match ? parseInt(match[1], 10) : 0;
  };

  const sortedStock = [...filteredStock].sort((a, b) => {
    const seqA = getItemCodeSeq(a);
    const seqB = getItemCodeSeq(b);
    if (seqA !== seqB) {
      return seqB - seqA;
    }
    return String(b.code || '').localeCompare(String(a.code || ''), undefined, { numeric: true, sensitivity: 'base' });
  });

  const sortedImportedItems = [...importedItems].sort((a, b) => {
    const seqA = getItemCodeSeq(a);
    const seqB = getItemCodeSeq(b);
    if (seqA !== seqB) {
      return seqB - seqA;
    }
    return String(b.code || '').localeCompare(String(a.code || ''), undefined, { numeric: true, sensitivity: 'base' });
  });

  const totalStockValuation = filteredStock.reduce((sum, s) => sum + (Number(s.valuation) || 0), 0);
  const totalPieces = filteredStock.reduce((sum, s) => sum + (Number(s.pieces) || 0), 0);

  const totalGoldWeight = stockList
    .filter((s) => (s.metal || 'Gold').toLowerCase().includes('gold'))
    .reduce((sum, s) => sum + (Number(s.netWeight) || 0), 0);

  const totalSilverWeight = stockList
    .filter((s) => (s.metal || '').toLowerCase().includes('silver'))
    .reduce((sum, s) => sum + (Number(s.netWeight) || 0), 0);

  // Default Gold Category
  const defaultGoldCat = (categories || []).find((c) => c.code === 'G' && c.metal !== 'Silver') ||
                         (categories || []).find((c) => c.metal !== 'Silver') ||
                         { code: 'G', name: 'Gold ornament' };

  const [form, setForm] = useState({
    code: '',
    categoryCode: defaultGoldCat.code || 'G',
    categoryName: defaultGoldCat.name || 'Gold ornament',
    category: defaultGoldCat.name || 'Gold ornament',
    jewelDetails: '',
    itemName: '',
    metal: 'Gold',
    purity: '22K',
    pieces: '',
    grossWeight: '',
    netWeight: '',
    unitRate: ''
  });

  // Generate Next Unique Sequential Item Code (e.g. STK-101, STK-102, STK-151, STK-3520)
  const generateNextStockCode = (stock = []) => {
    const stockConfig = numberingSettings?.stockItem || {};
    const prefix = stockConfig.prefix || 'STK';
    const settingsSeq = Number(stockConfig.nextNumber) || 101;
    let maxNum = settingsSeq - 1;

    (stock || []).forEach((item) => {
      const codeStr = String(item.code || item.id || '').trim();
      const match = codeStr.match(/(\d+)$/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum && num < 1000000) {
          maxNum = num;
        }
      }
    });

    const nextSeq = maxNum + 1;
    return `${prefix}-${nextSeq}`;
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setShowAddModal(true);
  };

  const handleEditItem = (s) => {
    setEditingItem(s);
    setForm({
      code: s.code || s.id || '',
      categoryCode: s.categoryCode || 'G',
      categoryName: s.categoryName || s.category || 'Gold ornament',
      category: s.categoryName || s.category || 'Gold ornament',
      jewelDetails: s.jewelDetails || '',
      itemName: s.itemName || '',
      metal: s.metal || 'Gold',
      purity: s.purity || '22K',
      pieces: String(s.pieces || ''),
      grossWeight: String(s.grossWeight || ''),
      netWeight: String(s.netWeight || ''),
      unitRate: String(s.unitRate || '')
    });
    setShowAddModal(true);
  };

  const handleDeleteSingle = (s) => {
    if (window.confirm(`Are you sure you want to delete stock item ${s.code || s.itemName}?`)) {
      if (deleteOpeningStockItem) {
        deleteOpeningStockItem(s.id || s.code);
      }
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(s.id);
        return next;
      });
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    const allFilteredIds = filteredStock.map((s) => s.id);
    const isAllSelected = allFilteredIds.length > 0 && allFilteredIds.every((id) => selectedIds.has(id));
    if (isAllSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        allFilteredIds.forEach((id) => next.delete(id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        allFilteredIds.forEach((id) => next.add(id));
        return next;
      });
    }
  };

  const handleMassDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    if (window.confirm(`Are you sure you want to delete the ${selectedIds.size} selected stock items?`)) {
      if (deleteMultipleOpeningStockItems) {
        deleteMultipleOpeningStockItems(Array.from(selectedIds));
      }
      setSelectedIds(new Set());
    }
  };

  // Reset form when modal opens
  useEffect(() => {
    if (showAddModal && !editingItem) {
      const initCat = (categories || []).find((c) => c.code === 'G' && c.metal !== 'Silver') ||
                      (categories || []).find((c) => c.metal !== 'Silver') ||
                      { code: 'G', name: 'Gold ornament' };
      const catCode = initCat.code || 'G';
      const catName = initCat.name || 'Gold ornament';
      const catStr = `${catName} (${catCode})`;
      const autoCode = generateNextStockCode(openingStock);

      setForm({
        code: autoCode,
        categoryCode: catCode,
        categoryName: catName,
        category: catName,
        jewelDetails: '',
        itemName: catStr,
        metal: 'Gold',
        purity: '22K',
        pieces: '',
        grossWeight: '',
        netWeight: '',
        unitRate: rates?.gold22k ? String(rates.gold22k) : ''
      });
    }
  }, [showAddModal, editingItem, categories, rates, openingStock]);

  // Handle Category selection change
  const handleCategorySelect = (selCode) => {
    const matched = (categories || []).find((c) => c.code === selCode);
    const catName = matched ? matched.name : selCode;
    const catStr = catName ? (selCode ? `${catName} (${selCode})` : catName) : catName;
    const details = form.jewelDetails || '';
    const fullTitle = details.trim() ? (catStr ? `${catStr} - ${details.trim()}` : details.trim()) : catStr;
    setForm((prev) => ({
      ...prev,
      categoryCode: selCode,
      categoryName: catName,
      category: catName,
      itemName: fullTitle
    }));
  };

  // Download Excel / CSV Import Template with Pre-listed Dropdown Reference Values
  const handleDownloadTemplate = () => {
    const headers = [
      'Category Code',
      'Jewel Details / Spec',
      'Purity Grade',
      'Metal',
      'Pieces',
      'Gross Weight (g)',
      'Net Weight (g)',
      'Unit Rate (INR/g)'
    ];

    const sampleRows = [
      ['G', '22K Antique Lakshmi Haran', '22K', 'Gold', 1, 25.500, 24.800, ''],
      ['RG', '18K Diamond Ring', '18K', 'Gold', 2, 8.200, 7.900, ''],
      ['S', '925 Silver Bowl Set', '925', 'Silver', 1, 150.000, 148.500, '']
    ];

    const blankRow = ['', '', '', '', '', '', '', ''];
    const guideTitle = ['--- DROPDOWN DATA CODES REFERENCE GUIDE ---', '', '', '', '', '', '', ''];
    
    const catGuideRows = (categories || []).map((cat) => [
      `CAT_CODE: ${cat.code}`,
      `CAT_NAME: ${cat.name}`,
      `METAL: ${cat.metal}`,
      '', '', '', '', ''
    ]);

    const purityGuide = ['VALID_PURITIES:', '22K, 24K, 18K, 14K, 999, 925, Pt950', '', '', '', '', ''];
    const metalGuide = ['VALID_METALS:', 'Gold, Silver, Platinum', '', '', '', '', ''];

    const allRows = [
      ...sampleRows,
      blankRow,
      guideTitle,
      purityGuide,
      metalGuide,
      ...catGuideRows
    ];

    exportToExcel('Opening_Stock_Mass_Upload_Template.csv', headers, allRows);
  };

  // Mass Upload Excel/CSV File Parser (Supports CSV, TSV, Semicolon & Excel Exports)
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result || '';
        const lines = text.split(/\r\n|\n/).map((l) => l.trim()).filter(Boolean);
        if (lines.length === 0) {
          alert('Uploaded file is empty.');
          return;
        }

        // Auto-detect delimiter: comma, tab, or semicolon
        const sampleLine = lines[0];
        let delimiter = ',';
        if (sampleLine.includes('\t')) delimiter = '\t';
        else if (sampleLine.includes(';') && !sampleLine.includes(',')) delimiter = ';';

        const parseLine = (line) => {
          const result = [];
          let cur = '';
          let inQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === delimiter && !inQuotes) {
              result.push(cur.trim().replace(/^"|"$/g, ''));
              cur = '';
            } else {
              cur += char;
            }
          }
          result.push(cur.trim().replace(/^"|"$/g, ''));
          return result;
        };

        const headerLine = parseLine(lines[0]);
        const codeIdx = headerLine.findIndex((h) => h.toLowerCase().includes('item code') || (h.toLowerCase().includes('code') && !h.toLowerCase().includes('cat') && !h.toLowerCase().includes('category')));
        const catIdx = headerLine.findIndex((h) => h.toLowerCase().includes('category') || h.toLowerCase().includes('cat'));
        const detailsIdx = headerLine.findIndex((h) => h.toLowerCase().includes('jewel') || h.toLowerCase().includes('spec') || h.toLowerCase().includes('detail') || h.toLowerCase().includes('desc') || h.toLowerCase().includes('name'));
        const purityIdx = headerLine.findIndex((h) => h.toLowerCase().includes('purity') || h.toLowerCase().includes('karat') || h.toLowerCase().includes('grade'));
        const metalIdx = headerLine.findIndex((h) => h.toLowerCase().includes('metal'));
        const pcsIdx = headerLine.findIndex((h) => h.toLowerCase().includes('piece') || h.toLowerCase().includes('pcs') || h.toLowerCase().includes('qty') || h.toLowerCase().includes('count'));
        const grossIdx = headerLine.findIndex((h) => h.toLowerCase().includes('gross'));
        const netIdx = headerLine.findIndex((h) => h.toLowerCase().includes('net'));
        const rateIdx = headerLine.findIndex((h) => h.toLowerCase().includes('rate') || h.toLowerCase().includes('price') || h.toLowerCase().includes('unit'));

        // Prepare sequential item code sequence generator using Auto Numbering Settings
        const stockConfig = numberingSettings?.stockItem || {};
        const prefix = stockConfig.prefix || 'STK';
        const settingsSeq = Number(stockConfig.nextNumber) || 101;
        let currentNum = settingsSeq - 1;
        const usedCodes = new Set((openingStock || []).map((s) => String(s.code || '').toUpperCase().trim()));

        (openingStock || []).forEach((item) => {
          const match = String(item.code || '').trim().match(/(\d+)$/);
          if (match) {
            const num = parseInt(match[1], 10);
            if (!isNaN(num) && num > currentNum && num < 1000000) {
              currentNum = num;
            }
          }
        });

        const parsed = [];

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i];
          if (
            !line ||
            line.startsWith('---') ||
            line.startsWith('===') ||
            line.startsWith('VALID_') ||
            line.startsWith('CAT_CODE') ||
            line.toLowerCase().includes('reference') ||
            line.toLowerCase().includes('configured categories')
          ) {
            continue;
          }

          const cols = parseLine(line);
          if (cols.length === 0 || cols.every((c) => !c)) continue;

          const rawCode = codeIdx >= 0 ? cols[codeIdx] || '' : '';
          const rawCat = cols[catIdx >= 0 ? catIdx : (codeIdx >= 0 ? 1 : 0)] || 'G';
          const rawDetails = cols[detailsIdx >= 0 ? detailsIdx : (codeIdx >= 0 ? 2 : 1)] || '';
          const rawPurity = cols[purityIdx >= 0 ? purityIdx : (codeIdx >= 0 ? 3 : 2)] || '22K';
          const rawMetal = cols[metalIdx >= 0 ? metalIdx : (codeIdx >= 0 ? 4 : 3)] || '';
          const rawPcs = cols[pcsIdx >= 0 ? pcsIdx : (codeIdx >= 0 ? 5 : 4)] || '1';
          const rawGross = cols[grossIdx >= 0 ? grossIdx : (codeIdx >= 0 ? 6 : 5)] || '0';
          const rawNet = cols[netIdx >= 0 ? netIdx : (codeIdx >= 0 ? 7 : 6)] || rawGross;
          const rawRate = cols[rateIdx >= 0 ? rateIdx : (codeIdx >= 0 ? 8 : 7)] || '0';

          if ((rawCode && (rawCode.includes('VALID_') || rawCode.includes('CAT_CODE'))) || rawCat.includes('VALID_') || rawCat.includes('CAT_CODE')) {
            continue;
          }

          const matchedCat = (categories || []).find((c) => c.code.toUpperCase() === rawCat.toUpperCase() || c.name.toLowerCase() === rawCat.toLowerCase()) ||
                             (categories || []).find((c) => c.code === 'G') ||
                             { code: 'G', name: 'Gold ornament' };

          const catCode = matchedCat.code;
          const catName = matchedCat.name;
          const purityUpper = rawPurity.toUpperCase();

          let metal = rawMetal;
          if (!metal) {
            if (purityUpper === '999' || purityUpper === '925' || purityUpper.includes('SILVER')) metal = 'Silver';
            else if (purityUpper.includes('PT') || purityUpper.includes('PLATINUM')) metal = 'Platinum';
            else metal = 'Gold';
          }

          const pcs = Math.max(1, Number(rawPcs) || 1);
          const gross = Number(rawGross) || 0;
          const net = Number(rawNet) || gross;
          const rate = Number(rawRate) || (metal === 'Silver' ? (rates?.silver999 || 85) : (rates?.gold22k || 6830));
          const valuation = net * rate;

          // Auto-generate sequential item code if not supplied in uploaded file
          let itemCode = rawCode ? rawCode.trim() : '';
          if (!itemCode || usedCodes.has(itemCode.toUpperCase())) {
            do {
              currentNum++;
              itemCode = `${prefix}-${currentNum}`;
            } while (usedCodes.has(itemCode.toUpperCase()));
          }
          usedCodes.add(itemCode.toUpperCase());

          const catStr = `${catName} (${catCode})`;
          const jewelDetails = rawDetails || `${metal} ${rawPurity} Stock Item`;
          const itemName = `${catStr} - ${jewelDetails}`;

          parsed.push({
            id: itemCode,
            code: itemCode,
            categoryCode: catCode,
            categoryName: catName,
            category: catName,
            jewelDetails,
            itemName,
            metal,
            purity: rawPurity || '22K',
            pieces: pcs,
            grossWeight: gross,
            netWeight: net,
            unitRate: rate,
            valuation
          });
        }

        if (parsed.length === 0) {
          alert('No valid stock items found in the uploaded file. Please check file format.');
          return;
        }

        setImportedItems(parsed);
        setShowImportModal(true);
      } catch (err) {
        console.error('CSV import parsing error:', err);
        alert('Error parsing CSV file. Please check file format.');
      }
    };

    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const confirmBulkImport = () => {
    if (importedItems.length === 0) return;

    if (bulkAddOpeningStock) {
      bulkAddOpeningStock(importedItems);
    } else {
      importedItems.forEach((item) => addOpeningStockItem(item));
    }
    setShowImportModal(false);
    setImportedItems([]);
  };

  const handleCreate = (e) => {
    e.preventDefault();
    const gross = Number(form.grossWeight) || 0;
    const net = Number(form.netWeight) || gross;
    const pcs = Number(form.pieces) || 1;
    const rate = Number(form.unitRate) || 0;
    const valuation = net * rate;

    const catStr = form.categoryName ? (form.categoryCode ? `${form.categoryName} (${form.categoryCode})` : form.categoryName) : form.category;
    const finalItemName = form.itemName.trim() || (form.jewelDetails.trim() ? `${catStr} - ${form.jewelDetails.trim()}` : catStr);

    const autoCode = form.code || generateNextStockCode(openingStock);
    const codeToUse = editingItem ? (editingItem.code || editingItem.id || autoCode) : autoCode;
    const idToUse = editingItem ? editingItem.id : codeToUse;

    const newItem = {
      id: idToUse,
      code: codeToUse,
      categoryCode: form.categoryCode || 'G',
      categoryName: form.categoryName || form.category || 'Gold ornament',
      category: form.categoryName || form.category || 'Gold ornament',
      jewelDetails: form.jewelDetails || '',
      itemName: finalItemName,
      metal: form.metal,
      purity: form.purity,
      pieces: pcs,
      grossWeight: gross,
      netWeight: net,
      unitRate: rate,
      valuation
    };

    addOpeningStockItem(newItem);
    setShowAddModal(false);
    setEditingItem(null);
  };

  // Export Opening Stock Register to Excel-compatible CSV
  const handleExportRegister = () => {
    const headers = [
      'Item Code',
      'Category Code',
      'Category Name',
      'Jewel Details / Spec',
      'Full Item Title',
      'Metal',
      'Purity Grade',
      'Pieces',
      'Gross Weight (g)',
      'Net Weight (g)',
      'Unit Rate (INR/g)',
      'Valuation (INR)'
    ];

    const rows = sortedStock.map((s) => [
      s.code || '',
      s.categoryCode || '',
      s.categoryName || s.category || '',
      s.jewelDetails || '',
      s.itemName || '',
      s.metal || 'Gold',
      s.purity || '22K',
      s.pieces || 1,
      s.grossWeight || 0,
      s.netWeight || 0,
      s.unitRate || 0,
      s.valuation || 0
    ]);

    exportToExcel(`Opening_Stock_Register_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
  };

  const availableCategories = (categories || []).filter((c) => {
    const isSilver = form.metal === 'Silver' || form.purity === '999' || form.purity === '925';
    return isSilver ? c.metal === 'Silver' : c.metal !== 'Silver';
  });

  return (
    <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 max-w-full xl:max-w-7xl mx-auto space-y-5 pb-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-5 rounded-2xl shadow-md border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Archive className="w-6 h-6 text-amber-400" />
            <h1 className="text-xl font-bold tracking-wide">Opening Stock Register</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">Configure & manage initial store stock inventory, weights & valuation</p>
        </div>

        {/* Action Controls: Export Excel Register | Download Template | Mass Upload | Add Single Item */}
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.size > 0 && (
            <button
              onClick={handleMassDeleteSelected}
              className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold px-3.5 py-2 rounded-xl text-xs shadow cursor-pointer transition-all active:scale-95 border border-rose-500 animate-in fade-in"
              title="Delete all selected stock items"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Selected ({selectedIds.size})</span>
            </button>
          )}

          <button
            onClick={handleExportRegister}
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-3.5 py-2 rounded-xl text-xs shadow cursor-pointer transition-all active:scale-95"
            title="Export current Opening Stock Register to Excel CSV file"
          >
            <FileText className="w-4 h-4 text-slate-950" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={handleDownloadTemplate}
            className="flex items-center gap-1.5 bg-emerald-800/80 hover:bg-emerald-800 text-emerald-200 border border-emerald-600 font-extrabold px-3.5 py-2 rounded-xl text-xs shadow cursor-pointer transition-all active:scale-95"
            title="Download Excel / CSV upload template with pre-filled dropdown reference guide"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Download Excel Template</span>
          </button>

          <label className="flex items-center gap-1.5 bg-indigo-900/80 hover:bg-indigo-900 text-indigo-200 border border-indigo-600 font-extrabold px-3.5 py-2 rounded-xl text-xs shadow cursor-pointer transition-all active:scale-95">
            <Upload className="w-4 h-4 text-indigo-400" />
            <span>Mass Upload Stock</span>
            <input
              type="file"
              accept=".csv, .xlsx, .txt"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold px-4 py-2 rounded-xl shadow-lg transition-all text-xs cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Add Single Item</span>
          </button>
        </div>
      </div>

      {/* Summary Cards with Gold & Silver Net Weights Splitted Separately */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Opening Stock Valuation</p>
            <p className="text-xl font-black text-slate-900 mt-1">₹{formatMoney(totalStockValuation)}</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Gold Stock (Net Wt)</p>
            <p className="text-xl font-black text-amber-600 mt-1">{formatWeight(totalGoldWeight)} g</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <Scale className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Silver Stock (Net Wt)</p>
            <p className="text-xl font-black text-slate-700 mt-1">{formatWeight(totalSilverWeight)} g</p>
          </div>
          <div className="p-3 bg-slate-100 text-slate-600 rounded-lg">
            <Scale className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Stock Items</p>
            <p className="text-xl font-black text-slate-900 mt-1">{totalPieces} Pcs</p>
          </div>
          <div className="p-3 bg-slate-100 text-slate-700 rounded-lg">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter / Search Bar with Gold & Silver Metal Filter */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto flex-1">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search stock by item name, jewel details, item code or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-sm bg-transparent outline-none text-slate-800 placeholder-slate-400"
          />
        </div>

        {/* Metal Filter Pills (All Metals | Gold | Silver) */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 self-stretch md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setSelectedMetalFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
              selectedMetalFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            All Metals
          </button>
          <button
            type="button"
            onClick={() => setSelectedMetalFilter('Gold')}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1 ${
              selectedMetalFilter === 'Gold'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-600 hover:text-amber-900 hover:bg-amber-100/60'
            }`}
          >
            🟡 Gold
          </button>
          <button
            type="button"
            onClick={() => setSelectedMetalFilter('Silver')}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1 ${
              selectedMetalFilter === 'Silver'
                ? 'bg-slate-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            ⚪ Silver
          </button>
        </div>
      </div>

      {/* Stock Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
              <tr>
                <th className="px-3 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={filteredStock.length > 0 && filteredStock.every((s) => selectedIds.has(s.id))}
                    onChange={handleSelectAll}
                    className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 accent-amber-600 cursor-pointer"
                    title="Select / Deselect All Items"
                  />
                </th>
                <th className="px-4 py-3">Item Code</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Jewel Details / Spec</th>
                <th className="px-4 py-3">Metal / Purity</th>
                <th className="px-4 py-3 text-center">Pieces</th>
                <th className="px-4 py-3 text-right">Gross Wt</th>
                <th className="px-4 py-3 text-right">Net Wt</th>
                <th className="px-4 py-3 text-right">Unit Rate</th>
                <th className="px-4 py-3 text-right">Valuation (₹)</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {sortedStock.map((s) => (
                <tr key={s.id} className={`hover:bg-amber-50/50 transition-colors ${selectedIds.has(s.id) ? 'bg-amber-50/80' : ''}`}>
                  <td className="px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(s.id)}
                      onChange={() => handleToggleSelect(s.id)}
                      className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 accent-amber-600 cursor-pointer"
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-slate-600">{s.code}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs inline-flex items-center gap-1">
                      <Tag className="w-3 h-3 text-amber-600" />
                      {s.categoryCode ? `${s.categoryCode} - ${s.categoryName || s.category}` : s.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {s.jewelDetails ? (
                      <span className="text-slate-900 font-extrabold">{s.jewelDetails}</span>
                    ) : (
                      <span className="text-slate-700 font-bold">{s.itemName}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded font-bold text-xs ${
                      (s.metal || 'Gold').toLowerCase().includes('silver')
                        ? 'bg-slate-100 text-slate-800 border border-slate-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}>
                      {s.metal} {s.purity}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-slate-800">{s.pieces}</td>
                  <td className="px-4 py-3 text-right font-medium text-slate-700">{formatWeight(s.grossWeight)} g</td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">{formatWeight(s.netWeight)} g</td>
                  <td className="px-4 py-3 text-right text-slate-600">₹{formatMoney(s.unitRate)}</td>
                  <td className="px-4 py-3 text-right font-black text-slate-900">₹{formatMoney(s.valuation)}</td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEditItem(s)}
                        className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer border border-amber-300 shadow-xs"
                        title="Edit Stock Item"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-800" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSingle(s)}
                        className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer border border-rose-200"
                        title="Delete Stock Item"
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

      {/* Bulk Import Preview Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-full sm:max-w-4xl w-full p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[85dvh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Upload className="w-5 h-5 text-indigo-600" />
                  Bulk Excel Stock Import Preview
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Extracted {importedItems.length} stock items from Excel/CSV file with automatic dropdown mapping
                </p>
              </div>
              <button
                onClick={() => setShowImportModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg px-2 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="bg-indigo-50 border border-indigo-200 p-3 rounded-xl">
                <p className="text-xs font-bold text-indigo-700">Total Items to Import</p>
                <p className="text-lg font-black text-indigo-950 mt-0.5">{importedItems.length} Items</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl">
                <p className="text-xs font-bold text-amber-800">Total Gold Net Weight</p>
                <p className="text-lg font-black text-amber-950 mt-0.5">
                  {importedItems.reduce((s, i) => s + (i.metal === 'Gold' ? i.netWeight : 0), 0).toFixed(2)} g
                </p>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
                <p className="text-xs font-bold text-emerald-800">Total Stock Valuation</p>
                <p className="text-lg font-black text-emerald-950 mt-0.5">
                  ₹{importedItems.reduce((s, i) => s + (i.valuation || 0), 0).toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            {/* Preview Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl flex-1 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-amber-300 font-black uppercase text-[10px] sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-center">#</th>
                    <th className="px-3 py-2">Item Code</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2">Jewel Details / Spec</th>
                    <th className="px-3 py-2">Purity / Metal</th>
                    <th className="px-3 py-2 text-center">Pieces</th>
                    <th className="px-3 py-2 text-right">Gross Wt (g)</th>
                    <th className="px-3 py-2 text-right">Net Wt (g)</th>
                    <th className="px-3 py-2 text-right">Rate (₹/g)</th>
                    <th className="px-3 py-2 text-right">Valuation (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {sortedImportedItems.map((item, idx) => (
                    <tr key={idx} className="hover:bg-amber-50/50">
                      <td className="px-3 py-2 text-center font-bold text-slate-500 font-mono">{idx + 1}</td>
                      <td className="px-3 py-2 font-mono font-bold text-slate-800">{item.code}</td>
                      <td className="px-3 py-2 font-semibold">
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[10px]">
                          {item.categoryCode} - {item.categoryName}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-bold text-slate-900">{item.jewelDetails}</td>
                      <td className="px-3 py-2">
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                          {item.metal} ({item.purity})
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center font-bold">{item.pieces}</td>
                      <td className="px-3 py-2 text-right font-mono">{item.grossWeight.toFixed(3)}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">{item.netWeight.toFixed(3)}</td>
                      <td className="px-3 py-2 text-right font-mono">₹{item.unitRate}</td>
                      <td className="px-3 py-2 text-right font-mono font-black text-emerald-900">
                        ₹{item.valuation?.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200 shrink-0">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmBulkImport}
                className="px-6 py-2 text-xs font-extrabold bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Confirm & Import {importedItems.length} Stock Items</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Stock Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Archive className="w-5 h-5 text-amber-500" />
                Add Opening Stock Item
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg px-2"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1 flex items-center justify-between">
                    <span>Item Code</span>
                    <span className="text-[10px] text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded font-extrabold border border-amber-300">
                      🔒 Auto-Generated
                    </span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={form.code || generateNextStockCode(openingStock)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-sm font-mono font-black bg-slate-100 text-slate-700 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Purity Grade <span className="text-rose-600 font-bold">*</span>
                  </label>
                  <select
                    value={form.purity}
                    onChange={(e) => {
                      const newPurity = e.target.value;
                      let metal = 'Gold';
                      let defaultRate = rates?.gold22k || 6830;
                      if (newPurity === '24K') { metal = 'Gold'; defaultRate = rates?.gold24k || rates?.gold22k || 7450; }
                      else if (newPurity === '18K') { metal = 'Gold'; defaultRate = rates?.gold18k || Math.round((rates?.gold24k || 7450) * (18 / 24)); }
                      else if (newPurity === '14K') { metal = 'Gold'; defaultRate = rates?.gold14k || Math.round((rates?.gold24k || 7450) * (14 / 24)); }
                      else if (newPurity === '999') { metal = 'Silver'; defaultRate = rates?.silver999 || rates?.silver || 85; }
                      else if (newPurity === '925') { metal = 'Silver'; defaultRate = rates?.silver925 || rates?.silver || 80; }
                      // BUG FIX: Was reading rates.platinum (wrong key) — correct key is rates.platinumPt950
                      else if (newPurity === 'Pt950') { metal = 'Platinum'; defaultRate = rates?.platinumPt950 || 3800; }
                      setForm((prev) => ({ ...prev, purity: newPurity, metal, unitRate: String(defaultRate) }));
                    }}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-bold bg-white text-slate-900 focus:ring-2 focus:ring-amber-500"
                    required
                  >
                    <option value="22K">22K Gold (Standard 916)</option>
                    <option value="24K">24K Pure Gold (999)</option>
                    <option value="18K">18K Gold (750)</option>
                    <option value="14K">14K Gold (585)</option>
                    <option value="999">Silver 999 Fine</option>
                    <option value="925">Silver 925 Sterling</option>
                    <option value="Pt950">Platinum Pt950</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-amber-600" />
                  Category <span className="text-rose-600 font-bold">*</span>
                </label>
                <select
                  value={form.categoryCode}
                  onChange={(e) => handleCategorySelect(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-bold bg-amber-50/40 text-slate-900 focus:ring-2 focus:ring-amber-500"
                  required
                >
                  <option value="">-- Select Category --</option>
                  {availableCategories.map((cat, idx) => (
                    <option key={cat.code} value={cat.code}>
                      {idx + 1}. {cat.code} - {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Jewel Details / Spec <span className="text-rose-600 font-bold">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter jewel details / specification"
                  value={form.jewelDetails}
                  onChange={(e) => {
                    const details = e.target.value;
                    const catStr = `${form.categoryName} (${form.categoryCode})`;
                    const fullTitle = details.trim() ? `${catStr} - ${details.trim()}` : catStr;
                    setForm((prev) => ({ ...prev, jewelDetails: details, itemName: fullTitle }));
                  }}
                  className={`w-full p-2.5 border rounded-xl text-sm font-semibold focus:ring-2 focus:ring-amber-500 outline-none ${
                    !form.jewelDetails?.trim() ? 'border-rose-300 bg-rose-50/10' : 'border-slate-300 bg-white'
                  }`}
                />
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Pieces</label>
                  <input
                    type="number"
                    required
                    placeholder="0"
                    value={form.pieces}
                    onChange={(e) => setForm({ ...form, pieces: e.target.value })}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm font-bold text-center"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Gross Wt (g)</label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    placeholder="0.000"
                    value={form.grossWeight}
                    onChange={(e) => {
                      const grossVal = e.target.value;
                      setForm((prev) => {
                        const prevGross = prev.grossWeight;
                        const prevNet = prev.netWeight;
                        const shouldAutoFill = !prevNet || Number(prevNet) === 0 || prevNet === prevGross;
                        return {
                          ...prev,
                          grossWeight: grossVal,
                          netWeight: shouldAutoFill ? grossVal : prevNet
                        };
                      });
                    }}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Net Wt (g)</label>
                  <input
                    type="number"
                    step="0.001"
                    placeholder="0.000"
                    value={form.netWeight}
                    onChange={(e) => setForm({ ...form, netWeight: e.target.value })}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Rate (₹/g)</label>
                  <input
                    type="number"
                    required
                    placeholder="0"
                    value={form.unitRate}
                    onChange={(e) => setForm({ ...form, unitRate: e.target.value })}
                    className="w-full p-2 border border-slate-300 rounded-lg text-sm font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-bold bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 rounded-xl shadow-md cursor-pointer transition-all active:scale-95"
                >
                  Save Stock Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
