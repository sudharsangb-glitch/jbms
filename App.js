import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  StatusBar,
  Share,
  Platform,
  Image
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  Sparkles,
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  ArrowRight,
  Check,
  X,
  Share2,
  Scale,
  User,
  Tag,
  Menu
} from 'lucide-react-native';
import { saveInvoiceToFirestore } from './src/services/firestoreService';
import HeaderDrawer from './src/components/HeaderDrawer';
import DayBook from './src/components/Daybook';
import Header from './src/components/Header';
import { LOGO_DATA_URI } from './src/config/logoDataUri';

// --- JEWELLERY MATH & FORMATTING ENGINE ---
const roundMoney = (num) => {
  const n = Number(num) || 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
};

const roundWeight = (num) => {
  const n = Number(num) || 0;
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
};

function formatCurrency(amount, includeSymbol = true) {
  const rounded = roundMoney(amount);
  const formattedStr = rounded.toLocaleString('en-IN', {
    minimumFractionDigits: rounded % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  });
  return includeSymbol ? `₹${formattedStr}` : formattedStr;
}

function formatReceiptDate(invoice) {
  if (invoice.createdAt?.toDate) {
    const d = invoice.createdAt.toDate();
    const dateStr = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    return `${dateStr}, ${timeStr}`;
  }
  if (invoice.date && invoice.time) {
    return `${invoice.date}, ${invoice.time}`;
  }
  if (invoice.date) {
    return invoice.date;
  }
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  return `${dateStr}, ${timeStr}`;
}

function calculateNewItem(item) {
  const gross = Number(item.grossWeight || item.weight) || 0;
  const stone = Number(item.stoneDeduction) || 0;

  // Net Weight: Auto-calculated unless user typed custom override
  const calculatedNet = roundWeight(Math.max(0, gross - stone));
  const netWeight = item.isManualNetWeight ? (Number(item.netWeight) || 0) : calculatedNet;

  const rate = Number(item.rate) || 0;
  const wastagePct = Number(item.wastagePct) || 0;
  const makingRate = Number(item.makingRate) || 0;
  const taxPct = Number(item.taxPct) !== undefined ? Number(item.taxPct) : 3.0;

  const wastageGrams = item.isManualWastage
    ? Number(item.wastageGrams) || 0
    : roundWeight((netWeight * wastagePct) / 100);

  const effectiveWeight = roundWeight(netWeight + wastageGrams);
  const baseCost = roundMoney(effectiveWeight * rate);

  const makingCharges = item.isManualMaking
    ? Number(item.makingCharges) || 0
    : roundMoney(makingRate * netWeight);

  const subtotal = roundMoney(baseCost + makingCharges);

  const taxAmount = item.isManualTax
    ? Number(item.taxAmount) || 0
    : roundMoney((subtotal * taxPct) / 100);

  const itemTotal = item.isManualTotal
    ? Number(item.itemTotal) || 0
    : roundMoney(subtotal + taxAmount);

  return {
    ...item,
    grossWeight: gross,
    stoneDeduction: stone,
    netWeight,
    weight: netWeight,
    wastageGrams,
    effectiveWeight,
    baseCost,
    makingCharges,
    subtotal,
    taxPct: String(taxPct),
    taxAmount,
    itemTotal
  };
}

function calculateOldJewelleryItem(item) {
  const gross = Number(item.grossWeight) || 0;
  const stone = Number(item.stoneDeduction) || 0;

  const calculatedNet = roundWeight(Math.max(0, gross - stone));
  const netWeight = item.isManualNetWeight ? (Number(item.netWeight) || 0) : calculatedNet;

  const meltingLossPct = Number(item.meltingLossPct) || 0;
  const buybackRate = Number(item.buybackRate) || 0;

  const refinedWeight = roundWeight(netWeight * (1 - meltingLossPct / 100));
  const calculatedTotal = roundMoney(refinedWeight * buybackRate);
  const itemTotal = item.isManualItemTotal ? (Number(item.itemTotal) || 0) : calculatedTotal;

  return {
    ...item,
    netWeight,
    refinedWeight,
    itemTotal
  };
}

