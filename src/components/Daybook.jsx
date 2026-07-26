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
import {
  BookOpen,
  Calendar,
  Search,
  RotateCcw,
  Eye,
  IndianRupee,
  Wallet,
  CreditCard,
  Scale
} from 'lucide-react-native';
import { getInvoicesByDate } from '../services/firestoreService';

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
  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [invoices, setInvoices] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const fetchDayBook = async (dateStr) => {
    setIsLoading(true);
    try {
      const data = await getInvoicesByDate(dateStr);
      setInvoices(data || []);
    } catch (error) {
      console.error('Error loading Day Book:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDayBook(selectedDate);
  }, [selectedDate]);

  // Filtered Invoices
  const filteredInvoices = invoices.filter((inv) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const invNo = (inv.invoiceNo || '').toLowerCase();
    const custName = (inv.customer?.name || '').toLowerCase();
    const custPhone = (inv.customer?.phone || '').toLowerCase();
    return invNo.includes(q) || custName.includes(q) || custPhone.includes(q);
  });

  // Metric Summary Calculations
  const grossSalesToday = roundMoney(
    invoices.reduce((sum, inv) => sum + (Number(inv.totals?.grossTotalInclTax || inv.totals?.netPayableAmount) || 0), 0)
  );

  const cashInDrawer = roundMoney(
    invoices.reduce((sum, inv) => sum + (Number(inv.payment?.cashPaid) || 0), 0)
  );

  const upiCardCollection = roundMoney(
    invoices.reduce((sum, inv) => sum + (Number(inv.payment?.upiCardPaid) || 0), 0)
  );

  const oldGoldIntakeGrams = invoices.reduce((sum, inv) => {
    const ogItems = inv.tradeInItems || [];
    const itemWeightSum = ogItems.reduce((s, og) => s + (Number(og.netWeight) || 0), 0);
    return sum + itemWeightSum;
  }, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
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
                Live transaction logs & financial summaries
              </Text>
            </View>
          </View>

          {/* Refresh Button: Icon-only on mobile (<640px), Full Text on desktop (≥640px) */}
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

        {/* Date Picker & Search Filter */}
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

          <View style={styles.searchInputWrapper}>
            <Search color="#64748b" size={16} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Invoice #, Name, or Phone..."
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
          <Text style={styles.metricSub}>{invoices.length} total bill(s) written</Text>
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

        {/* Metric 4: Old Gold Intake */}
        <View style={[styles.metricCard, styles.metricGold]}>
          <View style={styles.metricHeader}>
            <Text style={styles.metricLabel}>OLD GOLD INTAKE</Text>
            <Scale color="#D4AF37" size={16} />
          </View>
          <Text style={styles.metricValue}>{oldGoldIntakeGrams.toFixed(2)} g</Text>
          <Text style={styles.metricSub}>Total trade-in weight received</Text>
        </View>
      </View>

      {/* TRANSACTIONS LOG REGISTER (MULTI-TIERED RESPONSIVE CARDS) */}
      <View style={styles.tableCard}>
        <View style={styles.tableHeaderRow}>
          <Text style={styles.tableTitle}>Transactions Register ({filteredInvoices.length})</Text>
          {isLoading && <ActivityIndicator size="small" color="#00897B" />}
        </View>

        {filteredInvoices.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              {isLoading ? 'Loading Day Book transactions...' : 'No bills found for the selected date or search query.'}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filteredInvoices.map((inv, idx) => {
              const timeStr = inv.time || (inv.createdAt?.toDate ? inv.createdAt.toDate().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '--:--');
              const purchaseCount = inv.purchaseItems?.length || 0;
              const tradeInWt = (inv.tradeInItems || []).reduce((s, og) => s + (Number(og.netWeight) || 0), 0);
              const billTotal = inv.totals?.grossTotalInclTax || inv.totals?.netPayableAmount || 0;
              const cashPaid = inv.payment?.cashPaid || 0;
              const onlinePaid = inv.payment?.upiCardPaid || 0;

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

                    <TouchableOpacity
                      style={styles.viewBtnTeal}
                      onPress={() => onViewReceipt(inv)}
                      {...(Platform.OS === 'web' ? { className: 'shrink-0 whitespace-nowrap px-3 py-2 bg-[#00897B] hover:bg-[#00796B] text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 shadow-sm', title: 'View and Print Receipt' } : {})}
                    >
                      <Eye color="#FFD700" size={14} />
                      <Text style={styles.viewBtnTealText}>View / Print</Text>
                    </TouchableOpacity>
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
    justify: 'space-between',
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
    justify: 'center',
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
  tableHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#D1E7E4' },
  tableTitle: { fontSize: 14, fontWeight: '800', color: '#0B3C36' },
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

  tier4Row: {
    flexDirection: 'row',
    justify: 'space-between',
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
