import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  SafeAreaView,
  StatusBar,
  Share,
  Platform
} from 'react-native';
import {
  Sparkles,
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  ArrowRight,
  Check,
  X,
  Printer,
  Share2,
  CheckCircle2,
  Scale,
  Wallet,
  QrCode,
  User,
  Phone,
  Tag,
  ChevronDown
} from 'lucide-react-native';

// --- JEWELLERY MATH ENGINE ---
const roundMoney = (num) => Math.round((Number(num) || 0) * 100) / 100;
const roundWeight = (num) => Math.round((Number(num) || 0) * 1000) / 1000;

function calculateNewItem(item) {
  const weight = Number(item.weight) || 0;
  const rate = Number(item.rate) || 0;
  const wastagePct = Number(item.wastagePct) || 0;
  const makingRate = Number(item.makingRate) || 0;
  const taxPct = Number(item.taxPct) || 3.0;

  // Auto Calculations
  const wastageGrams = item.isManualWastage
    ? Number(item.wastageGrams) || 0
    : roundWeight((weight * wastagePct) / 100);

  const effectiveWeight = roundWeight(weight + wastageGrams);
  const baseCost = roundMoney(effectiveWeight * rate);

  const makingCharges = item.isManualMaking
    ? Number(item.makingCharges) || 0
    : roundMoney(makingRate * weight);

  const subtotal = roundMoney(baseCost + makingCharges);

  const taxAmount = item.isManualTax
    ? Number(item.taxAmount) || 0
    : roundMoney((subtotal * taxPct) / 100);

  const itemTotal = item.isManualTotal
    ? Number(item.itemTotal) || 0
    : roundMoney(subtotal + taxAmount);

  return {
    ...item,
    wastageGrams,
    effectiveWeight,
    baseCost,
    makingCharges,
    subtotal,
    taxAmount,
    itemTotal
  };
}

function calculateOldJewellery(oldItem) {
  if (!oldItem.enabled) return { ...oldItem, tradeInValue: 0 };

  const weight = Number(oldItem.weight) || 0;
  const rate = Number(oldItem.rate) || 0;
  const wastagePct = Number(oldItem.wastagePct) || 0;

  const effectiveWeight = roundWeight(weight * (1 - wastagePct / 100));
  const tradeInValue = oldItem.isManualTradeIn
    ? Number(oldItem.tradeInValue) || 0
    : roundMoney(effectiveWeight * rate);

  return {
    ...oldItem,
    effectiveWeight,
    tradeInValue
  };
}