export default function App() {
  // Navigation & Header Drawer State
  const [activeTab, setActiveTab] = useState('billing');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Customer Info State
  const [customer, setCustomer] = useState({
    name: 'Ramesh Kumar',
    phone: '9876543210'
  });

  // Sales Items List (Section 2)
  const [items, setItems] = useState([
    calculateNewItem({
      id: '1',
      articleName: '22K Gold Antique Haran',
      huidCode: 'HJ8921',
      metalType: 'Gold',
      purity: '22K (91.6%)',
      customTouchPct: '91.6',
      grossWeight: '15.50',
      stoneDeduction: '0.50',
      netWeight: 15.00,
      isManualNetWeight: false,
      rate: '6830',
      wastagePct: '5.0',
      makingRate: '450',
      taxPct: '3.0',
      isManualWastage: false,
      isManualMaking: false,
      isManualTax: false,
      isManualTotal: false
    })
  ]);

  // Section 3: Optional Old Jewellery Trade-In State
  const [oldJewellery, setOldJewellery] = useState({
    enabled: true,
    items: [
      calculateOldJewelleryItem({
        id: 'og-1',
        articleName: 'Old Gold Chain',
        metalType: 'Gold',
        purity: '22K (91.6%)',
        customTouchPct: '91.6',
        grossWeight: '10.50',
        stoneDeduction: '0.50',
        netWeight: 10.00,
        isManualNetWeight: false,
        buybackRate: '6400',
        isManualRate: false,
        meltingLossPct: '2.0',
        itemTotal: 62720,
        isManualItemTotal: false
      })
    ]
  });

  // Payment Splits State
  const [payments, setPayments] = useState({
    cash: '30000',
    online: '25032.18'
  });

  // Saving State (Double-Click Lock & Spinner)
  const [isSaving, setIsSaving] = useState(false);

  // Sales Item Modal State (Section 2)
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemIndex, setEditingIndex] = useState(null);

  // Old Jewellery Trade-In Modal State (Section 3)
  const [isOldItemModalOpen, setIsOldItemModalOpen] = useState(false);
  const [editingOldItemIndex, setEditingOldItemIndex] = useState(null);

  // Receipt Modal State
  const [printedInvoice, setPrintedInvoice] = useState(null);

  // Bill Calculations (Section 4 Read-Only Sum from Item-Level Taxes)
  const grossSubtotalExclTax = roundMoney(items.reduce((sum, i) => sum + (Number(i.subtotal) || 0), 0));
  const totalTaxGst = roundMoney(items.reduce((sum, i) => sum + (Number(i.taxAmount) || 0), 0));
  const effectiveGstPct = grossSubtotalExclTax > 0 ? roundMoney((totalTaxGst / grossSubtotalExclTax) * 100) : 3.0;

  const cgstAmount = roundMoney(totalTaxGst / 2);
  const sgstAmount = roundMoney(totalTaxGst - cgstAmount);
  const grossTotalInclTax = roundMoney(grossSubtotalExclTax + totalTaxGst);

  const oldJewelleryDeduction = oldJewellery.enabled && Array.isArray(oldJewellery.items)
    ? roundMoney(oldJewellery.items.reduce((sum, i) => sum + (Number(i.itemTotal) || 0), 0))
    : 0;

  const totalTradeInNetWeight = oldJewellery.enabled && Array.isArray(oldJewellery.items)
    ? roundWeight(oldJewellery.items.reduce((sum, i) => sum + (Number(i.netWeight) || 0), 0))
    : 0;

  const finalPayableAmount = roundMoney(Math.max(0, grossTotalInclTax - oldJewelleryDeduction));

  // Live Payment Validation
  const cashPaid = Number(payments.cash) || 0;
  const onlinePaid = Number(payments.online) || 0;
  const totalPaid = roundMoney(cashPaid + onlinePaid);
  const paymentDiff = roundMoney(totalPaid - finalPayableAmount);
  const isPaymentValid = paymentDiff >= 0;

  // Section 2: Sales Item Handlers
  const handleOpenAddItem = () => {
    setEditingIndex(null);
    setIsItemModalOpen(true);
  };

  const handleOpenEditItem = (idx) => {
    setEditingIndex(idx);
    setIsItemModalOpen(true);
  };

  const handleSaveItem = (newItem) => {
    if (editingItemIndex !== null) {
      const updated = [...items];
      updated[editingItemIndex] = newItem;
      setItems(updated);
    } else {
      setItems([...items, newItem]);
    }
    setIsItemModalOpen(false);
  };

  const handleRemoveItem = (idx) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  // Section 3: Old Trade-In Item Modal Handlers
  const handleOpenAddOldItem = () => {
    setEditingOldItemIndex(null);
    setIsOldItemModalOpen(true);
  };

  const handleOpenEditOldItem = (idx) => {
    setEditingOldItemIndex(idx);
    setIsOldItemModalOpen(true);
  };

  const handleSaveOldItem = (savedItem) => {
    setOldJewellery((prev) => {
      const currentItems = Array.isArray(prev.items) ? [...prev.items] : [];
      if (editingOldItemIndex !== null) {
        currentItems[editingOldItemIndex] = savedItem;
      } else {
        currentItems.push(savedItem);
      }
      return { ...prev, items: currentItems, enabled: true };
    });
    setIsOldItemModalOpen(false);
  };

  const handleRemoveOldItem = (idx) => {
    setOldJewellery((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx)
    }));
  };

  const handleResetAll = () => {
    setCustomer({ name: '', phone: '' });
    setItems([]);
    setOldJewellery({ enabled: true, items: [] });
    setPayments({ cash: '', online: '' });
  };

  const handleGenerateInvoice = async () => {
    // 1. Synchronous double-click lock
    if (isSaving || !isPaymentValid) return;
    setIsSaving(true);

    try {
      const invData = {
        customer,
        items,
        oldJewellery,
        grossSubtotalExclTax,
        cgstAmount,
        sgstAmount,
        totalTaxGst,
        grossTotalInclTax,
        oldJewelleryDeduction,
        finalPayableAmount,
        payments
      };

      const savedRecord = await saveInvoiceToFirestore(invData);
      setPrintedInvoice({ ...savedRecord, viewOnly: false });
    } catch (error) {
      console.error('Failed to save bill to Firestore:', error);
      alert(`Billing Error: ${error.message || 'Failed to save transaction to Firestore'}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#00897B" />

      {/* TOP HEADER BAR COMPONENT */}
      <Header onOpenDrawer={() => setIsDrawerOpen(true)} onResetAll={handleResetAll} />

      {/* FULL WIDTH MAIN CONTENT AREA */}
      <View style={[styles.mainLayout, Platform.OS === 'web' && { height: 'calc(100vh - 64px)', overflowY: 'auto' }]}>
        {activeTab === 'billing' ? (
          <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 40, width: '100%' }}>
            {/* STEP 1: CUSTOMER SELECTION */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <User color="#00897B" size={16} />
                <Text style={styles.cardTitle}>1. Customer Information</Text>
              </View>

              <View style={styles.rowTwo}>
                <View style={{ flex: 1, marginRight: 6 }}>
                  <Text style={styles.label}>Customer Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Full Name"
                    placeholderTextColor="#4A726D"
                    value={customer.name}
                    onChangeText={(name) => setCustomer({ ...customer, name })}
                  />
                </View>

                <View style={{ flex: 1, marginLeft: 6 }}>
                  <Text style={styles.label}>Phone Number</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="10-digit mobile"
                    placeholderTextColor="#4A726D"
                    keyboardType="phone-pad"
                    value={customer.phone}
                    onChangeText={(phone) => setCustomer({ ...customer, phone })}
                  />
                </View>
              </View>
            </View>

            {/* STEP 2: PURCHASE ITEMS LIST */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRowBetween}>
                <View style={styles.cardHeaderRow}>
                  <Tag color="#00897B" size={16} />
                  <Text style={styles.cardTitle}>2. Purchase Items ({items.length})</Text>
                </View>

                <TouchableOpacity style={styles.addItemBtn} onPress={handleOpenAddItem}>
                  <Plus color="#ffffff" size={14} />
                  <Text style={styles.addItemBtnText}>Add Item</Text>
                </TouchableOpacity>
              </View>

              {items.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>No items added to invoice yet</Text>
                  <TouchableOpacity style={styles.emptyAddBtn} onPress={handleOpenAddItem}>
                    <Plus color="#ffffff" size={14} />
                    <Text style={styles.emptyAddBtnText}>Add First Item</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                items.map((item, idx) => (
                  <View key={item.id || idx} style={styles.itemCard}>
                    <View style={styles.itemCardHeader}>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <Text style={styles.itemTitle}>{idx + 1}. {item.articleName}</Text>
                          <View style={[styles.metalBadge, item.metalType === 'Silver' && styles.silverBadge]}>
                            <Text style={[styles.metalBadgeText, item.metalType === 'Silver' && styles.silverBadgeText]}>
                              {item.metalType} • {item.purity?.split(' ')[0] || ''}
                            </Text>
                          </View>
                          {item.huidCode ? (
                            <View style={styles.huidBadge}>
                              <Text style={styles.huidBadgeText}>HUID: {item.huidCode}</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.itemMeta}>
                          Gross: {item.grossWeight || item.weight}g | Stone: {item.stoneDeduction || 0}g | Net: {item.netWeight || item.weight}g | Rate: {formatCurrency(item.rate)}/g | Wastage: {item.wastageGrams}g ({item.wastagePct}%) | GST: {item.taxPct}%
                        </Text>
                      </View>

                      {/* Side-by-Side Non-Stretching Square Action Buttons */}
                      <View style={styles.actionBtnRow}>
                        <TouchableOpacity style={styles.squareIconBtn} onPress={() => handleOpenEditItem(idx)}>
                          <Edit3 color="#00897B" size={16} />
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.squareIconBtn, styles.squareDeleteBtn]} onPress={() => handleRemoveItem(idx)}>
                          <Trash2 color="#e11d48" size={16} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={styles.itemPriceRow}>
                      <Text style={styles.priceLabel}>Item Total Price (incl. Making & Tax):</Text>
                      <Text style={styles.priceValue}>{formatCurrency(item.itemTotal)}</Text>
                    </View>
                  </View>
                ))
              )}
            </View>

            {/* STEP 3: OPTIONAL OLD JEWELLERY TRADE-IN */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRowBetween}>
                <View style={styles.cardHeaderRow}>
                  <Scale color="#00897B" size={16} />
                  <Text style={styles.cardTitle}>
                    3. Optional Old Jewellery Trade-In ({oldJewellery.items?.length || 0})
                  </Text>
                </View>

                <TouchableOpacity style={styles.addItemBtn} onPress={handleOpenAddOldItem}>
                  <Plus color="#ffffff" size={14} />
                  <Text style={styles.addItemBtnText}>+ Add Old Item</Text>
                </TouchableOpacity>
              </View>

              {!oldJewellery.items || oldJewellery.items.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyText}>No old trade-in items added</Text>
                  <TouchableOpacity style={styles.emptyAddBtn} onPress={handleOpenAddOldItem}>
                    <Plus color="#ffffff" size={14} />
                    <Text style={styles.emptyAddBtnText}>+ Add First Old Item</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                oldJewellery.items.map((ogItem, idx) => (
                  <View key={ogItem.id || idx} style={styles.itemCard}>
                    <View style={styles.itemCardHeader}>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <Text style={styles.itemTitle}>{idx + 1}. {ogItem.articleName || 'Old Jewellery Item'}</Text>
                          <View style={[styles.metalBadge, ogItem.metalType === 'Silver' && styles.silverBadge]}>
                            <Text style={[styles.metalBadgeText, ogItem.metalType === 'Silver' && styles.silverBadgeText]}>
                              {ogItem.metalType} • {ogItem.purity?.split(' ')[0] || ''}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.itemMeta}>
                          Gross: {ogItem.grossWeight || 0}g | Stone: {ogItem.stoneDeduction || 0}g | Net: {ogItem.netWeight || 0}g | Rate: {formatCurrency(ogItem.buybackRate)}/g | Loss: {ogItem.meltingLossPct || 0}%
                        </Text>
                      </View>

                      {/* Side-by-Side Non-Stretching Square Action Buttons */}
                      <View style={styles.actionBtnRow}>
                        <TouchableOpacity style={styles.squareIconBtn} onPress={() => handleOpenEditOldItem(idx)}>
                          <Edit3 color="#00897B" size={16} />
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.squareIconBtn, styles.squareDeleteBtn]} onPress={() => handleRemoveOldItem(idx)}>
                          <Trash2 color="#e11d48" size={16} />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={styles.itemPriceRow}>
                      <Text style={styles.priceLabel}>Net Deductible Trade-In Value:</Text>
                      <Text style={styles.priceValueGold}>- {formatCurrency(ogItem.itemTotal)}</Text>
                    </View>
                  </View>
                ))
              )}

              {/* Section 3 Bottom Summary Card */}
              {oldJewellery.items && oldJewellery.items.length > 0 && (
                <View style={styles.summaryCardLight}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                    <View>
                      <Text style={styles.summaryCardTitle}>Total Section 3 Trade-In Summary</Text>
                      <Text style={styles.summaryCardSub}>
                        {oldJewellery.items.length} Item(s) • Total Net Wt: {totalTradeInNetWeight.toFixed(2)}g
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.summaryCardDeductionSub}>Total Deductible Credit</Text>
                      <Text style={styles.summaryCardDeductionValue}>
                        - {formatCurrency(oldJewelleryDeduction)}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* STEP 4: INVOICE TOTALS SUMMARY (SOLID EMERALD HIGH CONTRAST CARD) */}
            <View style={styles.solidEmeraldCard}>
              <Text style={styles.solidCardTitle}>4. Invoice Totals Summary</Text>

              {/* Gross Items Subtotal (Excl. Tax) */}
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Gross Items Subtotal (Excl. Tax):</Text>
                <Text style={styles.summaryValue}>{formatCurrency(grossSubtotalExclTax)}</Text>
              </View>

              {/* Inner GST Box */}
              <View style={styles.innerGstBox}>
                <View style={styles.summaryRowSub}>
                  <Text style={styles.summarySubLabel}>CGST ({(effectiveGstPct / 2).toFixed(2)}%):</Text>
                  <Text style={styles.summarySubValueGold}>{formatCurrency(cgstAmount)}</Text>
                </View>
                <View style={styles.summaryRowSub}>
                  <Text style={styles.summarySubLabel}>SGST ({(effectiveGstPct / 2).toFixed(2)}%):</Text>
                  <Text style={styles.summarySubValueGold}>{formatCurrency(sgstAmount)}</Text>
                </View>
                <View style={styles.summaryRowSubTotal}>
                  <Text style={styles.summaryGoldSubLabel}>Total GST ({effectiveGstPct.toFixed(2)}%):</Text>
                  <Text style={styles.summaryGoldSubValue}>{formatCurrency(totalTaxGst)}</Text>
                </View>
              </View>

              {/* Gross Total (Incl. Tax) */}
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Gross Total (Incl. Tax):</Text>
                <Text style={styles.summaryValue}>{formatCurrency(grossTotalInclTax)}</Text>
              </View>

              {/* Old Jewellery Deduction */}
              {oldJewelleryDeduction > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabelGold}>Less: Old Jewellery Deduction:</Text>
                  <Text style={styles.summaryValueGold}>- {formatCurrency(oldJewelleryDeduction)}</Text>
                </View>
              )}

              {/* NET PAYABLE AMOUNT ROW */}
              <View style={styles.finalPayableRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.finalPayableLabel}>NET PAYABLE AMOUNT</Text>
                  <Text style={styles.finalPayableSub}>Includes taxes & trade-in credit</Text>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.netPayableBigGold}>
                    {formatCurrency(finalPayableAmount)}
                  </Text>
                </View>
              </View>
            </View>

            {/* STEP 5: PAYMENT SPLIT & COLLECT WITH LIVE VALIDATION & FIRESTORE SAVE */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>5. Payment Split & Collect</Text>

              <View style={styles.rowTwo}>
                <View style={{ flex: 1, marginRight: 6 }}>
                  <Text style={styles.label}>Cash Payment (₹)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor="#4A726D"
                    keyboardType="numeric"
                    value={payments.cash}
                    onChangeText={(cash) => setPayments({ ...payments, cash })}
                  />
                </View>

                <View style={{ flex: 1, marginLeft: 6 }}>
                  <Text style={styles.label}>UPI / Card (₹)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor="#4A726D"
                    keyboardType="numeric"
                    value={payments.online}
                    onChangeText={(online) => setPayments({ ...payments, online })}
                  />
                </View>
              </View>

              {/* Dynamic Live Payment Status Badge */}
              {paymentDiff < 0 ? (
                <View style={styles.badgeDueBox}>
                  <Text style={styles.badgeDueLabel}>Balance Due:</Text>
                  <Text style={styles.badgeDueValue}>{formatCurrency(Math.abs(paymentDiff))}</Text>
                </View>
              ) : paymentDiff === 0 ? (
                <View style={styles.badgeSettledBox}>
                  <Text style={styles.badgeSettledText}>Payment Settled ✓</Text>
                </View>
              ) : (
                <View style={styles.badgeChangeBox}>
                  <Text style={styles.badgeChangeLabel}>Change to Return:</Text>
                  <Text style={styles.badgeChangeValue}>{formatCurrency(paymentDiff)}</Text>
                </View>
              )}

              {/* Complete Bill Button */}
              <TouchableOpacity
                style={[styles.submitBtnGradient, (!isPaymentValid || isSaving) && styles.submitBtnDisabled]}
                disabled={!isPaymentValid || isSaving}
                onPress={handleGenerateInvoice}
              >
                <Text style={[styles.submitBtnText, (!isPaymentValid || isSaving) && styles.submitBtnTextDisabled]}>
                  {isSaving ? 'Saving Bill to Cloud...' : 'Complete Bill & Print Receipt'}
                </Text>
                <ArrowRight color={isPaymentValid && !isSaving ? "#FFD700" : "#4A726D"} size={18} />
              </TouchableOpacity>
            </View>
          </ScrollView>
        ) : (
          <DayBook
            onViewReceipt={(invRecord) => setPrintedInvoice({ ...invRecord, viewOnly: true })}
          />
        )}
      </View>

      {/* HEADER SLIDE-OVER DRAWER MENU */}
      <HeaderDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
      />

      {/* SECTION 2: PURCHASE ITEM ENTRY MODAL */}
      {isItemModalOpen && (
        <ItemEntryModal
          isOpen={isItemModalOpen}
          onClose={() => setIsItemModalOpen(false)}
          itemToEdit={editingItemIndex !== null ? items[editingItemIndex] : null}
          onSave={handleSaveItem}
        />
      )}

      {/* SECTION 3: OLD JEWELLERY TRADE-IN MODAL */}
      {isOldItemModalOpen && (
        <OldTradeInItemModal
          isOpen={isOldItemModalOpen}
          onClose={() => setIsOldItemModalOpen(false)}
          itemToEdit={editingOldItemIndex !== null ? oldJewellery.items[editingOldItemIndex] : null}
          onSave={handleSaveOldItem}
        />
      )}

      {/* PRINT RECEIPT MODAL WITH SCROLLABLE CONTENT & STICKY FOOTER BUTTONS */}
      {printedInvoice && (
        <PrintReceiptModal
          invoice={printedInvoice}
          viewOnly={Boolean(printedInvoice.viewOnly)}
          onClose={() => setPrintedInvoice(null)}
          onNewBill={handleResetAll}
        />
      )}
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

// --- SECTION 2: PURCHASE ITEM ENTRY MODAL COMPONENT ---
function ItemEntryModal({ isOpen, onClose, itemToEdit, onSave }) {
  const [form, setForm] = useState(
    itemToEdit || {
      id: `item-${Date.now()}`,
      articleName: '22K Gold Antique Haran',
      huidCode: 'HJ8921',
      metalType: 'Gold',
      purity: '22K (91.6%)',
      customTouchPct: '91.6',
      grossWeight: '15.50',
      stoneDeduction: '0.50',
      netWeight: 15.00,
      isManualNetWeight: false,
      rate: '6830',
      isManualRate: false,
      wastagePct: '5.0',
      makingRate: '450',
      taxPct: '3.0',
      isManualWastage: false,
      isManualMaking: false,
      isManualTax: false,
      itemTotal: 62389.16,
      isManualTotal: false
    }
  );

  const calculated = calculateNewItem(form);

  const handleChange = (field, value) => {
    const next = { ...form, [field]: value };

    if (field === 'netWeight') next.isManualNetWeight = true;
    if (field === 'itemTotal') next.isManualTotal = true;
    if (field === 'rate') next.isManualRate = true;

    if ((field === 'metalType' || field === 'purity' || field === 'customTouchPct') && !next.isManualRate) {
      let r = 6830;
      if (next.metalType === 'Silver') {
        r = next.purity.includes('92.5') ? 85 : 92;
      } else {
        if (next.purity.includes('24K')) r = 7400;
        else if (next.purity.includes('22K')) r = 6830;
        else if (next.purity.includes('18K')) r = 5550;
        else if (next.purity.includes('14K')) r = 4320;
        else if (next.purity === 'Custom Touch %') {
          r = Math.round(7400 * ((Number(next.customTouchPct) || 91.6) / 100));
        }
      }
      next.rate = String(r);
    }

    setForm(next);
  };

  const handleResetOverride = (fieldToReset) => {
    const next = { ...form };
    if (fieldToReset === 'netWeight') next.isManualNetWeight = false;
    if (fieldToReset === 'itemTotal') next.isManualTotal = false;
    setForm(next);
  };

  const handleSave = () => {
    onSave(calculated);
  };

  return (
    <Modal visible={isOpen} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalHeaderTitle}>
              {itemToEdit ? 'Edit Purchase Item' : 'Add New Purchase Item'}
            </Text>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X color="#FFD700" size={18} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ padding: 16 }}>
            {/* Article Name & Optional HUID Code */}
            <View style={styles.rowTwo}>
              <View style={{ flex: 2, marginRight: 6 }}>
                <Text style={styles.label}>Article / Ornament Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 22K Gold Antique Haran"
                  placeholderTextColor="#4A726D"
                  value={form.articleName}
                  onChangeText={(val) => handleChange('articleName', val)}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 6 }}>
                <Text style={styles.label}>HUID Code (6-digit)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. AB1234"
                  placeholderTextColor="#4A726D"
                  autoCapitalize="characters"
                  maxLength={6}
                  value={form.huidCode}
                  onChangeText={(val) => handleChange('huidCode', val)}
                />
              </View>
            </View>

            {/* Metal Type & Purity / Karat Pills */}
            <View style={styles.rowTwo}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <Text style={styles.label}>Metal Type</Text>
                <View style={styles.metalToggleRow}>
                  <TouchableOpacity
                    style={[styles.metalOption, form.metalType === 'Gold' && styles.metalOptionActive]}
                    onPress={() => handleChange('metalType', 'Gold')}
                  >
                    <Text style={[styles.metalOptionText, form.metalType === 'Gold' && styles.metalOptionTextActive]}>Gold</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.metalOption, form.metalType === 'Silver' && styles.metalOptionActive]}
                    onPress={() => handleChange('metalType', 'Silver')}
                  >
                    <Text style={[styles.metalOptionText, form.metalType === 'Silver' && styles.metalOptionTextActive]}>Silver</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={{ flex: 1, marginLeft: 6 }}>
                <Text style={styles.label}>Purity / Karat</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>
                  {['24K (99.9%)', '22K (91.6%)', '18K (75.0%)', '14K (58.5%)', 'Custom Touch %'].map((pOpt) => (
                    <TouchableOpacity
                      key={pOpt}
                      style={[styles.purityBadge, form.purity === pOpt && styles.purityBadgeActive]}
                      onPress={() => handleChange('purity', pOpt)}
                    >
                      <Text style={[styles.purityBadgeText, form.purity === pOpt && styles.purityBadgeTextActive]}>
                        {pOpt.split(' ')[0]}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            {form.purity === 'Custom Touch %' && (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Custom Touch %</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 91.6"
                  placeholderTextColor="#4A726D"
                  keyboardType="numeric"
                  value={form.customTouchPct}
                  onChangeText={(val) => handleChange('customTouchPct', val)}
                />
              </View>
            )}

            {/* Gross Wt, Stone/Dirt Wt, Net Wt */}
            <View style={{ flexDirection: 'row', marginBottom: 10 }}>
              <View style={{ flex: 1, marginRight: 4 }}>
                <Text style={styles.label}>Gross Wt (g)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="15.50"
                  placeholderTextColor="#4A726D"
                  keyboardType="numeric"
                  value={String(form.grossWeight || form.weight || '')}
                  onChangeText={(val) => handleChange('grossWeight', val)}
                />
              </View>

              <View style={{ flex: 1, marginHorizontal: 4 }}>
                <Text style={styles.label}>Stone/Dirt Wt (g)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0.50"
                  placeholderTextColor="#4A726D"
                  keyboardType="numeric"
                  value={String(form.stoneDeduction || '')}
                  onChangeText={(val) => handleChange('stoneDeduction', val)}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.label}>Net Wt (g)</Text>
                  {form.isManualNetWeight && (
                    <TouchableOpacity onPress={() => handleResetOverride('netWeight')}>
                      <Text style={styles.overrideTag}>↺ Auto</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <TextInput
                  style={[styles.input, form.isManualNetWeight && styles.overrideInput]}
                  placeholder="15.00"
                  placeholderTextColor="#4A726D"
                  keyboardType="numeric"
                  value={String(calculated.netWeight)}
                  onChangeText={(val) => handleChange('netWeight', val)}
                />
              </View>
            </View>

            {/* Board Rate & Wastage % */}
            <View style={styles.rowTwo}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <Text style={styles.label}>Board Rate (₹/g)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={form.rate}
                  onChangeText={(val) => handleChange('rate', val)}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 6 }}>
                <Text style={styles.label}>Wastage %</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={form.wastagePct}
                  onChangeText={(val) => handleChange('wastagePct', val)}
                />
              </View>
            </View>

            {/* Making Charges & GST Tax Control with Preset Buttons */}
            <View style={styles.rowTwo}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <Text style={styles.label}>Making Charges (₹/g)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={form.makingRate}
                  onChangeText={(val) => handleChange('makingRate', val)}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 6 }}>
                <Text style={styles.label}>GST Tax (%)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  placeholder="3.0"
                  value={form.taxPct}
                  onChangeText={(val) => handleChange('taxPct', val)}
                />
                
                {/* GST Quick Preset Buttons */}
                <View style={styles.gstPresetsRow}>
                  {['0.0', '1.5', '3.0'].map((preset) => (
                    <TouchableOpacity
                      key={preset}
                      style={[styles.gstPresetBtn, form.taxPct === preset && styles.gstPresetBtnActive]}
                      onPress={() => handleChange('taxPct', preset)}
                    >
                      <Text style={[styles.gstPresetBtnText, form.taxPct === preset && styles.gstPresetBtnTextActive]}>
                        {preset}%
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            {/* Formatted Item Subtotal Display */}
            <View style={styles.tradeInResultCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.tradeInResultLabel}>Item Subtotal (Calculated):</Text>
                {form.isManualTotal ? (
                  <TouchableOpacity onPress={() => handleResetOverride('itemTotal')}>
                    <Text style={styles.overrideTag}>✏ Manual (Reset)</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={{ fontSize: 10, color: '#00897B', fontWeight: 'bold' }}>Auto Formula</Text>
                )}
              </View>
              <TextInput
                style={styles.tradeInResultInput}
                keyboardType="numeric"
                value={form.isManualTotal ? form.itemTotal : formatCurrency(calculated.itemTotal)}
                onChangeText={(val) => handleChange('itemTotal', val)}
              />
            </View>

            {/* Action Button */}
            <TouchableOpacity style={styles.submitBtnGradient} onPress={handleSave}>
              <Text style={styles.submitBtnText}>Save Purchase Item to Bill</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// --- SECTION 3: OLD JEWELLERY TRADE-IN MODAL COMPONENT ---
function OldTradeInItemModal({ isOpen, onClose, itemToEdit, onSave }) {
  const [form, setForm] = useState(
    itemToEdit || {
      id: `og-${Date.now()}`,
      articleName: 'Old Gold Chain',
      metalType: 'Gold',
      purity: '22K (91.6%)',
      customTouchPct: '91.6',
      grossWeight: '10.50',
      stoneDeduction: '0.50',
      netWeight: 10.00,
      isManualNetWeight: false,
      buybackRate: '6400',
      isManualRate: false,
      meltingLossPct: '2.0',
      itemTotal: 62720,
      isManualItemTotal: false
    }
  );

  const calculated = calculateOldJewelleryItem(form);

  const handleChange = (field, value) => {
    const next = { ...form, [field]: value };

    if (field === 'netWeight') next.isManualNetWeight = true;
    if (field === 'itemTotal') next.isManualItemTotal = true;
    if (field === 'buybackRate') next.isManualRate = true;

    if ((field === 'metalType' || field === 'purity' || field === 'customTouchPct') && !next.isManualRate) {
      let rate = 6400;
      if (next.metalType === 'Silver') {
        rate = next.purity.includes('92.5') ? 85 : 92;
      } else {
        if (next.purity.includes('24K')) rate = 7400;
        else if (next.purity.includes('22K')) rate = 6830;
        else if (next.purity.includes('18K')) rate = 5550;
        else if (next.purity.includes('14K')) rate = 4320;
        else if (next.purity === 'Custom Touch %') {
          rate = Math.round(7400 * ((Number(next.customTouchPct) || 91.6) / 100));
        }
      }
      next.buybackRate = String(rate);
    }

    setForm(next);
  };

  const handleResetOverride = (fieldToReset) => {
    const next = { ...form };
    if (fieldToReset === 'netWeight') next.isManualNetWeight = false;
    if (fieldToReset === 'itemTotal') next.isManualItemTotal = false;
    setForm(next);
  };

  const handleSave = () => {
    onSave(calculated);
  };

  return (
    <Modal visible={isOpen} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalHeaderTitle}>
              {itemToEdit ? 'Edit Old Trade-In Item' : 'Add Old Trade-In Item'}
            </Text>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X color="#FFD700" size={18} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ padding: 16 }}>
            {/* Article Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Article Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Old Gold Bangle"
                placeholderTextColor="#4A726D"
                value={form.articleName}
                onChangeText={(val) => handleChange('articleName', val)}
              />
            </View>

            {/* Metal Type & Purity */}
            <View style={styles.rowTwo}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <Text style={styles.label}>Metal Type</Text>
                <View style={styles.metalToggleRow}>
                  <TouchableOpacity
                    style={[styles.metalOption, form.metalType === 'Gold' && styles.metalOptionActive]}
                    onPress={() => handleChange('metalType', 'Gold')}
                  >
                    <Text style={[styles.metalOptionText, form.metalType === 'Gold' && styles.metalOptionTextActive]}>Gold</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.metalOption, form.metalType === 'Silver' && styles.metalOptionActive]}
                    onPress={() => handleChange('metalType', 'Silver')}
                  >
                    <Text style={[styles.metalOptionText, form.metalType === 'Silver' && styles.metalOptionTextActive]}>Silver</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={{ flex: 1, marginLeft: 6 }}>
                <Text style={styles.label}>Purity / Karat</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>
                  {['24K (99.9%)', '22K (91.6%)', '18K (75.0%)', '14K (58.5%)', 'Custom Touch %'].map((pOpt) => (
                    <TouchableOpacity
                      key={pOpt}
                      style={[styles.purityBadge, form.purity === pOpt && styles.purityBadgeActive]}
                      onPress={() => handleChange('purity', pOpt)}
                    >
                      <Text style={[styles.purityBadgeText, form.purity === pOpt && styles.purityBadgeTextActive]}>
                        {pOpt.split(' ')[0]}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            {form.purity === 'Custom Touch %' && (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Custom Touch %</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 91.6"
                  placeholderTextColor="#4A726D"
                  keyboardType="numeric"
                  value={form.customTouchPct}
                  onChangeText={(val) => handleChange('customTouchPct', val)}
                />
              </View>
            )}

            {/* Gross Wt, Stone Wt, Net Wt */}
            <View style={{ flexDirection: 'row', marginBottom: 10 }}>
              <View style={{ flex: 1, marginRight: 4 }}>
                <Text style={styles.label}>Gross Wt (g)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="10.50"
                  placeholderTextColor="#4A726D"
                  keyboardType="numeric"
                  value={form.grossWeight}
                  onChangeText={(val) => handleChange('grossWeight', val)}
                />
              </View>

              <View style={{ flex: 1, marginHorizontal: 4 }}>
                <Text style={styles.label}>Stone/Dirt (g)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0.50"
                  placeholderTextColor="#4A726D"
                  keyboardType="numeric"
                  value={form.stoneDeduction}
                  onChangeText={(val) => handleChange('stoneDeduction', val)}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.label}>Net Wt (g)</Text>
                  {form.isManualNetWeight && (
                    <TouchableOpacity onPress={() => handleResetOverride('netWeight')}>
                      <Text style={styles.overrideTag}>↺ Auto</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <TextInput
                  style={[styles.input, form.isManualNetWeight && styles.overrideInput]}
                  placeholder="10.00"
                  placeholderTextColor="#4A726D"
                  keyboardType="numeric"
                  value={String(calculated.netWeight)}
                  onChangeText={(val) => handleChange('netWeight', val)}
                />
              </View>
            </View>

            {/* Buyback Rate & Melting Loss % */}
            <View style={styles.rowTwo}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <Text style={styles.label}>Buyback Rate (₹/g)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="6400"
                  placeholderTextColor="#4A726D"
                  keyboardType="numeric"
                  value={form.buybackRate}
                  onChangeText={(val) => handleChange('buybackRate', val)}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 6 }}>
                <Text style={styles.label}>Melting Loss (%)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="2.0"
                  placeholderTextColor="#4A726D"
                  keyboardType="numeric"
                  value={form.meltingLossPct}
                  onChangeText={(val) => handleChange('meltingLossPct', val)}
                />
              </View>
            </View>

            {/* Item Total Value Card (Formatted Currency Display) */}
            <View style={styles.tradeInResultCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.tradeInResultLabel}>Item Total Value (₹):</Text>
                {form.isManualItemTotal ? (
                  <TouchableOpacity onPress={() => handleResetOverride('itemTotal')}>
                    <Text style={styles.overrideTag}>✏ Manual (Reset)</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={{ fontSize: 10, color: '#00897B', fontWeight: 'bold' }}>Auto Formula</Text>
                )}
              </View>
              <TextInput
                style={styles.tradeInResultInput}
                keyboardType="numeric"
                value={form.isManualItemTotal ? form.itemTotal : formatCurrency(calculated.itemTotal)}
                onChangeText={(val) => handleChange('itemTotal', val)}
              />
            </View>

            <TouchableOpacity style={styles.submitBtnGradient} onPress={handleSave}>
              <Text style={styles.submitBtnText}>Save Trade-In Item</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// --- ENHANCED PRINT RECEIPT MODAL COMPONENT ---
function PrintReceiptModal({ invoice, viewOnly = false, onClose, onNewBill }) {
  const purchaseItems = invoice.purchaseItems || invoice.items || [];
  const tradeInItems = invoice.tradeInItems || invoice.oldJewellery?.items || [];
  
  const grossExcl = invoice.totals?.grossSubtotalExclTax || invoice.grossSubtotalExclTax || roundMoney(purchaseItems.reduce((s, i) => s + (Number(i.subtotal) || 0), 0));
  const totalTax = invoice.totals?.totalTaxGst || invoice.totalTaxGst || roundMoney(purchaseItems.reduce((s, i) => s + (Number(i.taxAmount) || 0), 0));
  const cgst = invoice.totals?.cgstAmount || invoice.cgstAmount || roundMoney(totalTax / 2);
  const sgst = invoice.totals?.sgstAmount || invoice.sgstAmount || roundMoney(totalTax - cgst);
  const grossIncl = invoice.totals?.grossTotalInclTax || invoice.grossTotalInclTax || roundMoney(grossExcl + totalTax);
  const oldDeduction = invoice.totals?.oldJewelleryDeduction || invoice.oldJewelleryDeduction || (tradeInItems.reduce((s, i) => s + (Number(i.itemTotal) || 0), 0));
  const netPayable = invoice.totals?.netPayableAmount || invoice.finalPayableAmount || roundMoney(Math.max(0, grossIncl - oldDeduction));

  const cashPaid = Number(invoice.payment?.cashPaid || invoice.payments?.cash) || 0;
  const upiPaid = Number(invoice.payment?.upiCardPaid || invoice.payments?.online) || 0;

  const formattedDateTime = formatReceiptDate(invoice);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `SRI SUMANGALI THANGA MALIGAI RECEIPT\nInvoice: ${invoice.invoiceNo}\nDate: ${formattedDateTime}\nCustomer: ${invoice.customer?.name}\nPayable Amount: ${formatCurrency(netPayable)}\nThank you!`
      });
    } catch (e) {}
  };

  const handleNewBill = () => {
    onClose();
    if (onNewBill) onNewBill();
  };

  return (
    <Modal visible animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.receiptModalCard}>
          {/* 1. FIXED MODAL HEADER */}
          <View style={styles.receiptModalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.receiptHeaderTitle}>SRI SUMANGALI THANGA MALIGAI</Text>
              <Text style={styles.receiptSubtitle}>Tax Invoice / Receipt #{invoice.invoiceNo}</Text>
            </View>
            <TouchableOpacity style={styles.receiptCloseCornerBtn} onPress={onClose}>
              <X color="#FFD700" size={18} />
            </TouchableOpacity>
          </View>

          {/* 2. SCROLLABLE RECEIPT CONTENT BODY */}
          <ScrollView
            style={styles.receiptModalBody}
            contentContainerStyle={{ paddingBottom: 16 }}
            showsVerticalScrollIndicator={true}
          >
            <View style={styles.receiptDivider} />

            <Text style={styles.receiptText}>Date: {formattedDateTime}</Text>
            <Text style={styles.receiptText}>Customer: {invoice.customer?.name} ({invoice.customer?.phone})</Text>
            <Text style={styles.receiptText}>Counter ID: {invoice.totals?.counterId || 'DESK_01'}</Text>

            <View style={styles.receiptDivider} />

            {/* PURCHASED ITEMS SECTION */}
            <Text style={styles.receiptSectionHeader}>PURCHASED ITEMS ({purchaseItems.length})</Text>
            {purchaseItems.map((item, idx) => (
              <View key={idx} style={{ marginVertical: 4 }}>
                <Text style={styles.receiptItemTitle}>
                  {idx + 1}. {item.articleName} ({item.metalType} {item.purity?.split(' ')[0]})
                </Text>
                <Text style={styles.receiptItemMeta}>
                  Gross: {item.grossWeight || item.weight}g | Stone: {item.stoneDeduction || 0}g | Net: {item.netWeight || item.weight}g
                </Text>
                <Text style={styles.receiptItemMeta}>
                  Rate: {formatCurrency(item.rate)}/g | Making: {formatCurrency(item.makingCharges || item.makingRate)} | GST: {item.taxPct}%
                </Text>
                <Text style={styles.receiptItemSubtotal}>
                  Subtotal: {formatCurrency(item.itemTotal)}
                </Text>
              </View>
            ))}

            {/* ITEMIZED OLD JEWELLERY TRADE-IN SECTION */}
            {tradeInItems.length > 0 && (
              <View style={styles.tradeInReceiptBox}>
                <Text style={styles.tradeInReceiptHeader}>OLD JEWELLERY TRADE-IN CREDIT ({tradeInItems.length})</Text>
                <View style={styles.receiptDividerDash} />
                {tradeInItems.map((ogItem, idx) => (
                  <View key={idx} style={{ marginVertical: 4 }}>
                    <Text style={styles.tradeInItemTitle}>
                      {idx + 1}. {ogItem.articleName || 'Old Jewellery Item'} ({ogItem.metalType || 'Gold'} {ogItem.purity?.split(' ')[0] || ''})
                    </Text>
                    <Text style={styles.tradeInItemMeta}>
                      Gross: {ogItem.grossWeight || 0}g | Stone: {ogItem.stoneDeduction || 0}g | Net: {ogItem.netWeight || 0}g
                    </Text>
                    <Text style={styles.tradeInItemMeta}>
                      Rate: {formatCurrency(ogItem.buybackRate)}/g | Loss: {ogItem.meltingLossPct || 0}%
                    </Text>
                    <Text style={styles.tradeInItemSubtotal}>
                      Subtotal Credit: - {formatCurrency(ogItem.itemTotal)}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.receiptDivider} />

            {/* COMPLETE TAX & TOTALS BREAKDOWN TABLE */}
            <View style={styles.taxTable}>
              <View style={styles.taxRow}>
                <Text style={styles.taxLabel}>Gross Items Subtotal (Excl. Tax):</Text>
                <Text style={styles.taxValue}>{formatCurrency(grossExcl)}</Text>
              </View>
              <View style={styles.taxRow}>
                <Text style={styles.taxSubLabel}>CGST (1.50%):</Text>
                <Text style={styles.taxSubValue}>{formatCurrency(cgst)}</Text>
              </View>
              <View style={styles.taxRow}>
                <Text style={styles.taxSubLabel}>SGST (1.50%):</Text>
                <Text style={styles.taxSubValue}>{formatCurrency(sgst)}</Text>
              </View>
              <View style={styles.taxRowBold}>
                <Text style={styles.taxBoldLabel}>Total GST (3.00%):</Text>
                <Text style={styles.taxBoldValue}>{formatCurrency(totalTax)}</Text>
              </View>
              <View style={styles.taxRow}>
                <Text style={styles.taxLabel}>Gross Total (Incl. Tax):</Text>
                <Text style={styles.taxValue}>{formatCurrency(grossIncl)}</Text>
              </View>
              {oldDeduction > 0 && (
                <View style={styles.taxRowGold}>
                  <Text style={styles.taxGoldLabel}>Less: Old Jewellery Credit:</Text>
                  <Text style={styles.taxGoldValue}>- {formatCurrency(oldDeduction)}</Text>
                </View>
              )}
              
              {/* NET PAYABLE GRAND TOTAL ROW */}
              <View style={styles.grandTotalRow}>
                <Text style={styles.grandTotalLabel}>GRAND TOTAL / NET PAYABLE:</Text>
                <Text style={styles.grandTotalValue}>{formatCurrency(netPayable)}</Text>
              </View>
            </View>

            {/* SETTLEMENT SUMMARY FOOTER */}
            <View style={styles.settlementFooter}>
              <Text style={styles.settlementTitle}>PAYMENT SETTLEMENT SUMMARY</Text>
              <View style={styles.settlementBadgesRow}>
                {cashPaid > 0 && (
                  <Text style={styles.settlementBadgeCash}>Cash Paid: {formatCurrency(cashPaid)}</Text>
                )}
                {upiPaid > 0 && (
                  <Text style={styles.settlementBadgeUPI}>UPI/Card Paid: {formatCurrency(upiPaid)}</Text>
                )}
              </View>
            </View>
          </ScrollView>

          {/* 3. STICKY FOOTER ACTION BUTTONS */}
          <View style={styles.receiptModalFooter}>
            <TouchableOpacity
              style={[styles.submitBtnGradient, { flex: 1, backgroundColor: '#00897B' }]}
              onPress={handleShare}
            >
              <Share2 color="#FFD700" size={16} />
              <Text style={[styles.submitBtnText, { color: '#FFD700', fontSize: 13 }]}>Share / Print</Text>
            </TouchableOpacity>

            {viewOnly ? (
              <TouchableOpacity
                style={[styles.submitBtnGradient, styles.secondaryCloseBtn]}
                onPress={onClose}
              >
                <Text style={styles.secondaryCloseBtnText}>✖ Close</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.submitBtnGradient, { flex: 1, backgroundColor: '#00695C' }]}
                onPress={handleNewBill}
              >
                <Text style={[styles.submitBtnText, { fontSize: 13 }]}>+ New Bill / Clear</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#00897B' },
  mainLayout: { flex: 1, width: '100%', backgroundColor: '#F0F7F6' },

  // Responsive Header Bar (#00897B)
  header: {
    backgroundColor: '#00897B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#00695C',
    width: '100%',
    overflow: 'hidden'
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%' },
  brandRow: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, marginRight: 8 },
  hamburgerBtn: { padding: 7, backgroundColor: '#00695C', borderRadius: 8, marginRight: 8 },
  brandTitle: { color: '#FFD700', fontWeight: '800', fontSize: 16, letterSpacing: 1 },
  brandTagline: { color: '#E0F2F1', fontSize: 11, fontWeight: '500', opacity: 0.8 },
  
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justify: 'center',
    backgroundColor: 'rgba(7, 44, 39, 0.5)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#00695C'
  },
  resetText: { color: '#FFD700', fontWeight: '600', fontSize: 11, marginLeft: 4 },
  
  body: { flex: 1, backgroundColor: '#F0F7F6', padding: 16 },
  
  card: {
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
    elevation: 3,
    maxWidth: '100%',
    width: '100%'
  },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  cardHeaderRowBetween: {
    flexDirection: 'row',
    justify: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12
  },
  cardTitle: { fontWeight: '800', fontSize: 15, color: '#0B3C36', marginLeft: 6, letterSpacing: -0.2 },
  inputGroup: { marginBottom: 10 },
  label: { fontSize: 11, fontWeight: '600', color: '#4A726D', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, padding: 10, fontSize: 13, backgroundColor: '#ffffff', color: '#0B3C36', fontWeight: '600' },
  rowTwo: { flexDirection: 'row', marginBottom: 10 },
  addItemBtn: { backgroundColor: '#00897B', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, flexDirection: 'row', alignItems: 'center' },
  addItemBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 12, marginLeft: 4 },
  emptyBox: { padding: 20, alignItems: 'center', borderStyle: 'dashed', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10 },
  emptyText: { color: '#64748b', fontSize: 12, fontWeight: '500', marginBottom: 8 },
  emptyAddBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#00897B', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  emptyAddBtnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 12, marginLeft: 4 },
  itemCard: { backgroundColor: '#F0F7F6', borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#D1E7E4', maxWidth: '100%' },
  itemCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 6 },
  itemTitle: { fontWeight: '700', fontSize: 13, color: '#0B3C36' },
  metalBadge: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  metalBadgeText: { color: '#92400e', fontWeight: 'bold', fontSize: 10 },
  huidBadge: { backgroundColor: '#e0f2fe', borderWidth: 1, borderColor: '#bae6fd', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  huidBadgeText: { color: '#0369a1', fontWeight: 'bold', fontSize: 10 },
  silverBadge: { backgroundColor: '#f1f5f9', borderColor: '#cbd5e1' },
  silverBadgeText: { color: '#475569' },
  itemMeta: { fontSize: 11, color: '#64748b', marginTop: 2 },
  
  actionBtnRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  squareIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#F0F7F6',
    borderWidth: 1,
    borderColor: '#D1E7E4',
    justify: 'center',
    alignItems: 'center'
  },
  squareDeleteBtn: {
    backgroundColor: '#ffe4e6',
    borderColor: '#fecdd3'
  },

  itemPriceRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: '#D1E7E4', flexWrap: 'wrap', gap: 4 },
  priceLabel: { fontSize: 11, color: '#64748b', fontWeight: '600' },
  priceValue: { fontSize: 13, fontWeight: '800', color: '#00695C' },
  priceValueGold: { fontSize: 13, fontWeight: '900', color: '#D4AF37' },
  metalToggleRow: { flexDirection: 'row', backgroundColor: '#F0F7F6', borderRadius: 10, padding: 3, borderWidth: 1, borderColor: '#D1E7E4' },
  metalOption: { flex: 1, paddingVertical: 6, alignItems: 'center', borderRadius: 7 },
  metalOptionActive: { backgroundColor: '#00897B' },
  metalOptionText: { color: '#4A726D', fontWeight: '600', fontSize: 12 },
  metalOptionTextActive: { color: '#ffffff', fontWeight: '700' },
  purityRow: { flexDirection: 'row', gap: 4, paddingVertical: 2 },
  purityBadge: { backgroundColor: '#ffffff', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#cbd5e1' },
  purityBadgeActive: { backgroundColor: '#00897B', borderColor: '#00695C' },
  purityBadgeText: { color: '#475569', fontSize: 11, fontWeight: '600' },
  purityBadgeTextActive: { color: '#ffffff', fontWeight: '800' },
  gstPresetsRow: { flexDirection: 'row', gap: 4, marginTop: 4 },
  gstPresetBtn: { backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1, borderColor: '#cbd5e1' },
  gstPresetBtnActive: { backgroundColor: '#00897B', borderColor: '#00695C' },
  gstPresetBtnText: { color: '#475569', fontSize: 10, fontWeight: 'bold' },
  gstPresetBtnTextActive: { color: '#ffffff' },
  tradeInResultCard: { backgroundColor: '#fffbeb', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#fde68a', marginVertical: 8 },
  tradeInResultLabel: { fontSize: 11, fontWeight: '700', color: '#78350f' },
  tradeInResultInput: { fontSize: 18, fontWeight: '800', color: '#78350f', marginTop: 4 },
  summaryCardLight: { backgroundColor: '#fffbeb', padding: 14, borderRadius: 14, borderWidth: 1, borderColor: '#fcd34d', marginTop: 6 },
  summaryCardTitle: { color: '#78350f', fontSize: 12, fontWeight: '800' },
  summaryCardSub: { color: '#92400e', fontSize: 11, marginTop: 2, fontWeight: '500' },
  summaryCardDeductionSub: { color: '#78350f', fontSize: 10, fontWeight: '600' },
  summaryCardDeductionValue: { color: '#78350f', fontSize: 18, fontWeight: '900' },
  
  // Section 4 Solid Emerald High Contrast Card (#0B3C36)
  solidEmeraldCard: {
    backgroundColor: '#0B3C36',
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#00695C',
    shadowColor: '#0B3C36',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    maxWidth: '100%',
    width: '100%'
  },
  solidCardTitle: { color: '#fbbf24', fontWeight: 'bold', fontSize: 16, marginBottom: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 3, flexWrap: 'wrap', gap: 4 },
  summaryLabel: { color: '#E0F2F1', fontSize: 12, fontWeight: '600' },
  summaryValue: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  summaryLabelGold: { color: '#FFC107', fontSize: 12, fontWeight: '600' },
  summaryValueGold: { color: '#FFC107', fontWeight: '800', fontSize: 13 },
  
  innerGstBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 12,
    padding: 12,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)'
  },
  summaryRowSub: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 2 },
  summarySubLabel: { color: '#E0F2F1', fontSize: 11 },
  summarySubValueGold: { color: '#FFC107', fontSize: 11, fontWeight: '600' },
  summaryRowSubTotal: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.15)' },
  summaryGoldSubLabel: { color: '#FFD700', fontSize: 11, fontWeight: 'bold' },
  summaryGoldSubValue: { color: '#FFD700', fontSize: 11, fontWeight: 'bold' },

  finalPayableRow: {
    flexDirection: 'row',
    justify: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
    flexWrap: 'wrap',
    gap: 6
  },
  finalPayableLabel: { color: '#E0F2F1', fontWeight: '800', fontSize: 12, letterSpacing: 0.5 },
  finalPayableSub: { color: 'rgba(209, 231, 228, 0.8)', fontSize: 11, marginTop: 1 },
  netPayableBigGold: {
    color: '#FFD700',
    fontWeight: '900',
    fontSize: 28,
    textAlign: 'right',
    letterSpacing: -0.5
  },

  badgeDueBox: {
    backgroundColor: '#ffe4e6',
    borderColor: '#fecdd3',
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    flexDirection: 'row',
    justify: 'space-between',
    alignItems: 'center',
    marginVertical: 8
  },
  badgeDueLabel: { color: '#e11d48', fontWeight: 'bold', fontSize: 12 },
  badgeDueValue: { color: '#e11d48', fontWeight: '900', fontSize: 15 },

  badgeSettledBox: {
    backgroundColor: '#dcfce7',
    borderColor: '#bbf7d0',
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: 8
  },
  badgeSettledText: { color: '#15803d', fontWeight: '900', fontSize: 13 },

  badgeChangeBox: {
    backgroundColor: '#e0f2fe',
    borderColor: '#bae6fd',
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
    flexDirection: 'row',
    justify: 'space-between',
    alignItems: 'center',
    marginVertical: 8
  },
  badgeChangeLabel: { color: '#0369a1', fontWeight: 'bold', fontSize: 12 },
  badgeChangeValue: { color: '#0369a1', fontWeight: '900', fontSize: 15 },

  submitBtnGradient: {
    backgroundColor: '#00897B',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    flexDirection: 'row',
    justify: 'center',
    alignItems: 'center',
    marginTop: 12,
    shadowColor: '#00897B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4
  },
  submitBtnDisabled: {
    backgroundColor: '#cbd5e1',
    shadowOpacity: 0,
    elevation: 0
  },
  submitBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 15, marginRight: 8 },
  submitBtnTextDisabled: { color: '#94a3b8' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(11, 60, 54, 0.75)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  
  receiptModalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    overflow: 'hidden',
    maxHeight: '90%',
    width: '100%',
    maxWidth: 520,
    flexDirection: 'column'
  },
  receiptModalHeader: {
    backgroundColor: '#00897B',
    padding: 16,
    flexDirection: 'row',
    justify: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#00695C'
  },
  receiptModalBody: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  receiptModalFooter: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#D1E7E4',
    flexDirection: 'row',
    gap: 10
  },

  modalCard: { backgroundColor: '#ffffff', borderRadius: 20, overflow: 'hidden', maxHeight: '90%' },
  modalHeader: { backgroundColor: '#00897B', padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalHeaderTitle: { color: '#FFD700', fontWeight: 'bold', fontSize: 14 },
  closeBtn: { padding: 4, backgroundColor: '#00695C', borderRadius: 6 },
  overrideTag: { color: '#00897B', fontSize: 10, fontWeight: 'bold' },
  overrideInput: { borderColor: '#00897B', backgroundColor: '#F0F7F6' },
  
  receiptHeaderTitle: { fontSize: 18, fontWeight: '900', color: '#FFD700', textAlign: 'center', letterSpacing: 1 },
  receiptSubtitle: { fontSize: 11, color: '#E0F2F1', textAlign: 'center', marginTop: 2 },
  receiptDivider: { height: 1, backgroundColor: '#D1E7E4', marginVertical: 10 },
  receiptDividerDash: { height: 1, backgroundColor: '#FFC107', marginVertical: 6 },
  receiptText: { fontSize: 12, color: '#0B3C36', marginVertical: 2 },
  receiptSectionHeader: { fontSize: 11, fontWeight: '900', color: '#00897B', marginBottom: 4, letterSpacing: 0.5 },
  receiptItemTitle: { fontSize: 12, fontWeight: 'bold', color: '#0B3C36' },
  receiptItemMeta: { fontSize: 11, color: '#4A726D' },
  receiptItemSubtotal: { fontSize: 11, fontWeight: 'bold', color: '#00695C', marginTop: 2 },
  
  tradeInReceiptBox: {
    backgroundColor: '#F0F7F6',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#D1E7E4',
    marginVertical: 8
  },
  tradeInReceiptHeader: { fontSize: 11, fontWeight: '900', color: '#0B3C36', letterSpacing: 0.5 },
  tradeInItemTitle: { fontSize: 12, fontWeight: 'bold', color: '#0B3C36' },
  tradeInItemMeta: { fontSize: 11, color: '#4A726D' },
  tradeInItemSubtotal: { fontSize: 11, fontWeight: '900', color: '#00695C', marginTop: 2 },

  taxTable: { backgroundColor: '#F0F7F6', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#D1E7E4', marginVertical: 6 },
  taxRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2 },
  taxLabel: { fontSize: 11, color: '#4A726D' },
  taxValue: { fontSize: 11, fontWeight: '700', color: '#0B3C36' },
  taxSubLabel: { fontSize: 11, color: '#4A726D', paddingLeft: 8 },
  taxSubValue: { fontSize: 11, fontWeight: '600', color: '#0B3C36' },
  taxRowBold: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2, paddingTop: 2, borderTopWidth: 1, borderTopColor: '#D1E7E4' },
  taxBoldLabel: { fontSize: 11, fontWeight: 'bold', color: '#00897B' },
  taxBoldValue: { fontSize: 11, fontWeight: 'bold', color: '#00897B' },
  taxRowGold: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2 },
  taxGoldLabel: { fontSize: 11, fontWeight: 'bold', color: '#00695C' },
  taxGoldValue: { fontSize: 11, fontWeight: 'bold', color: '#00695C' },

  grandTotalRow: {
    flexDirection: 'row',
    justify: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1.5,
    borderTopColor: '#D1E7E4'
  },
  grandTotalLabel: { fontSize: 12, fontWeight: '900', color: '#0B3C36' },
  grandTotalValue: { fontSize: 16, fontWeight: '900', color: '#00695C' },

  settlementFooter: { backgroundColor: '#E8F5E9', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#C8E6C9', marginTop: 6 },
  settlementTitle: { fontSize: 10, fontWeight: '900', color: '#2E7D32', letterSpacing: 0.5, marginBottom: 4 },
  settlementBadgesRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  settlementBadgeCash: { fontSize: 11, fontWeight: 'bold', color: '#2E7D32' },
  settlementBadgeUPI: { fontSize: 11, fontWeight: 'bold', color: '#00695C' },

  receiptCloseCornerBtn: {
    padding: 6,
    backgroundColor: '#00695C',
    borderRadius: 8
  },
  secondaryCloseBtn: {
    flex: 1,
    backgroundColor: '#F0F7F6',
    borderWidth: 1,
    borderColor: '#D1E7E4',
    shadowOpacity: 0,
    elevation: 0
  },
  secondaryCloseBtnText: {
    color: '#0B3C36',
    fontWeight: '800',
    fontSize: 13
  }
});
