import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform
} from 'react-native';
import { useApp } from '../context/AppContext';
import {
  BookOpen,
  Calendar,
  Search,
  RotateCcw,
  Eye,
  Edit3,
  IndianRupee,
  Wallet,
  CreditCard,
  Scale,
  AlertCircle,
  Download
} from 'lucide-react-native';
import { getInvoicesByDate } from '../services/firestoreService';
import { calculateOldGoldIntakeWeight, isEstimateDoc } from '../utils/jewelleryMath';
import { exportToExcel } from '../utils/exportUtils';

const roundMoney = (num) => {
  const n = Number(num) || 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
};

function formatCurrency(amount, includeSymbol = true) {
  const rounded = roundMoney(amount);
  const formattedStr = rounded.toLocaleString('en-IN', {
    minimumFractionDigits: rounded % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  });
  return includeSymbol ? `₹${formattedStr}` : formattedStr;
}

export default function DayBook({ onViewReceipt }) {
  const { bills = [], purchases = [], loadInvoiceForEditing, setPrintedInvoice } = useApp();
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [invoices, setInvoices] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [docFilter, setDocFilter] = useState('ALL'); // 'ALL' | 'invoice' | 'estimate' | 'purchase'
  const [viewMode, setViewMode] = useState('ALV'); // 'ALV' | 'CARD'
  const [sortField, setSortField] = useState('time');
  const [sortOrder, setSortOrder] = useState('desc');
  const [expandedRows, setExpandedRows] = useState({});
  const [allExpanded, setAllExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const fetchDayBook = async (dateStr) => {
    setIsLoading(true);
    try {
      const remoteData = await getInvoicesByDate(dateStr).catch(() => []);
      
      // Filter live bills from AppContext
      const parts = (dateStr || '').split('-');
      const y = parts[0], m = parts[1], d = parts[2];
      const dObj = parts.length === 3 ? new Date(Number(y), Number(m) - 1, Number(d)) : new Date();
      const targetStr1 = !isNaN(dObj.getTime()) ? dObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
      const targetStr2 = !isNaN(dObj.getTime()) ? dObj.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
      const targetStr3 = (d && m && y) ? `${d.padStart(2, '0')}-${m.padStart(2, '0')}-${y}` : '';

      const localMatchedBills = (bills || []).filter((inv) => {
        if (!dateStr) return true;
        if (inv.date) {
          const invDateClean = String(inv.date).trim();
          if (targetStr1 && invDateClean.toLowerCase() === targetStr1.toLowerCase()) return true;
          if (targetStr2 && invDateClean === targetStr2) return true;
          if (targetStr3 && invDateClean === targetStr3) return true;
          if (invDateClean.startsWith(dateStr)) return true;
          try {
            const parsed = new Date(invDateClean);
            if (!isNaN(parsed.getTime()) && parsed.toISOString().split('T')[0] === dateStr) return true;
          } catch (e) {}
        }
        if (inv.createdAt) {
          const cDate = inv.createdAt?.toDate ? inv.createdAt.toDate() : new Date(inv.createdAt);
          if (!isNaN(cDate.getTime()) && cDate.toISOString().split('T')[0] === dateStr) return true;
        }
        return false;
      });

      const localMatchedPurchases = (purchases || []).filter((p) => {
        if (!dateStr) return true;
        const pDate = p.date || '';
        if (pDate) {
          const pDateClean = String(pDate).trim();
          if (targetStr1 && pDateClean.toLowerCase() === targetStr1.toLowerCase()) return true;
          if (targetStr2 && pDateClean === targetStr2) return true;
          if (targetStr3 && pDateClean === targetStr3) return true;
          if (pDateClean.startsWith(dateStr)) return true;
          try {
            const parsed = new Date(pDateClean);
            if (!isNaN(parsed.getTime()) && parsed.toISOString().split('T')[0] === dateStr) return true;
          } catch (e) {}
        }
        return false;
      }).map((p) => ({
        ...p,
        id: p.id || p.invoiceNo,
        docType: 'purchase',
        customer: { name: p.supplier || 'Vendor Supplier', phone: p.gstin ? `GSTIN: ${p.gstin}` : '' },
        totals: { grandTotal: p.totalAmount || p.amount || 0 },
        payments: { cash: p.paymentStatus === 'PAID' ? (p.totalAmount || 0) : 0, credit: p.paymentStatus !== 'PAID' ? (p.totalAmount || 0) : 0 },
        status: p.paymentStatus || 'PAID'
      }));

      // Merge localMatched and remoteData removing duplicates by invoiceNo / id
      const combinedMap = new Map();
      [...localMatchedBills, ...localMatchedPurchases, ...(remoteData || [])].forEach((item) => {
        const key = item.id || item.invoiceNo;
        if (key && !combinedMap.has(key)) {
          combinedMap.set(key, item);
        }
      });

      setInvoices(Array.from(combinedMap.values()));
    } catch (error) {
      console.error('Error loading Day Book:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDayBook(selectedDate);
  }, [selectedDate, bills, purchases]);

  // Filtered Invoices & Purchase Vouchers
  const filteredInvoices = invoices.filter((inv) => {
    const isEst = isEstimateDoc(inv);
    const isPurch = inv.docType === 'purchase';

    if (docFilter === 'invoice' && (isEst || isPurch)) return false;
    if (docFilter === 'estimate' && (!isEst || isPurch)) return false;
    if (docFilter === 'purchase' && !isPurch) return false;

    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const invNo = (inv.invoiceNo || '').toLowerCase();
    const custName = (inv.customer?.name || inv.supplier || '').toLowerCase();
    const custPhone = (inv.customer?.phone || inv.gstin || '').toLowerCase();
    return invNo.includes(q) || custName.includes(q) || custPhone.includes(q);
  });

  const toggleRowExpand = (invId) => {
    setExpandedRows((prev) => ({
      ...prev,
      [invId]: !prev[invId]
    }));
  };

  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedRows({});
      setAllExpanded(false);
    } else {
      const allMap = {};
      filteredInvoices.forEach((inv) => {
        const key = inv.id || inv.invoiceNo;
        if (key) allMap[key] = true;
      });
      setExpandedRows(allMap);
      setAllExpanded(true);
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const sortedInvoices = [...filteredInvoices].sort((a, b) => {
    let valA = '';
    let valB = '';
    if (sortField === 'time') {
      valA = a.time || (a.createdAt?.toDate ? a.createdAt.toDate().toISOString() : '');
      valB = b.time || (b.createdAt?.toDate ? b.createdAt.toDate().toISOString() : '');
    } else if (sortField === 'invoiceNo') {
      valA = a.invoiceNo || '';
      valB = b.invoiceNo || '';
    } else if (sortField === 'customer') {
      valA = a.customer?.name || '';
      valB = b.customer?.name || '';
    } else if (sortField === 'total') {
      valA = Number(a.totals?.grandTotal || a.totals?.grossTotalInclTax || a.totals?.netPayableAmount || 0);
      valB = Number(b.totals?.grandTotal || b.totals?.grossTotalInclTax || b.totals?.netPayableAmount || 0);
    } else if (sortField === 'credit') {
      valA = Number(a.payments?.credit || a.payment?.creditPaid || 0);
      valB = Number(b.payments?.credit || b.payment?.creditPaid || 0);
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  // Metric Summary Calculations (based on filteredInvoices)
  const grossSalesToday = roundMoney(
    filteredInvoices.reduce((sum, inv) => sum + (Number(inv.totals?.grandTotal || inv.totals?.grossTotalInclTax || inv.totals?.netPayableAmount) || 0), 0)
  );

  const cashInDrawer = roundMoney(
    filteredInvoices.reduce((sum, inv) => sum + (Number(inv.payments?.cash || inv.payment?.cashPaid) || 0), 0)
  );

  const upiCardCollection = roundMoney(
    filteredInvoices.reduce((sum, inv) => sum + (Number(inv.payments?.upi || 0) + Number(inv.payments?.card || 0) || Number(inv.payment?.upiCardPaid) || 0), 0)
  );

  const creditOutstandingToday = roundMoney(
    filteredInvoices.reduce((sum, inv) => sum + (Number(inv.payments?.credit || inv.payment?.creditPaid) || 0), 0)
  );

  const oldGoldIntakeGrams = filteredInvoices.reduce((sum, inv) => sum + calculateOldGoldIntakeWeight(inv), 0);

  // Sales Inventory Aggregations
  const totalSalesQty = filteredInvoices.reduce((sum, inv) => {
    if (inv.docType === 'purchase') return sum;
    const items = inv.items || inv.purchaseItems || [];
    return sum + items.length;
  }, 0);

  const totalSalesNetWeight = filteredInvoices.reduce((sum, inv) => {
    if (inv.docType === 'purchase') return sum;
    const items = inv.items || inv.purchaseItems || [];
    return sum + items.reduce((iSum, item) => iSum + (Number(item.netWeight) || 0), 0);
  }, 0);

  // Purchase Inventory Aggregations (Refinery Vendor Purchases + Old Gold Scrap Intakes)
  const totalPurchaseQty = filteredInvoices.reduce((sum, inv) => {
    if (inv.docType === 'purchase') {
      const items = inv.items || [];
      return sum + (items.length || 1);
    }
    const ogItems = inv.oldGold?.items || [];
    return sum + ogItems.length;
  }, 0);

  const totalPurchaseNetWeight = filteredInvoices.reduce((sum, inv) => {
    if (inv.docType === 'purchase') {
      return sum + (Number(inv.netWeight) || 0);
    }
    return sum + calculateOldGoldIntakeWeight(inv);
  }, 0);

  const handleExportExcel = () => {
    const headers = ['Date', 'Time', 'Document Type', 'Invoice / Est No', 'Customer Name', 'Phone', 'Items Count', 'Trade-In Wt (g)', 'Bill Total (INR)', 'Cash Paid', 'UPI / Card Paid', 'Credit Due'];
    const rows = sortedInvoices.map((inv) => [
      inv.date || selectedDate,
      inv.time || '',
      inv.docType === 'estimate' ? 'Estimate' : 'Tax Invoice',
      inv.invoiceNo || '',
      inv.customer?.name || 'Walk-in',
      inv.customer?.phone || '',
      inv.items?.length || 0,
      calculateOldGoldIntakeWeight(inv),
      inv.totals?.grandTotal || inv.totals?.grossTotalInclTax || inv.totals?.netPayableAmount || 0,
      inv.payments?.cash || inv.payment?.cashPaid || 0,
      (Number(inv.payments?.upi || 0) + Number(inv.payments?.card || 0)) || inv.payment?.upiCardPaid || 0,
      inv.payments?.credit || inv.payment?.creditPaid || 0
    ]);
    exportToExcel(`Day_Book_ALV_Register_${selectedDate}.csv`, headers, rows);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 160 }}>
      {/* HEADER CONTROLS BAR (NON-OVERLAPPING RESPONSIVE HEADER) */}
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View style={styles.headerTextGroup}>
            <View style={styles.headerIcon}>
              <BookOpen color="#FFD700" size={18} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                Day Book & Sales Register
              </Text>
              <Text
                style={styles.headerSub}
                numberOfLines={1}
                {...(Platform.OS === 'web' ? { className: 'hidden sm:block text-xs text-slate-500 truncate' } : {})}
              >
                Enterprise ALV transaction logs & financial summary
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <TouchableOpacity
              style={[styles.refreshBtn, { backgroundColor: '#E8F5E9', borderColor: '#C8E6C9' }]}
              onPress={handleExportExcel}
              {...(Platform.OS === 'web' ? { className: 'shrink-0 cursor-pointer' } : {})}
            >
              <Download color="#2E7D32" size={15} />
              <Text
                style={[styles.refreshBtnText, { color: '#2E7D32' }]}
                {...(Platform.OS === 'web' ? { className: 'hidden sm:inline ml-1' } : {})}
              >
                Excel Export
              </Text>
            </TouchableOpacity>

            {/* Refresh Button */}
            <TouchableOpacity
              style={styles.refreshBtn}
              onPress={() => fetchDayBook(selectedDate)}
              {...(Platform.OS === 'web' ? { className: 'shrink-0 self-start' } : {})}
            >
              <RotateCcw color="#00897B" size={15} />
              <Text
                style={styles.refreshBtnText}
                {...(Platform.OS === 'web' ? { className: 'hidden sm:inline ml-1' } : {})}
              >
                Refresh
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Date Picker, Document View & Search Filter */}
        <View style={styles.filterRow}>
          <View style={styles.datePickerWrapper}>
            <Calendar color="#00897B" size={16} />
            {Platform.OS === 'web' ? (
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontWeight: '600',
                  fontSize: '13px',
                  color: '#0B3C36',
                  outline: 'none',
                  cursor: 'pointer',
                  width: '100%',
                  fontFamily: 'inherit',
                  marginLeft: '6px'
                }}
              />
            ) : (
              <TextInput
                style={styles.dateInput}
                value={selectedDate}
                onChangeText={(val) => setSelectedDate(val)}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#64748b"
              />
            )}
          </View>

          {/* Document Type View Dropdown */}
          <View style={{ justifyContent: 'center' }}>
            {Platform.OS === 'web' ? (
              <select
                value={docFilter}
                onChange={(e) => setDocFilter(e.target.value)}
                style={{
                  border: '1px solid #D1E7E4',
                  borderRadius: '10px',
                  backgroundColor: '#FFFBEB',
                  color: '#0B3C36',
                  fontWeight: '800',
                  fontSize: '12px',
                  padding: '8px 12px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="ALL">All Documents (Sales & Vendor Purchases)</option>
                <option value="invoice">Tax Invoices Only</option>
                <option value="estimate">Estimates / Quotations Only</option>
                <option value="purchase">Refinery Vendor Purchases Only</option>
              </select>
            ) : null}
          </View>

          <View style={styles.searchInputWrapper}>
            <Search color="#64748b" size={16} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Invoice #, Name, Phone, or Supplier..."
              placeholderTextColor="#64748b"
              value={searchQuery}
              onChangeText={(text) => setSearchQuery(text)}
            />
          </View>
        </View>
      </View>

      {/* TOP SUMMARY METRIC CARDS */}
      <View style={styles.metricsGrid}>
        {/* Metric 1: Gross Sales Today */}
        <View style={[styles.metricCard, styles.metricGross]}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>GROSS SALES TODAY</Text>
            <IndianRupee color="#00897B" size={16} />
          </View>
          <Text style={styles.metricValue}>{formatCurrency(grossSalesToday)}</Text>
          <Text style={styles.metricSub}>{invoices.length} total transaction(s)</Text>
        </View>

        {/* Metric 2: Cash In Drawer */}
        <View style={[styles.metricCard, styles.metricCash]}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>CASH IN DRAWER</Text>
            <Wallet color="#2E7D32" size={16} />
          </View>
          <Text style={styles.metricValue}>{formatCurrency(cashInDrawer)}</Text>
          <Text style={styles.metricSub}>Physical cash collected</Text>
        </View>

        {/* Metric 3: UPI / Card Collection */}
        <View style={[styles.metricCard, styles.metricOnline]}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>UPI / CARD COLLECTION</Text>
            <CreditCard color="#00695C" size={16} />
          </View>
          <Text style={styles.metricValue}>{formatCurrency(upiCardCollection)}</Text>
          <Text style={styles.metricSub}>Digital payment settlements</Text>
        </View>

        {/* Metric 4: Customer Credit / Dues */}
        <View style={[styles.metricCard, styles.metricCredit]}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>CREDIT / DUES TODAY</Text>
            <AlertCircle color="#E11D48" size={16} />
          </View>
          <Text style={[styles.metricValue, { color: '#E11D48' }]}>{formatCurrency(creditOutstandingToday)}</Text>
          <Text style={styles.metricSub}>Unpaid customer credit balance</Text>
        </View>

        {/* Metric 5: Old Gold Intake */}
        <View style={[styles.metricCard, styles.metricGold]}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>OLD GOLD INTAKE</Text>
            <Scale color="#D4AF37" size={16} />
          </View>
          <Text style={styles.metricValue}>{oldGoldIntakeGrams.toFixed(2)} g</Text>
          <Text style={styles.metricSub}>Total trade-in weight received</Text>
        </View>
      </View>

      {/* ALV TRANSACTIONS REGISTER (ALV GRID VIEW vs COMPACT CARDS) */}
      <View style={styles.tableCard}>
        <View style={styles.tableHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={styles.tableTitle}>ALV Transaction Register ({filteredInvoices.length})</Text>
            {isLoading && <ActivityIndicator size="small" color="#00897B" />}
          </View>

          {/* View Mode & Inventory Expand Toggle */}
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <TouchableOpacity
              onPress={toggleExpandAll}
              style={[styles.viewToggleBtn, allExpanded && styles.viewToggleBtnActive]}
              {...(Platform.OS === 'web' ? { className: `px-2.5 py-1.5 rounded-lg font-extrabold text-xs flex items-center gap-1 cursor-pointer transition-all ${allExpanded ? 'bg-amber-500 text-slate-950 shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}` } : {})}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: allExpanded ? '#0f172a' : '#475569' }}>
                {allExpanded ? '📦 Collapse Inventory' : '📦 Expand Inventory'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setViewMode('ALV')}
              style={[
                styles.viewToggleBtn,
                viewMode === 'ALV' && styles.viewToggleBtnActive
              ]}
              {...(Platform.OS === 'web' ? { className: `px-3 py-1.5 rounded-lg font-extrabold text-xs flex items-center gap-1 cursor-pointer transition-all ${viewMode === 'ALV' ? 'bg-[#00897B] text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}` } : {})}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: viewMode === 'ALV' ? '#ffffff' : '#475569' }}>
                📊 ALV Grid
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setViewMode('CARD')}
              style={[
                styles.viewToggleBtn,
                viewMode === 'CARD' && styles.viewToggleBtnActive
              ]}
              {...(Platform.OS === 'web' ? { className: `px-3 py-1.5 rounded-lg font-extrabold text-xs flex items-center gap-1 cursor-pointer transition-all ${viewMode === 'CARD' ? 'bg-[#00897B] text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}` } : {})}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: viewMode === 'CARD' ? '#ffffff' : '#475569' }}>
                🎴 Cards
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {filteredInvoices.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              {isLoading ? 'Loading Day Book transactions...' : 'No bills found for the selected date or search query.'}
            </Text>
          </View>
        ) : viewMode === 'ALV' && Platform.OS === 'web' ? (
          /* ENTERPRISE ALV REGISTER GRID TABLE - STREAMLINED 8-COLUMN LAYOUT */
          <div className="overflow-x-auto border border-slate-300 rounded-xl shadow-md bg-white">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#0B3C36] text-amber-300 font-black uppercase tracking-wider border-b-2 border-amber-500/40 sticky top-0 z-10 select-none">
                <tr>
                  <th className="px-3 py-3 text-center w-10 border-r border-teal-800/40">#</th>
                  <th
                    className="px-3.5 py-3 cursor-pointer hover:bg-teal-900 transition-colors border-r border-teal-800/40 whitespace-nowrap min-w-[120px]"
                    onClick={() => handleSort('invoiceNo')}
                  >
                    Voucher Info {sortField === 'invoiceNo' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                  </th>
                  <th
                    className="px-3.5 py-3 cursor-pointer hover:bg-teal-900 transition-colors border-r border-teal-800/40 min-w-[140px]"
                    onClick={() => handleSort('customer')}
                  >
                    Party Details {sortField === 'customer' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                  </th>
                  <th className="px-3.5 py-3 text-center border-r border-teal-800/40 text-amber-300 min-w-[150px] whitespace-nowrap">
                    Net Weight & Items
                  </th>
                  <th
                    className="px-3.5 py-3 text-right cursor-pointer hover:bg-teal-900 transition-colors border-r border-teal-800/40 text-amber-300 whitespace-nowrap min-w-[110px]"
                    onClick={() => handleSort('total')}
                  >
                    Amount (₹) {sortField === 'total' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
                  </th>
                  <th className="px-3.5 py-3 text-center border-r border-teal-800/40 text-emerald-300 min-w-[160px] whitespace-nowrap">
                    Payment Status
                  </th>
                  <th className="px-3 py-3 text-center min-w-[100px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-sans">
                {sortedInvoices.map((inv, idx) => {
                  const invKey = inv.id || inv.invoiceNo || idx;
                  const timeStr = inv.time || (inv.createdAt?.toDate ? inv.createdAt.toDate().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '--:--');
                  const isPurch = inv.docType === 'purchase';
                  const isEst = isEstimateDoc(inv);

                  const salesItems = !isPurch ? (inv.items || inv.purchaseItems || []) : [];
                  const purchaseItems = isPurch ? (inv.items || [inv]) : [];
                  const tradeInWt = calculateOldGoldIntakeWeight(inv);
                  const tradeInCount = inv.oldGold?.items?.length || (tradeInWt > 0 ? 1 : 0);

                  const purchaseWeightVal = isPurch ? Number(inv.netWeight || 0) : tradeInWt;
                  const salesWeightVal = !isPurch ? salesItems.reduce((s, i) => s + (Number(i.netWeight) || 0), 0) : 0;

                  const billTotal = inv.totals?.grandTotal || inv.totalAmount || inv.totals?.grossTotalInclTax || inv.totals?.netPayableAmount || 0;
                  const cashPaid = inv.payments?.cash || inv.payment?.cashPaid || 0;
                  const onlinePaid = (Number(inv.payments?.upi || 0) + Number(inv.payments?.card || 0)) || inv.payment?.upiCardPaid || 0;
                  const creditDue = Number(inv.payments?.credit || inv.payment?.creditPaid || 0);
                  const isRowExpanded = Boolean(expandedRows[invKey]);

                  return (
                    <React.Fragment key={invKey}>
                      <tr
                        className={`hover:bg-amber-50/60 transition-colors ${idx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'} ${isRowExpanded ? 'bg-amber-50/30' : ''}`}
                      >
                        {/* 1. SL # */}
                        <td className="px-3 py-3 text-center font-medium text-slate-500">
                          {idx + 1}
                        </td>

                        {/* 2. VOUCHER INFO */}
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="font-bold text-slate-900">{inv.invoiceNo}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {timeStr} • {isPurch ? 'Purchase' : isEst ? 'Estimate' : 'Invoice'}
                          </div>
                        </td>

                        {/* 3. PARTY DETAILS */}
                        <td className="px-3.5 py-3">
                          <div className="font-semibold text-slate-800 text-sm">{inv.customer?.name || inv.supplier || 'Walk-in'}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {inv.customer?.phone || inv.gstin || '-'}
                          </div>
                        </td>

                        {/* 4. NET WEIGHT & ITEMS */}
                        <td className="px-3.5 py-3 text-center">
                          <button
                            onClick={() => toggleRowExpand(invKey)}
                            className="text-xs font-semibold text-[#00897B] hover:text-[#00695C] flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
                          >
                            <span>{isPurch ? `+${purchaseWeightVal.toFixed(3)}g` : `-${salesWeightVal.toFixed(3)}g`}</span>
                            <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                              {isPurch ? purchaseItems.length : salesItems.length} items
                            </span>
                            <span className="text-[10px]">{isRowExpanded ? '▼' : '▶'}</span>
                          </button>
                          {(!isPurch && tradeInCount > 0) && (
                            <div className="text-[10px] text-amber-600 font-medium mt-1">Scrap: +{tradeInWt.toFixed(3)}g</div>
                          )}
                        </td>

                        {/* 5. AMOUNT */}
                        <td className="px-3.5 py-3 text-right font-bold text-slate-900">
                          {formatCurrency(billTotal)}
                        </td>

                        {/* 6. PAYMENT STATUS */}
                        <td className="px-3.5 py-3">
                          <div className="flex flex-col text-[11px] justify-center items-center gap-0.5">
                            {cashPaid > 0 && <span className="text-emerald-700 font-medium">Cash: {formatCurrency(cashPaid)}</span>}
                            {onlinePaid > 0 && <span className="text-[#00897B] font-medium">Online: {formatCurrency(onlinePaid)}</span>}
                            {creditDue > 0 && <span className="text-rose-600 font-bold bg-rose-50 px-1.5 py-0.5 rounded">Due: {formatCurrency(creditDue)}</span>}
                            {cashPaid === 0 && onlinePaid === 0 && creditDue === 0 && <span className="text-slate-400">-</span>}
                          </div>
                        </td>

                        {/* 7. ACTIONS */}
                        <td className="px-3 py-3 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            {!isPurch && (
                              <button
                                onClick={() => loadInvoiceForEditing(inv)}
                                className="text-amber-600 hover:text-amber-800 p-1.5 rounded hover:bg-amber-50 transition-colors cursor-pointer"
                                title="Edit Document"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => (onViewReceipt ? onViewReceipt(inv) : setPrintedInvoice?.(inv))}
                              className="text-[#00897B] hover:text-[#00695C] p-1.5 rounded hover:bg-teal-50 transition-colors cursor-pointer"
                              title="View Document"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* INLINE EXPANDED INVENTORY BREAKDOWN SUB-ROW */}
                      {isRowExpanded && (
                        <tr className="bg-slate-100/90">
                          <td colSpan={7} className="p-4 border-b-2 border-amber-400/80">
                            <div className="space-y-3 bg-white p-4 rounded-xl border border-amber-300 shadow-md">
                              {/* Header Bar */}
                              <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-2.5 gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="bg-[#0B3C36] text-amber-300 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
                                    {isPurch ? '📥 Vendor Purchase Breakdown' : '📦 Sales Breakdown'}
                                  </span>
                                  <span className="text-xs font-bold text-slate-800">
                                    Voucher #{inv.invoiceNo} • {inv.customer?.name || inv.supplier || 'Walk-in Customer'}
                                  </span>
                                </div>
                                <div className="text-xs font-bold text-slate-700 font-mono bg-slate-100 px-3 py-1 rounded-lg border border-slate-200">
                                  {isPurch
                                    ? `Purchase Net Wt: ${Number(inv.netWeight || 0).toFixed(3)}g`
                                    : `Sales Net Wt: ${salesItems.reduce((s, i) => s + (Number(i.netWeight) || 0), 0).toFixed(3)}g`}
                                </div>
                              </div>

                              {/* Vendor Purchase Detail Sub-table */}
                              {isPurch ? (
                                <div className="overflow-x-auto rounded-lg border border-amber-300 bg-amber-50/20">
                                  <table className="w-full text-[11px] text-left border-collapse bg-white">
                                    <thead className="bg-emerald-950 text-emerald-200 font-black uppercase text-[10px]">
                                      <tr>
                                        <th className="px-2.5 py-2 border-r border-emerald-900">Supplier Name</th>
                                        <th className="px-2.5 py-2 border-r border-emerald-900">GSTIN</th>
                                        <th className="px-2.5 py-2 text-center border-r border-emerald-900">Metal & Karat</th>
                                        <th className="px-2.5 py-2 text-right border-r border-emerald-900">Gross Wt (g)</th>
                                        <th className="px-2.5 py-2 text-right border-r border-emerald-900">Net Wt (g)</th>
                                        <th className="px-2.5 py-2 text-right border-r border-emerald-900">Taxable Amt (₹)</th>
                                        <th className="px-2.5 py-2 text-right border-r border-emerald-900">GST Amt (₹)</th>
                                        <th className="px-2.5 py-2 text-right font-black">Total Amount (₹)</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      <tr>
                                        <td className="px-2.5 py-2 font-bold text-slate-900 border-r border-slate-200">{inv.supplier || 'Vendor'}</td>
                                        <td className="px-2.5 py-2 font-mono text-slate-600 border-r border-slate-200">{inv.gstin || 'N/A'}</td>
                                        <td className="px-2.5 py-2 text-center font-extrabold text-amber-800 border-r border-slate-200">{inv.metal || 'Gold'} ({inv.purity || '22K'})</td>
                                        <td className="px-2.5 py-2 text-right font-mono text-slate-700 border-r border-slate-200">{Number(inv.grossWeight || 0).toFixed(3)}</td>
                                        <td className="px-2.5 py-2 text-right font-mono font-bold text-emerald-900 border-r border-slate-200">{Number(inv.netWeight || 0).toFixed(3)}</td>
                                        <td className="px-2.5 py-2 text-right font-mono text-slate-700 border-r border-slate-200">₹{Number(inv.amount || 0).toLocaleString('en-IN')}</td>
                                        <td className="px-2.5 py-2 text-right font-mono text-slate-700 border-r border-slate-200">₹{Number(inv.gstAmount || 0).toLocaleString('en-IN')}</td>
                                        <td className="px-2.5 py-2 text-right font-mono font-black text-emerald-950">₹{Number(inv.totalAmount || inv.amount || 0).toLocaleString('en-IN')}</td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              ) : salesItems.length > 0 ? (
                                /* Sales Items Table */
                                <div className="overflow-x-auto rounded-lg border border-slate-200">
                                  <table className="w-full text-[11px] text-left border-collapse bg-white">
                                    <thead className="bg-slate-900 text-amber-300 font-black uppercase text-[10px]">
                                      <tr>
                                        <th className="px-2.5 py-2 text-center border-r border-slate-700">#</th>
                                        <th className="px-2.5 py-2 border-r border-slate-700 min-w-[150px]">Item / Category Details</th>
                                        <th className="px-2.5 py-2 text-center border-r border-slate-700">Purity</th>
                                        <th className="px-2.5 py-2 text-right border-r border-slate-700">Gross Wt (g)</th>
                                        <th className="px-2.5 py-2 text-right border-r border-slate-700">Net Wt (g)</th>
                                        <th className="px-2.5 py-2 text-right border-r border-slate-700">Wastage</th>
                                        <th className="px-2.5 py-2 text-right border-r border-slate-700">Effective Wt (g)</th>
                                        <th className="px-2.5 py-2 text-right border-r border-slate-700">Metal Rate (₹/g)</th>
                                        <th className="px-2.5 py-2 text-right border-r border-slate-700">Making Chg (₹)</th>
                                        <th className="px-2.5 py-2 text-right border-r border-slate-700">Stone Cost (₹)</th>
                                        <th className="px-2.5 py-2 text-right font-black">Item Total (₹)</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200">
                                      {salesItems.map((item, iIdx) => (
                                        <tr key={iIdx} className="hover:bg-amber-50/50">
                                          <td className="px-2.5 py-1.5 text-center font-bold text-slate-500 font-mono">{iIdx + 1}</td>
                                          <td className="px-2.5 py-1.5 font-bold text-slate-900">
                                            {item.itemName || item.categoryName || 'Jewellery Item'}
                                            {item.jewelDetails ? <div className="text-[10px] text-slate-500 font-normal">{item.jewelDetails}</div> : null}
                                          </td>
                                          <td className="px-2.5 py-1.5 text-center font-extrabold text-amber-800">
                                            {item.purity || '22K'}
                                          </td>
                                          <td className="px-2.5 py-1.5 text-right font-mono text-slate-700">
                                            {Number(item.grossWeight || 0).toFixed(3)}
                                          </td>
                                          <td className="px-2.5 py-1.5 text-right font-mono font-bold text-slate-900">
                                            {Number(item.netWeight || 0).toFixed(3)}
                                          </td>
                                          <td className="px-2.5 py-1.5 text-right font-mono text-slate-600">
                                            {item.wastageType === 'percentage'
                                              ? `${item.wastagePct || 0}% (${Number(item.wastageGrams || 0).toFixed(3)}g)`
                                              : `${Number(item.wastageGrams || 0).toFixed(3)}g`}
                                          </td>
                                          <td className="px-2.5 py-1.5 text-right font-mono font-extrabold text-slate-900">
                                            {Number(item.effectiveWeight || item.netWeight || 0).toFixed(3)}
                                          </td>
                                          <td className="px-2.5 py-1.5 text-right font-mono text-slate-700">
                                            ₹{Number(item.ratePerGram || 0).toLocaleString('en-IN')}
                                          </td>
                                          <td className="px-2.5 py-1.5 text-right font-mono text-slate-700">
                                            ₹{Number(item.makingCharges || 0).toLocaleString('en-IN')}
                                          </td>
                                          <td className="px-2.5 py-1.5 text-right font-mono text-slate-700">
                                            ₹{Number(item.stoneAmount || 0).toLocaleString('en-IN')}
                                          </td>
                                          <td className="px-2.5 py-1.5 text-right font-mono font-black text-slate-950">
                                            ₹{Number(item.itemTotal || 0).toLocaleString('en-IN')}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              ) : (
                                <p className="text-xs text-slate-500 italic">No individual item line details recorded for this invoice.</p>
                              )}

                              {/* Old Gold Scrap Trade-in Sub-table */}
                              {inv.oldGold?.items?.length > 0 && (
                                <div className="pt-2 border-t border-amber-200">
                                  <div className="flex items-center justify-between text-xs font-bold text-amber-900 mb-1.5">
                                    <span className="flex items-center gap-1 font-extrabold">
                                      ♻️ Old Gold Scrap Intake / Trade-In ({inv.oldGold.items.length})
                                    </span>
                                    <span className="font-mono text-amber-950 font-extrabold">
                                      Total Scrap Valuation Credit: ₹{Number(inv.oldGold?.exchangeValue || inv.totals?.exchangeDeduction || 0).toLocaleString('en-IN')}
                                    </span>
                                  </div>
                                  <div className="overflow-x-auto rounded-lg border border-amber-300 bg-amber-50/40">
                                    <table className="w-full text-[11px] text-left border-collapse">
                                      <thead className="bg-amber-900 text-amber-200 font-extrabold text-[10px] uppercase">
                                        <tr>
                                          <th className="px-2.5 py-1.5 text-center border-r border-amber-800">#</th>
                                          <th className="px-2.5 py-1.5 border-r border-amber-800">Article Description</th>
                                          <th className="px-2.5 py-1.5 text-center border-r border-amber-800">Metal & Karat</th>
                                          <th className="px-2.5 py-1.5 text-right border-r border-amber-800">Gross Wt (g)</th>
                                          <th className="px-2.5 py-1.5 text-right border-r border-amber-800">Melt Loss %</th>
                                          <th className="px-2.5 py-1.5 text-right border-r border-amber-800">Net Wt (g)</th>
                                          <th className="px-2.5 py-1.5 text-right border-r border-amber-800">Buyback Rate (₹/g)</th>
                                          <th className="px-2.5 py-1.5 text-right font-black">Scrap Credit (₹)</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-amber-200">
                                        {inv.oldGold.items.map((og, ogIdx) => (
                                          <tr key={ogIdx} className="hover:bg-amber-100/60">
                                            <td className="px-2.5 py-1 text-center font-bold text-amber-800 font-mono">{ogIdx + 1}</td>
                                            <td className="px-2.5 py-1 font-bold text-slate-900">{og.articleName || 'Old Jewellery'}</td>
                                            <td className="px-2.5 py-1 text-center font-extrabold text-amber-900">{og.metalType || 'Gold'} ({og.purity || '22K'})</td>
                                            <td className="px-2.5 py-1 text-right font-mono text-slate-700">{Number(og.grossWeight || 0).toFixed(3)}</td>
                                            <td className="px-2.5 py-1 text-right font-mono text-slate-600">{og.meltingLossPct || '2.0'}%</td>
                                            <td className="px-2.5 py-1 text-right font-mono font-bold text-slate-900">{Number(og.netWeight || 0).toFixed(3)}</td>
                                            <td className="px-2.5 py-1 text-right font-mono text-slate-700">₹{Number(og.buybackRate || 0).toLocaleString('en-IN')}</td>
                                            <td className="px-2.5 py-1 text-right font-mono font-black text-amber-950">₹{Number(og.itemTotal || 0).toLocaleString('en-IN')}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>

              {/* ALV REGISTER SUMMARY TOTALS FOOTER */}
              <tfoot className="bg-[#0B3C36] text-white font-black border-t-2 border-amber-400 select-none">
                <tr>
                  <td colSpan={3} className="px-4 py-3 text-left border-r border-teal-800/60 text-amber-400 font-black tracking-wider text-xs uppercase">
                    ALV REGISTER TOTALS ({filteredInvoices.length} VOUCHERS)
                  </td>
                  {/* CONSOLIDATED INVENTORY QTY & WEIGHT TOTAL */}
                  <td className="px-3 py-3 text-center border-r border-teal-800/60 font-mono text-xs font-bold">
                    <div className="text-emerald-300">📥 +{totalPurchaseNetWeight.toFixed(2)}g Inflow ({totalPurchaseQty} Lot)</div>
                    <div className="text-amber-300">📤 -{totalSalesNetWeight.toFixed(2)}g Outflow ({totalSalesQty} Item)</div>
                  </td>
                  {/* VOUCHER GRAND TOTAL */}
                  <td className="px-3.5 py-3 text-right border-r border-teal-800/60 text-amber-300 font-mono text-sm font-black">
                    {formatCurrency(grossSalesToday)}
                  </td>
                  {/* CONSOLIDATED PAYMENT BREAKDOWN TOTAL */}
                  <td className="px-3.5 py-3 text-center border-r border-teal-800/60 font-mono text-xs">
                    <div className="text-emerald-300 font-extrabold">💵 Cash: {formatCurrency(cashInDrawer)}</div>
                    <div className="text-teal-200 font-bold">💳 UPI: {formatCurrency(upiCardCollection)}</div>
                    {creditOutstandingToday > 0 && (
                      <div className="text-rose-300 font-black">🔴 Due: {formatCurrency(creditOutstandingToday)}</div>
                    )}
                  </td>
                  <td colSpan={2} className="px-3 py-3 text-center text-teal-300/80 text-[11px] font-bold">
                    Register End
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          /* FALLBACK / COMPACT CARDS VIEW */
          <View style={{ gap: 12 }}>
            {sortedInvoices.map((inv, idx) => {
              const timeStr = inv.time || (inv.createdAt?.toDate ? inv.createdAt.toDate().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '--:--');
              const purchaseCount = inv.items?.length || inv.purchaseItems?.length || 0;
              const tradeInWt = calculateOldGoldIntakeWeight(inv);
              const billTotal = inv.totals?.grandTotal || inv.totals?.grossTotalInclTax || inv.totals?.netPayableAmount || 0;
              const cashPaid = inv.payments?.cash || inv.payment?.cashPaid || 0;
              const onlinePaid = (Number(inv.payments?.upi || 0) + Number(inv.payments?.card || 0)) || inv.payment?.upiCardPaid || 0;
              const creditDue = Number(inv.payments?.credit || inv.payment?.creditPaid || 0);

              return (
                <View key={inv.id || idx} style={styles.txCard}>
                  {/* Tier 1: Invoice Badge & Formatted Time */}
                  <View style={styles.tier1Row}>
                    <View style={styles.invPillTeal}>
                      <Text style={styles.invPillTealText}>{inv.invoiceNo}</Text>
                    </View>
                    <Text style={styles.timeText}>{timeStr}</Text>
                  </View>

                  {/* Tier 2: Customer Details & Item Badges */}
                  <View style={{ width: '100%' }}>
                    <Text style={styles.custText} numberOfLines={1}>
                      {inv.customer?.name || 'Walk-in Customer'}
                    </Text>
                    <Text style={styles.phoneText}>
                      📱 {inv.customer?.phone || 'No Mobile'}
                    </Text>

                    <View style={styles.itemBadgesRow}>
                      <View style={styles.itemBadgeGray}>
                        <Text style={styles.itemBadgeGrayText}>Items: {purchaseCount}</Text>
                      </View>
                      {tradeInWt > 0 && (
                        <View style={styles.itemBadgeGold}>
                          <Text style={styles.itemBadgeGoldText}>Trade-In: {tradeInWt.toFixed(2)}g</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Tier 3: Payment Breakdown Badges */}
                  <View style={styles.tier3Row}>
                    {cashPaid > 0 && (
                      <View style={styles.cashPillMint}>
                        <Text style={styles.cashPillMintText}>
                          Cash: {formatCurrency(cashPaid)}
                        </Text>
                      </View>
                    )}
                    {onlinePaid > 0 && (
                      <View style={styles.upiPillTeal}>
                        <Text style={styles.upiPillTealText}>
                          UPI/Card: {formatCurrency(onlinePaid)}
                        </Text>
                      </View>
                    )}
                    {creditDue > 0 && (
                      <View style={styles.creditPillRose}>
                        <Text style={styles.creditPillRoseText}>
                          Credit Due: {formatCurrency(creditDue)}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Tier 4: Grand Total & Action Bar */}
                  <View style={styles.tier4Row}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.totalBillLabel}>TOTAL BILL</Text>
                      <Text
                        style={styles.totalValText}
                        numberOfLines={1}
                        {...(Platform.OS === 'web' ? { className: 'text-base sm:text-lg font-black text-[#0B3C36] truncate' } : {})}
                      >
                        {formatCurrency(billTotal)}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <TouchableOpacity
                        style={styles.viewBtnTeal}
                        onPress={() => loadInvoiceForEditing(inv)}
                        {...(Platform.OS === 'web' ? { className: 'shrink-0 whitespace-nowrap px-3 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer', title: 'Edit Document' } : {})}
                      >
                        <Edit3 color="#0f172a" size={14} />
                        <Text style={{ color: '#0f172a', fontWeight: '800', fontSize: 11 }}>Edit</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.viewBtnTeal}
                        onPress={() => (onViewReceipt ? onViewReceipt(inv) : setPrintedInvoice?.(inv))}
                        {...(Platform.OS === 'web' ? { className: 'shrink-0 whitespace-nowrap px-3 py-2 bg-[#00897B] hover:bg-[#00796B] text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer', title: 'View and Print Receipt' } : {})}
                      >
                        <Eye color="#FFD700" size={14} />
                        <Text style={styles.viewBtnTealText}>View / Print</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F7F6', padding: 14 },
  headerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#D1E7E4',
    shadowColor: '#0B3C36',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 3
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
    marginBottom: 12
  },
  headerTextGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0
  },
  headerIcon: { width: 36, height: 36, backgroundColor: '#00897B', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { color: '#0B3C36', fontWeight: '800', fontSize: 16, letterSpacing: -0.2 },
  headerSub: { color: '#4A726D', fontSize: 12, marginTop: 2, fontWeight: '400' },
  
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E0F2F1',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1E7E4',
    alignSelf: 'flex-start'
  },
  refreshBtnText: { color: '#00897B', fontWeight: '600', fontSize: 11, marginLeft: 4, letterSpacing: 0.3 },
  
  filterRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  datePickerWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F7F6', borderRadius: 10, paddingHorizontal: 10, borderWidth: 1, borderColor: '#D1E7E4', flex: 1, minWidth: 160, paddingVertical: 4 },
  dateInput: { fontSize: 12, fontWeight: '600', color: '#0B3C36', marginLeft: 6, paddingVertical: 6, flex: 1 },
  searchInputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderRadius: 10, paddingHorizontal: 10, borderWidth: 1, borderColor: '#D1E7E4', flex: 2, minWidth: 200, paddingVertical: 4 },
  searchInput: { fontSize: 12, fontWeight: '500', color: '#0B3C36', marginLeft: 6, paddingVertical: 6, flex: 1 },
  
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  metricCard: {
    flex: 1,
    minWidth: 160,
    borderRadius: 14,
    padding: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#D1E7E4',
    shadowColor: '#0B3C36',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2
  },
  
  metricGross: { borderTopWidth: 3, borderTopColor: '#009688' },
  metricCash: { borderTopWidth: 3, borderTopColor: '#2E7D32' },
  metricOnline: { borderTopWidth: 3, borderTopColor: '#00695C' },
  metricCredit: { borderTopWidth: 3, borderTopColor: '#E11D48' },
  metricGold: { borderTopWidth: 3, borderTopColor: '#FFC107' },

  metricHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metricLabel: { fontSize: 11, fontWeight: '600', color: '#64748B', letterSpacing: 0.6 },
  metricValue: { fontSize: 22, fontWeight: '800', color: '#0F172A', marginTop: 6, letterSpacing: -0.5 },
  metricSub: { fontSize: 10, color: '#64748B', marginTop: 2, fontWeight: '500' },

  tableCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D1E7E4',
    shadowColor: '#0B3C36',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 3
  },
  tableHeaderRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#D1E7E4' },
  tableTitle: { fontSize: 14, fontWeight: '800', color: '#0B3C36' },
  viewToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  viewToggleBtnActive: {
    backgroundColor: '#00897B',
    borderColor: '#00796B'
  },
  emptyBox: { padding: 30, alignItems: 'center' },
  emptyText: { color: '#64748B', fontSize: 12, fontWeight: '500', textAlign: 'center' },
  
  // MULTI-TIERED TRANSACTION CARD STYLES
  txCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#D1E7E4',
    shadowColor: '#0B3C36',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 2,
    gap: 8
  },
  tier1Row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%' },
  invPillTeal: { backgroundColor: '#00897B', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  invPillTealText: { color: '#ffffff', fontSize: 12, fontWeight: '800', fontFamily: 'monospace' },
  timeText: { fontSize: 11, color: '#94a3b8', fontWeight: '500' },

  custText: { fontSize: 15, fontWeight: '700', color: '#1E293B' },
  phoneText: { fontSize: 12, color: '#64748B', marginTop: 2, fontWeight: '500' },

  itemBadgesRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 6 },
  itemBadgeGray: { backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  itemBadgeGrayText: { color: '#475569', fontSize: 11, fontWeight: '600' },
  itemBadgeGold: { backgroundColor: '#fffbeb', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  itemBadgeGoldText: { color: '#92400e', fontSize: 11, fontWeight: '700' },

  tier3Row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 2, marginBottom: 4 },
  cashPillMint: { backgroundColor: '#E8F5E9', borderWidth: 1, borderColor: '#C8E6C9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  cashPillMintText: { color: '#2E7D32', fontSize: 11, fontWeight: '700' },
  upiPillTeal: { backgroundColor: '#E0F2F1', borderWidth: 1, borderColor: '#B2DFDB', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  upiPillTealText: { color: '#00695C', fontSize: 11, fontWeight: '700' },
  creditPillRose: { backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#FECDD3', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  creditPillRoseText: { color: '#E11D48', fontSize: 11, fontWeight: '700' },

  tier4Row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    marginTop: 4,
    gap: 8,
    width: '100%'
  },
  totalBillLabel: { fontSize: 10, fontWeight: '800', color: '#94a3b8', letterSpacing: 0.8 },
  totalValText: { fontSize: 16, fontWeight: '900', color: '#0B3C36', marginTop: 1 },

  viewBtnTeal: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00897B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
    shadowColor: '#00897B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
    alignSelf: 'center'
  },
  viewBtnTealText: { color: '#ffffff', fontSize: 12, fontWeight: '600', letterSpacing: 0.3 }
});