export default function App() {
  // Customer Info State
  const [customer, setCustomer] = useState({
    name: 'Ramesh Kumar',
    phone: '9876543210'
  });

  // Sales Items List
  const [items, setItems] = useState([
    calculateNewItem({
      id: '1',
      articleName: '22K Gold Antique Haran',
      metalType: 'Gold',
      weight: '15.0',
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

  // Optional Old Jewellery Trade-In State
  const [oldJewellery, setOldJewellery] = useState({
    enabled: false,
    articleName: 'Old Gold Chain',
    metalType: 'Gold',
    weight: '5.0',
    rate: '6400',
    wastagePct: '2.0',
    tradeInValue: 31360,
    isManualTradeIn: false
  });

  // Manual Overrides for Final Totals
  const [totalsOverride, setTotalsOverride] = useState({
    isManualFinal: false,
    manualFinalAmount: ''
  });

  // Payments State
  const [payments, setPayments] = useState({
    cash: '30000',
    online: '50000'
  });

  // Modal States
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemIndex, setEditingIndex] = useState(null);
  const [printedInvoice, setPrintedInvoice] = useState(null);

  // Computed Totals
  const grossItemsTotal = items.reduce((sum, i) => sum + (Number(i.itemTotal) || 0), 0);
  const oldJewelleryDeduction = oldJewellery.enabled ? Number(oldJewellery.tradeInValue) || 0 : 0;
  
  const computedFinalAmount = Math.max(0, grossItemsTotal - oldJewelleryDeduction);
  const finalPayableAmount = totalsOverride.isManualFinal
    ? Number(totalsOverride.manualFinalAmount) || 0
    : computedFinalAmount;

  const cashPaid = Number(payments.cash) || 0;
  const onlinePaid = Number(payments.online) || 0;
  const totalPaid = cashPaid + onlinePaid;
  const balanceDue = Math.max(0, finalPayableAmount - totalPaid);

  // Item Handlers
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
  };

  const handleRemoveItem = (idx) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  // Reset Form Draft
  const handleResetBill = () => {
    setCustomer({ name: '', phone: '' });
    setItems([]);
    setOldJewellery({
      enabled: false,
      articleName: '',
      metalType: 'Gold',
      weight: '',
      rate: '6400',
      wastagePct: '0',
      tradeInValue: 0,
      isManualTradeIn: false
    });
    setPayments({ cash: '', online: '' });
    setTotalsOverride({ isManualFinal: false, manualFinalAmount: '' });
  };

  // Final Save & Print Trigger
  const handleCompleteBill = () => {
    const invoice = {
      invoiceNo: `SJ-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      customer,
      items,
      oldJewellery: oldJewellery.enabled ? oldJewellery : null,
      grossItemsTotal,
      oldJewelleryDeduction,
      finalPayableAmount,
      payments: { cash: cashPaid, online: onlinePaid, balanceDue }
    };
    setPrintedInvoice(invoice);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0f1d" />

      {/* Elegant Showroom Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.brandContainer}>
            <View style={styles.brandIcon}>
              <Text style={styles.brandIconText}>SJ</Text>
            </View>
            <View>
              <Text style={styles.brandTitle}>SUMANGALI JEWELLERS</Text>
              <Text style={styles.brandTagline}>Sales Billing POS System</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.resetButton} onPress={handleResetBill}>
            <RotateCcw color="#d97706" size={14} />
            <Text style={styles.resetText}>New Draft</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* STEP 1: CUSTOMER DETAILS */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <User color="#d97706" size={16} />
            <Text style={styles.cardTitle}>1. Customer Details</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Customer Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter customer full name"
              placeholderTextColor="#94a3b8"
              value={customer.name}
              onChangeText={(name) => setCustomer({ ...customer, name })}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter 10-digit mobile number"
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
              value={customer.phone}
              onChangeText={(phone) => setCustomer({ ...customer, phone })}
            />
          </View>
        </View>

        {/* STEP 2: SALES ITEMS SECTION */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRowBetween}>
            <View style={styles.cardHeaderRow}>
              <Tag color="#d97706" size={16} />
              <Text style={styles.cardTitle}>2. Sale Items ({items.length})</Text>
            </View>

            <TouchableOpacity style={styles.addItemBtn} onPress={handleOpenAddItem}>
              <Plus color="#0f172a" size={14} />
              <Text style={styles.addItemBtnText}>Add Item</Text>
            </TouchableOpacity>
          </View>

          {items.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No items added to invoice yet</Text>
              <TouchableOpacity style={styles.emptyAddBtn} onPress={handleOpenAddItem}>
                <Plus color="#d97706" size={16} />
                <Text style={styles.emptyAddBtnText}>Add First Item</Text>
              </TouchableOpacity>
            </View>
          ) : (
            items.map((item, idx) => (
              <View key={item.id || idx} style={styles.itemCard}>
                <View style={styles.itemCardHeader}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.itemTitle}>{idx + 1}. {item.articleName}</Text>
                      <View style={[styles.metalBadge, item.metalType === 'Silver' && styles.silverBadge]}>
                        <Text style={[styles.metalBadgeText, item.metalType === 'Silver' && styles.silverBadgeText]}>
                          {item.metalType}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.itemMeta}>
                      Weight: {item.weight}g | Rate: ₹{item.rate}/g | Wastage: {item.wastageGrams}g ({item.wastagePct}%)
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity style={styles.iconBtn} onPress={() => handleOpenEditItem(idx)}>
                      <Edit3 color="#475569" size={15} />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.iconBtn, styles.deleteBtn]} onPress={() => handleRemoveItem(idx)}>
                      <Trash2 color="#e11d48" size={15} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.itemPriceRow}>
                  <Text style={styles.priceLabel}>Item Total Price (incl. Making & Tax):</Text>
                  <Text style={styles.priceValue}>₹{item.itemTotal?.toLocaleString('en-IN')}</Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* STEP 3: OPTIONAL OLD JEWELLERY ARTICLE (TRADE-IN) BLOCK */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRowBetween}>
            <View style={styles.cardHeaderRow}>
              <Scale color="#d97706" size={16} />
              <Text style={styles.cardTitle}>3. Optional Old Jewellery Trade-In</Text>
            </View>

            <TouchableOpacity
              style={[styles.toggleBtn, oldJewellery.enabled && styles.toggleBtnActive]}
              onPress={() => setOldJewellery((prev) => calculateOldJewellery({ ...prev, enabled: !prev.enabled }))}
            >
              <Text style={[styles.toggleBtnText, oldJewellery.enabled && styles.toggleBtnTextActive]}>
                {oldJewellery.enabled ? 'Enabled ✓' : '+ Enable Trade-In'}
              </Text>
            </TouchableOpacity>
          </View>

          {oldJewellery.enabled && (
            <View style={styles.tradeInForm}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Old Article Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Old Gold Chain, Old Silver Coin"
                  placeholderTextColor="#94a3b8"
                  value={oldJewellery.articleName}
                  onChangeText={(articleName) => setOldJewellery(calculateOldJewellery({ ...oldJewellery, articleName }))}
                />
              </View>

              <View style={styles.rowTwo}>
                <View style={{ flex: 1, marginRight: 6 }}>
                  <Text style={styles.label}>Metal Type</Text>
                  <View style={styles.metalToggleRow}>
                    <TouchableOpacity
                      style={[styles.metalOption, oldJewellery.metalType === 'Gold' && styles.metalOptionActive]}
                      onPress={() => setOldJewellery(calculateOldJewellery({ ...oldJewellery, metalType: 'Gold' }))}
                    >
                      <Text style={[styles.metalOptionText, oldJewellery.metalType === 'Gold' && styles.metalOptionTextActive]}>Gold</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.metalOption, oldJewellery.metalType === 'Silver' && styles.metalOptionActive]}
                      onPress={() => setOldJewellery(calculateOldJewellery({ ...oldJewellery, metalType: 'Silver' }))}
                    >
                      <Text style={[styles.metalOptionText, oldJewellery.metalType === 'Silver' && styles.metalOptionTextActive]}>Silver</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={{ flex: 1, marginLeft: 6 }}>
                  <Text style={styles.label}>Scrap Weight (g)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0.00"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    value={oldJewellery.weight}
                    onChangeText={(weight) => setOldJewellery(calculateOldJewellery({ ...oldJewellery, weight }))}
                  />
                </View>
              </View>

              <View style={styles.rowTwo}>
                <View style={{ flex: 1, marginRight: 6 }}>
                  <Text style={styles.label}>Current Metal Rate (₹/g)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Rate/g"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    value={oldJewellery.rate}
                    onChangeText={(rate) => setOldJewellery(calculateOldJewellery({ ...oldJewellery, rate }))}
                  />
                </View>

                <View style={{ flex: 1, marginLeft: 6 }}>
                  <Text style={styles.label}>Wastage %</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="%"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    value={oldJewellery.wastagePct}
                    onChangeText={(wastagePct) => setOldJewellery(calculateOldJewellery({ ...oldJewellery, wastagePct }))}
                  />
                </View>
              </View>

              <View style={styles.tradeInResultCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.tradeInResultLabel}>Old Jewellery Trade-In Value Deduction:</Text>
                  {oldJewellery.isManualTradeIn && <Text style={styles.overrideTag}>✏ Manual</Text>}
                </View>
                <TextInput
                  style={styles.tradeInResultInput}
                  keyboardType="numeric"
                  value={String(oldJewellery.tradeInValue)}
                  onChangeText={(val) => setOldJewellery({ ...oldJewellery, tradeInValue: Number(val) || 0, isManualTradeIn: true })}
                />
              </View>
            </View>
          )}
        </View>

        {/* STEP 4: FINAL PAYABLE SUMMARY */}
        <View style={styles.darkCard}>
          <Text style={styles.darkCardTitle}>4. Invoice Totals Summary</Text>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Gross Sale Items Total:</Text>
            <Text style={styles.summaryValue}>₹{grossItemsTotal.toLocaleString('en-IN')}</Text>
          </View>

          {oldJewellery.enabled && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabelGold}>Old Jewellery Deduction:</Text>
              <Text style={styles.summaryValueGold}>- ₹{oldJewelleryDeduction.toLocaleString('en-IN')}</Text>
            </View>
          )}

          <View style={styles.finalPayableRow}>
            <View>
              <Text style={styles.finalPayableLabel}>FINAL PAYABLE AMOUNT</Text>
              <Text style={styles.finalPayableSub}>Tax & Trade-in Net</Text>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <TextInput
                style={styles.finalPayableInput}
                keyboardType="numeric"
                value={String(finalPayableAmount)}
                onChangeText={(val) => setTotalsOverride({ isManualFinal: true, manualFinalAmount: val })}
              />
            </View>
          </View>
        </View>

        {/* STEP 5: PAYMENT BREAKDOWN */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Wallet color="#d97706" size={16} />
            <Text style={styles.cardTitle}>5. Payment Breakdown</Text>
          </View>

          <View style={styles.rowTwo}>
            <View style={{ flex: 1, marginRight: 6 }}>
              <Text style={styles.label}>💵 Money Cash (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="₹ 0"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                value={payments.cash}
                onChangeText={(cash) => setPayments({ ...payments, cash })}
              />
            </View>

            <View style={{ flex: 1, marginLeft: 6 }}>
              <Text style={styles.label}>💳 Online UPI / Card (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="₹ 0"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                value={payments.online}
                onChangeText={(online) => setPayments({ ...payments, online })}
              />
            </View>
          </View>

          {balanceDue > 0 && (
            <View style={styles.balanceDueBox}>
              <Text style={styles.balanceDueLabel}>Outstanding Balance Due:</Text>
              <Text style={styles.balanceDueValue}>₹{balanceDue.toLocaleString('en-IN')}</Text>
            </View>
          )}

          <TouchableOpacity style={styles.submitBtn} onPress={handleCompleteBill}>
            <Text style={styles.submitBtnText}>Save Invoice & Print Receipt</Text>
            <ArrowRight color="#0f172a" size={18} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* NEW ITEM POP-UP MODAL */}
      {isItemModalOpen && (
        <NewItemModal
          visible={isItemModalOpen}
          editingItem={editingItemIndex !== null ? items[editingItemIndex] : null}
          onClose={() => setIsItemModalOpen(false)}
          onSave={handleSaveItem}
        />
      )}

      {/* PRINT RECEIPT MODAL */}
      {printedInvoice && (
        <PrintReceiptModal invoice={printedInvoice} onClose={() => setPrintedInvoice(null)} />
      )}
    </SafeAreaView>
  );
}

// --- NEW ITEM POP-UP MODAL COMPONENT ---
function NewItemModal({ visible, editingItem, onClose, onSave }) {
  const getInitial = () => {
    if (editingItem) return { ...editingItem };
    return {
      id: `item-${Date.now()}`,
      articleName: '',
      metalType: 'Gold',
      weight: '',
      rate: '6830',
      wastagePct: '5.0',
      makingRate: '450',
      taxPct: '3.0',
      isManualWastage: false,
      isManualMaking: false,
      isManualTax: false,
      isManualTotal: false
    };
  };

  const [form, setForm] = useState(getInitial);
  const calculated = calculateNewItem(form);

  const handleSave = () => {
    onSave(calculated);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalHeaderTitle}>
              {editingItem ? 'Edit Jewellery Item' : 'Add New Jewellery Item'}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X color="#fff" size={18} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ padding: 16 }}>
            {/* Article Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>1. Article Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 22K Gold Haran, Silver Payal, Ring"
                placeholderTextColor="#94a3b8"
                value={form.articleName}
                onChangeText={(articleName) => setForm({ ...form, articleName })}
              />
            </View>

            {/* Metal Selector */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>2. Metal Type</Text>
              <View style={styles.metalToggleRow}>
                <TouchableOpacity
                  style={[styles.metalOption, form.metalType === 'Gold' && styles.metalOptionActive]}
                  onPress={() => setForm({ ...form, metalType: 'Gold', rate: form.rate === '92' ? '6830' : form.rate })}
                >
                  <Text style={[styles.metalOptionText, form.metalType === 'Gold' && styles.metalOptionTextActive]}>Gold</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.metalOption, form.metalType === 'Silver' && styles.metalOptionActive]}
                  onPress={() => setForm({ ...form, metalType: 'Silver', rate: '92' })}
                >
                  <Text style={[styles.metalOptionText, form.metalType === 'Silver' && styles.metalOptionTextActive]}>Silver</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Weight & Metal Rate */}
            <View style={styles.rowTwo}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <Text style={styles.label}>3. Weight (grams)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0.00"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  value={form.weight}
                  onChangeText={(weight) => setForm({ ...form, weight })}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 6 }}>
                <Text style={styles.label}>4. Current Rate (₹/g)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Rate/g"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  value={form.rate}
                  onChangeText={(rate) => setForm({ ...form, rate })}
                />
              </View>
            </View>

            {/* Wastage % & Wastage Grams */}
            <View style={styles.rowTwo}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <Text style={styles.label}>5. Wastage %</Text>
                <TextInput
                  style={styles.input}
                  placeholder="%"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  value={form.wastagePct}
                  onChangeText={(wastagePct) => setForm({ ...form, wastagePct })}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={styles.label}>Wastage (g)</Text>
                  {form.isManualWastage && <Text style={styles.overrideTag}>✏ Manual</Text>}
                </View>
                <TextInput
                  style={[styles.input, form.isManualWastage && styles.overrideInput]}
                  keyboardType="numeric"
                  value={String(calculated.wastageGrams)}
                  onChangeText={(wastageGrams) => setForm({ ...form, wastageGrams, isManualWastage: true })}
                />
              </View>
            </View>

            {/* Making Charges & Tax */}
            <View style={styles.rowTwo}>
              <View style={{ flex: 1, marginRight: 6 }}>
                <View style={{ flexDirection: 'row', justify: 'space-between' }}>
                  <Text style={styles.label}>6. Making (₹/g)</Text>
                  {form.isManualMaking && <Text style={styles.overrideTag}>✏ Manual</Text>}
                </View>
                <TextInput
                  style={[styles.input, form.isManualMaking && styles.overrideInput]}
                  keyboardType="numeric"
                  value={form.makingRate}
                  onChangeText={(makingRate) => setForm({ ...form, makingRate })}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={styles.label}>7. Tax (%)</Text>
                  {form.isManualTax && <Text style={styles.overrideTag}>✏ Manual</Text>}
                </View>
                <TextInput
                  style={[styles.input, form.isManualTax && styles.overrideInput]}
                  keyboardType="numeric"
                  value={form.taxPct}
                  onChangeText={(taxPct) => setForm({ ...form, taxPct })}
                />
              </View>
            </View>

            {/* Item Final Total */}
            <View style={styles.modalTotalCard}>
              <View style={{ flexDirection: 'row', justify: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: '#d97706', fontWeight: 'bold', fontSize: 12 }}>8. Final Item Total Amount</Text>
                {form.isManualTotal && <Text style={styles.overrideTagDark}>✏ Manual</Text>}
              </View>

              <TextInput
                style={styles.modalTotalInput}
                keyboardType="numeric"
                value={String(calculated.itemTotal)}
                onChangeText={(val) => setForm({ ...form, itemTotal: val, isManualTotal: true })}
              />
            </View>

            <TouchableOpacity style={styles.submitBtn} onPress={handleSave}>
              <Text style={styles.submitBtnText}>Add Item to Invoice</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// --- PRINT RECEIPT MODAL COMPONENT ---
function PrintReceiptModal({ invoice, onClose }) {
  const handleShare = async () => {
    try {
      await Share.share({
        message: `SUMANGALI JEWELLERS RECEIPT\nInvoice: ${invoice.invoiceNo}\nCustomer: ${invoice.customer?.name}\nPayable Amount: ₹${invoice.finalPayableAmount?.toLocaleString('en-IN')}\nThank you!`
      });
    } catch (e) {}
  };

  return (
    <Modal visible animationType="fade" transparent>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalCard, { padding: 20 }]}>
          <Text style={styles.receiptHeaderTitle}>SUMANGALI JEWELLERS</Text>
          <Text style={styles.receiptSubtitle}>Tax Invoice / Receipt #{invoice.invoiceNo}</Text>

          <View style={styles.receiptDivider} />

          <Text style={styles.receiptText}>Date: {invoice.date} {invoice.time}</Text>
          <Text style={styles.receiptText}>Customer: {invoice.customer?.name} ({invoice.customer?.phone})</Text>

          <View style={styles.receiptDivider} />

          {invoice.items?.map((item, idx) => (
            <View key={idx} style={{ marginVertical: 4 }}>
              <Text style={styles.receiptItemTitle}>{idx + 1}. {item.articleName} ({item.metalType})</Text>
              <Text style={styles.receiptItemMeta}>Weight: {item.weight}g | Total: ₹{item.itemTotal?.toLocaleString('en-IN')}</Text>
            </View>
          ))}

          {invoice.oldJewelleryDeduction > 0 && (
            <Text style={styles.receiptDeduction}>Old Jewellery Deduction: - ₹{invoice.oldJewelleryDeduction?.toLocaleString('en-IN')}</Text>
          )}

          <View style={styles.receiptDivider} />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: 8 }}>
            <Text style={{ fontWeight: 'bold', fontSize: 16 }}>GRAND TOTAL:</Text>
            <Text style={{ fontWeight: 'bold', fontSize: 18, color: '#b45309' }}>₹{invoice.finalPayableAmount?.toLocaleString('en-IN')}</Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <TouchableOpacity style={[styles.submitBtn, { flex: 1, backgroundColor: '#059669' }]} onPress={handleShare}>
              <Text style={styles.submitBtnText}>WhatsApp</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.submitBtn, { flex: 1 }]} onPress={onClose}>
              <Text style={styles.submitBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// --- SHOWROOM ROYAL PALETTE STYLES ---
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0a0f1d' },
  header: { backgroundColor: '#0a0f1d', padding: 14, borderBottomWidth: 1, borderBottomColor: '#1e293b' },
  headerTop: { flexDirection: 'row', justify: 'space-between', alignItems: 'center' },
  brandContainer: { flexDirection: 'row', alignItems: 'center' },
  brandIcon: { width: 36, height: 36, backgroundColor: '#b45309', borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  brandIconText: { color: '#ffffff', fontWeight: '900', fontSize: 18 },
  brandTitle: { color: '#f59e0b', fontWeight: '900', fontSize: 15, tracking: 0.5 },
  brandTagline: { color: '#94a3b8', fontSize: 11 },
  resetButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  resetText: { color: '#d97706', fontWeight: 'bold', fontSize: 11, marginLeft: 4 },
  body: { flex: 1, backgroundColor: '#f8fafc', padding: 12 },
  card: { backgroundColor: '#ffffff', borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  cardHeaderRowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  cardTitle: { fontWeight: 'bold', fontSize: 14, color: '#0f172a', marginLeft: 6 },
  inputGroup: { marginBottom: 10 },
  label: { fontSize: 11, fontWeight: '700', color: '#475569', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, padding: 10, fontSize: 13, backgroundColor: '#ffffff', color: '#0f172a', fontWeight: '600' },
  rowTwo: { flexDirection: 'row', marginBottom: 10 },
  addItemBtn: { backgroundColor: '#f59e0b', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, flexDirection: 'row', alignItems: 'center' },
  addItemBtnText: { color: '#0f172a', fontWeight: 'bold', fontSize: 12, marginLeft: 4 },
  emptyBox: { padding: 20, alignItems: 'center', borderStyle: 'dashed', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10 },
  emptyText: { color: '#94a3b8', fontSize: 12, fontWeight: 'bold', marginBottom: 8 },
  emptyAddBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fef3c7', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  emptyAddBtnText: { color: '#b45309', fontWeight: 'bold', fontSize: 12, marginLeft: 4 },
  itemCard: { backgroundColor: '#f8fafc', borderRadius: 10, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  itemCardHeader: { flexDirection: 'row', justify: 'space-between' },
  itemTitle: { fontWeight: 'bold', fontSize: 13, color: '#0f172a' },
  metalBadge: { backgroundColor: '#fef3c7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  metalBadgeText: { color: '#b45309', fontWeight: 'bold', fontSize: 10 },
  silverBadge: { backgroundColor: '#e2e8f0' },
  silverBadgeText: { color: '#475569' },
  itemMeta: { fontSize: 11, color: '#64748b', marginTop: 2 },
  iconBtn: { padding: 6, backgroundColor: '#ffffff', borderRadius: 6, borderWidth: 1, borderColor: '#cbd5e1' },
  deleteBtn: { backgroundColor: '#ffe4e6', borderColor: '#fecdd3' },
  itemPriceRow: { flexDirection: 'row', justify: 'space-between', marginTop: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  priceLabel: { fontSize: 11, color: '#64748b', fontWeight: '600' },
  priceValue: { fontSize: 13, fontWeight: '900', color: '#b45309' },
  toggleBtn: { backgroundColor: '#f1f5f9', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  toggleBtnActive: { backgroundColor: '#fef3c7' },
  toggleBtnText: { color: '#64748b', fontWeight: 'bold', fontSize: 11 },
  toggleBtnTextActive: { color: '#b45309' },
  tradeInForm: { marginTop: 4, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  metalToggleRow: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 8, padding: 2 },
  metalOption: { flex: 1, paddingVertical: 6, alignItems: 'center', borderRadius: 6 },
  metalOptionActive: { backgroundColor: '#0f172a' },
  metalOptionText: { color: '#64748b', fontWeight: 'bold', fontSize: 12 },
  metalOptionTextActive: { color: '#f59e0b' },
  tradeInResultCard: { backgroundColor: '#fef3c7', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#fcd34d' },
  tradeInResultLabel: { fontSize: 11, fontWeight: 'bold', color: '#78350f' },
  tradeInResultInput: { fontSize: 18, fontWeight: '900', color: '#78350f', marginTop: 4 },
  darkCard: { backgroundColor: '#0a0f1d', borderRadius: 14, padding: 14, marginBottom: 12 },
  darkCardTitle: { color: '#f59e0b', fontWeight: 'bold', fontSize: 14, marginBottom: 8 },
  summaryRow: { flexDirection: 'row', justify: 'space-between', marginVertical: 4 },
  summaryLabel: { color: '#94a3b8', fontSize: 12 },
  summaryValue: { color: '#ffffff', fontWeight: 'bold', fontSize: 13 },
  summaryLabelGold: { color: '#f59e0b', fontSize: 12, fontWeight: 'bold' },
  summaryValueGold: { color: '#f59e0b', fontWeight: 'bold', fontSize: 13 },
  finalPayableRow: { flexDirection: 'row', justify: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#1e293b' },
  finalPayableLabel: { color: '#f59e0b', fontWeight: '900', fontSize: 12 },
  finalPayableSub: { color: '#94a3b8', fontSize: 10 },
  finalPayableInput: { color: '#f59e0b', fontWeight: '900', fontSize: 22, textAlign: 'right', minWidth: 120 },
  balanceDueBox: { backgroundColor: '#ffe4e6', padding: 10, borderRadius: 10, flexDirection: 'row', justify: 'space-between', marginVertical: 6 },
  balanceDueLabel: { color: '#be123c', fontWeight: 'bold', fontSize: 12 },
  balanceDueValue: { color: '#be123c', fontWeight: '900', fontSize: 14 },
  submitBtn: { backgroundColor: '#f59e0b', padding: 14, borderRadius: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  submitBtnText: { color: '#0f172a', fontWeight: '900', fontSize: 14, marginRight: 6 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(10, 15, 29, 0.8)', justifyContent: 'center', padding: 16 },
  modalCard: { backgroundColor: '#ffffff', borderRadius: 16, overflow: 'hidden', maxHeight: '90%' },
  modalHeader: { backgroundColor: '#0a0f1d', padding: 14, flexDirection: 'row', justify: 'space-between', alignItems: 'center' },
  modalHeaderTitle: { color: '#f59e0b', fontWeight: 'bold', fontSize: 14 },
  closeBtn: { padding: 4, backgroundColor: '#1e293b', borderRadius: 6 },
  overrideTag: { color: '#b45309', fontSize: 10, fontWeight: 'bold' },
  overrideTagDark: { color: '#f59e0b', fontSize: 10, fontWeight: 'bold' },
  overrideInput: { borderColor: '#f59e0b', backgroundColor: '#fffbeb' },
  modalTotalCard: { backgroundColor: '#0a0f1d', padding: 12, borderRadius: 10, marginVertical: 10 },
  modalTotalInput: { color: '#ffffff', fontSize: 22, fontWeight: '900', textAlign: 'center', marginTop: 4 },
  receiptHeaderTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a', textAlign: 'center' },
  receiptSubtitle: { fontSize: 11, color: '#64748b', textAlign: 'center' },
  receiptDivider: { height: 1, backgroundColor: '#cbd5e1', marginVertical: 10 },
  receiptText: { fontSize: 12, color: '#334155', marginVertical: 2 },
  receiptItemTitle: { fontSize: 12, fontWeight: 'bold', color: '#0f172a' },
  receiptItemMeta: { fontSize: 11, color: '#64748b' },
  receiptDeduction: { fontSize: 12, fontWeight: 'bold', color: '#b45309', marginVertical: 4 }
});
