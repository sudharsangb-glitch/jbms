import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  loadRates, saveRates,
  loadCategories, saveCategories,
  loadBills, saveBills,
  loadPurchases, savePurchases,
  loadOpeningStock, saveOpeningStock,
  loadActiveInvoice, saveActiveInvoice, clearActiveInvoice,
  loadNumberingSettings, saveNumberingSettings,
  loadCustomers, saveCustomers, upsertCustomerRecord,
  loadSuppliers, saveSuppliers, upsertSupplierRecord
} from '../utils/db';
import { evaluateItemState, calculateInvoiceTotals, getMetalGstRate } from '../utils/jewelleryMath';
import { formatDocNumber, resolveNextUniqueDocNumber } from '../utils/numberingUtils';

const AppContext = createContext();

const createEmptyInvoice = (docType = 'invoice', numberingSettings = null) => {
  const currentDocType = docType || 'invoice';
  const settings = numberingSettings || loadNumberingSettings();
  const existingBills = loadBills();
  const resolved = resolveNextUniqueDocNumber(currentDocType, settings, existingBills, new Date());

  return {
    id: '',
    docType: currentDocType, // 'invoice' or 'estimate'
    docTitle: currentDocType === 'estimate' 
      ? (settings.printFormat?.estimateTitle || 'ESTIMATE / QUOTATION')
      : (settings.printFormat?.invoiceTitle || 'TAX INVOICE'),
    invoiceNo: resolved.invoiceNo,
    sequenceNo: resolved.sequenceNo,
    date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    customer: {
      phone: '',
      name: '',
      pan: '',
      address: '',
      gstin: ''
    },
    items: [],
    oldGold: {
      items: [],
      exchangeValue: 0
    },
    invoiceOverrides: {
      applyGst: true,
      isManualTaxable: false,
      taxableAmount: 0,
      isManualGst: false,
      cgst: 0,
      sgst: 0,
      isManualGrandTotal: false,
      grandTotal: 0
    },
    payments: {
      cash: '',
      upi: '',
      card: '',
      credit: ''
    },
    status: 'PAID'
  };
};

export const AppProvider = ({ children }) => {
  // ── Boot from localStorage ────────────────────────────────────────────────
  const [rates, setRates] = useState(() => loadRates() || {});
  const [categories, setCategories] = useState(() => loadCategories() || []);
  const [numberingSettings, setNumberingSettings] = useState(() => loadNumberingSettings() || {});
  const [customers, setCustomers] = useState(() => loadCustomers() || []);
  const [suppliers, setSuppliers] = useState(() => loadSuppliers() || []);
  const [bills, setBills] = useState(() => loadBills() || []);
  const [purchases, setPurchases] = useState(() => loadPurchases() || []);
  const [openingStock, setOpeningStock] = useState(() => loadOpeningStock() || []);
  const [activeTab, setActiveTabRaw] = useState('dashboard');
  const [activeInvoice, setActiveInvoice] = useState(() => {
    try {
      const saved = loadActiveInvoice();
      if (saved && typeof saved === 'object' && Array.isArray(saved.items)) {
        return saved;
      }
    } catch (e) {
      console.error('Error loading active invoice from storage:', e);
    }
    return createEmptyInvoice('invoice', loadNumberingSettings());
  });
  const [printedInvoice, setPrintedInvoice] = useState(null);

  // ── Persist to localStorage on every change ───────────────────────────────
  useEffect(() => { saveRates(rates); }, [rates]);
  useEffect(() => { saveCategories(categories); }, [categories]);
  useEffect(() => { saveNumberingSettings(numberingSettings); }, [numberingSettings]);
  useEffect(() => { saveCustomers(customers); }, [customers]);
  useEffect(() => { saveSuppliers(suppliers); }, [suppliers]);
  useEffect(() => { saveBills(bills); }, [bills]);
  useEffect(() => { savePurchases(purchases); }, [purchases]);
  useEffect(() => { saveOpeningStock(openingStock); }, [openingStock]);
  useEffect(() => {
    if (activeInvoice) {
      saveActiveInvoice(activeInvoice);
    }
  }, [activeInvoice]);

  // ── Customers Directory ───────────────────────────────────────────────────
  const addOrUpdateCustomer = (custData) => {
    const updatedList = upsertCustomerRecord(custData);
    setCustomers([...updatedList]);
  };

  const deleteCustomer = (idToDelete) => {
    const filtered = customers.filter((c) => c.id !== idToDelete);
    setCustomers(filtered);
    saveCustomers(filtered);
  };

  // ── Suppliers / Vendors Directory ─────────────────────────────────────────
  const addOrUpdateSupplier = (suppData, total = 0) => {
    const updatedList = upsertSupplierRecord(suppData, total);
    setSuppliers([...updatedList]);
  };

  const deleteSupplier = (idToDelete) => {
    const filtered = suppliers.filter((s) => s.id !== idToDelete);
    setSuppliers(filtered);
    saveSuppliers(filtered);
  };

  // ── Categories Management ─────────────────────────────────────────────────
  const updateCategories = (newCategories) => {
    setCategories(newCategories);
  };

  const addCategory = (newCat) => {
    setCategories((prev) => [...prev, newCat]);
  };

  const deleteCategory = (codeToDelete) => {
    setCategories((prev) => prev.filter((c) => c.code !== codeToDelete));
  };

  // ── Purchases ─────────────────────────────────────────────────────────────
  const addPurchase = (newPurchase) => {
    setPurchases((prev) => {
      const existingIdx = prev.findIndex(
        (p) => (newPurchase.id && p.id === newPurchase.id) || (newPurchase.invoiceNo && p.invoiceNo === newPurchase.invoiceNo)
      );
      let updated;
      if (existingIdx !== -1) {
        updated = [...prev];
        updated[existingIdx] = { ...prev[existingIdx], ...newPurchase };
      } else {
        updated = [newPurchase, ...prev];
      }
      return updated;
    });

    if (newPurchase?.supplier) {
      const updatedSuppliers = upsertSupplierRecord({
        name: newPurchase.supplier,
        phone: newPurchase.supplierPhone || newPurchase.phone || '',
        area: newPurchase.supplierArea || newPurchase.area || '',
        city: newPurchase.supplierCity || newPurchase.city || '',
        gstin: newPurchase.gstin || ''
      }, newPurchase.totalAmount || 0);
      setSuppliers([...updatedSuppliers]);
    }
  };

  const deletePurchase = (idToDelete) => {
    setPurchases((prev) => prev.filter((p) => p.id !== idToDelete && p.invoiceNo !== idToDelete));
  };

  // ── Opening Stock ─────────────────────────────────────────────────────────
  const addOpeningStockItem = (newItem) => {
    setOpeningStock((prev) => {
      const idx = prev.findIndex((s) => (newItem.id && s.id === newItem.id) || (newItem.code && s.code === newItem.code));
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], ...newItem };
        return copy;
      }
      return [newItem, ...prev];
    });
  };

  const deleteOpeningStockItem = (idOrCode) => {
    setOpeningStock((prev) => prev.filter((s) => s.id !== idOrCode && s.code !== idOrCode));
  };

  const deleteMultipleOpeningStockItems = (idsOrCodes = []) => {
    const removeSet = new Set(idsOrCodes);
    setOpeningStock((prev) => prev.filter((s) => !removeSet.has(s.id) && !removeSet.has(s.code)));
  };

  const clearAllOpeningStock = () => {
    setOpeningStock([]);
  };

  const bulkAddOpeningStock = (newItems) => {
    if (!Array.isArray(newItems) || newItems.length === 0) return;
    setOpeningStock((prev) => [...newItems, ...prev]);
  };

  // ── Rates ─────────────────────────────────────────────────────────────────
  const updateRates = (newRates) => {
    const updated = {
      ...newRates,
      lastUpdated: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    setRates(updated);
    // saveRates called via useEffect above
  };

  // ── Auto Numbering & Doc Type Management ──────────────────────────────────
  const updateNumberingSettings = (newSettings) => {
    setNumberingSettings(newSettings);
  };

  const resetInvoice = (docType = null) => {
    clearActiveInvoice();
    const targetDocType = docType || activeInvoice?.docType || 'invoice';
    const freshInvoice = createEmptyInvoice(targetDocType, numberingSettings);
    setActiveInvoice(freshInvoice);
    saveActiveInvoice(freshInvoice);
  };

  const setActiveTab = (tabId) => {
    setPrintedInvoice(null);
    if (tabId === 'new_invoice') {
      // Only reset if the current invoice is truly blank (no items, no customer)
      // to avoid wiping a half-filled invoice when the user just navigates back
      const hasData = (activeInvoice?.items?.length > 0) || 
                      activeInvoice?.customer?.name?.trim() ||
                      activeInvoice?.customer?.phone?.trim();
      if (!hasData) {
        resetInvoice('invoice');
      }
    }
    setActiveTabRaw(tabId);
  };

  const switchInvoiceDocType = (newDocType) => {
    const formattedNo = formatDocNumber(newDocType, numberingSettings);
    const title = newDocType === 'estimate'
      ? (numberingSettings.printFormat?.estimateTitle || 'ESTIMATE / QUOTATION')
      : (numberingSettings.printFormat?.invoiceTitle || 'TAX INVOICE');

    setActiveInvoice((prev) => ({
      ...prev,
      docType: newDocType,
      docTitle: title,
      invoiceNo: formattedNo,
      sequenceNo: numberingSettings[newDocType]?.nextNumber || 1001
    }));
  };

  const refreshInvoiceNumber = () => {
    const docType = activeInvoice.docType || 'invoice';
    const formattedNo = formatDocNumber(docType, numberingSettings);
    setActiveInvoice((prev) => ({
      ...prev,
      invoiceNo: formattedNo,
      sequenceNo: numberingSettings[docType]?.nextNumber || 1001
    }));
  };

  const updateInvoiceNumber = (customNumber) => {
    setActiveInvoice((prev) => ({
      ...prev,
      invoiceNo: customNumber
    }));
  };

  const updateInvoiceDate = (customDate) => {
    setActiveInvoice((prev) => ({
      ...prev,
      date: customDate
    }));
  };

  // ── Customer ──────────────────────────────────────────────────────────────
  const updateInvoiceCustomer = (fields) => {
    setActiveInvoice((prev) => ({
      ...prev,
      customer: { ...prev.customer, ...fields }
    }));
  };

  // ── Items ─────────────────────────────────────────────────────────────────
  const addItemToInvoice = (rawItem) => {
    const isInvoiceGstEnabled = activeInvoice?.invoiceOverrides?.applyGst !== false;
    const applyGst = rawItem.applyGst !== undefined ? rawItem.applyGst : isInvoiceGstEnabled;
    const metalGstRate = getMetalGstRate(rawItem.metal || rawItem.metalType, rates);
    const itemWithGstSetting = {
      ...rawItem,
      applyGst,
      gstRate: applyGst ? (rawItem.gstRate || metalGstRate) : 0
    };
    const evaluated = evaluateItemState(itemWithGstSetting, rates);
    setActiveInvoice((prev) => ({
      ...prev,
      items: [...prev.items, evaluated]
    }));
  };

  const updateItemInInvoice = (index, rawItem) => {
    const evaluated = evaluateItemState(rawItem, rates);
    setActiveInvoice((prev) => {
      const newItems = [...prev.items];
      newItems[index] = evaluated;
      return { ...prev, items: newItems };
    });
  };

  const removeItemFromInvoice = (index) => {
    setActiveInvoice((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  // ── Old Gold ──────────────────────────────────────────────────────────────
  const updateOldGold = (oldGoldData) => {
    setActiveInvoice((prev) => {
      if (Array.isArray(oldGoldData?.items)) {
        const total = oldGoldData.items.reduce((sum, item) => sum + (Number(item.itemTotal) || 0), 0);
        return {
          ...prev,
          oldGold: { ...prev.oldGold, ...oldGoldData, items: oldGoldData.items, exchangeValue: total }
        };
      }
      return { ...prev, oldGold: { ...prev.oldGold, ...oldGoldData } };
    });
  };

  const loadInvoiceForEditing = (savedBill) => {
    if (!savedBill) return;
    setPrintedInvoice(null);
    const ratesList = loadRates();
    const evaluatedItems = (savedBill.items || []).map((item) => evaluateItemState(item, ratesList));
    const invoiceToLoad = {
      ...savedBill,
      items: evaluatedItems,
      isEditingExisting: true
    };
    setActiveInvoice(invoiceToLoad);
    saveActiveInvoice(invoiceToLoad);
    setActiveTabRaw('new_invoice');
  };

  // ── Overrides ─────────────────────────────────────────────────────────────
  const updateInvoiceOverrides = (overrideFields) => {
    setActiveInvoice((prev) => {
      let updatedItems = prev.items || [];
      if (overrideFields.applyGst !== undefined) {
        const isGstEnabled = overrideFields.applyGst;
        updatedItems = updatedItems.map((item) => {
          const itemGstRate = isGstEnabled ? getMetalGstRate(item.metal || item.metalType, rates) : 0;
          const itemToEval = {
            ...item,
            applyGst: isGstEnabled,
            gstRate: isGstEnabled ? (item.gstRate || itemGstRate) : 0
          };
          return evaluateItemState(itemToEval, rates);
        });
      }
      return {
        ...prev,
        items: updatedItems,
        invoiceOverrides: { ...prev.invoiceOverrides, ...overrideFields }
      };
    });
  };

  // ── Payments ──────────────────────────────────────────────────────────────
  const updatePayments = (paymentFields) => {
    setActiveInvoice((prev) => ({
      ...prev,
      payments: { ...prev.payments, ...paymentFields }
    }));
  };

  // ── Save Invoice to Daybook ───────────────────────────────────────────────
  const saveInvoice = (paymentData, targetDocType = null, shouldPrint = true) => {
    // Reload live bills & numbering settings from storage to capture latest multi-device state
    const latestBills = loadBills();
    const latestSettings = loadNumberingSettings();
    const docTypeToUse = targetDocType || activeInvoice.docType || 'invoice';

    // BUG FIX: Respect the user's GST toggle (invoiceOverrides.applyGst)
    // Previously this was hardcoded to `docTypeToUse === 'invoice'` which silently
    // forced GST ON for all invoices ignoring the checkbox state.
    const isGstEnabled = activeInvoice.invoiceOverrides?.applyGst !== false;

    const isEditingExisting = Boolean(activeInvoice.isEditingExisting);

    let finalInvoiceNo = activeInvoice.invoiceNo;
    let finalSequenceNo = activeInvoice.sequenceNo;

    // BUG FIX: Declare uniqueDoc OUTSIDE the inner if-block so it is accessible
    // in the autoIncrement block below. Previously uniqueDoc was scoped inside
    // the if-block and caused a ReferenceError when editing existing documents,
    // which corrupted state and caused duplicate entries.
    let uniqueDoc = null;

    if (!isEditingExisting || !finalInvoiceNo) {
      uniqueDoc = resolveNextUniqueDocNumber(
        docTypeToUse,
        latestSettings,
        latestBills,
        new Date()
      );
      finalInvoiceNo = uniqueDoc.invoiceNo;
      finalSequenceNo = uniqueDoc.sequenceNo;
    }

    // Evaluate items with GST setting corresponding to the user's toggle choice
    const ratesList = loadRates();
    const updatedItems = (activeInvoice.items || []).map((item) => {
      const itemGstRate = isGstEnabled ? getMetalGstRate(item.metal || item.metalType, ratesList) : 0;
      return evaluateItemState({ ...item, applyGst: isGstEnabled, gstRate: isGstEnabled ? itemGstRate : 0 }, ratesList);
    });

    const invoiceOverridesToUse = {
      ...activeInvoice.invoiceOverrides,
      applyGst: isGstEnabled
    };

    const computedTotals = calculateInvoiceTotals(
      updatedItems,
      activeInvoice.oldGold,
      invoiceOverridesToUse
    );

    const cash = Number(paymentData.cash) || 0;
    const upi = Number(paymentData.upi) || 0;
    const card = Number(paymentData.card) || 0;
    const exchange = Number(activeInvoice.oldGold?.exchangeValue) || 0;
    const totalPaid = cash + upi + card;
    const grandTotal = computedTotals.grandTotal;
    const credit = Math.max(0, grandTotal - totalPaid);

    const completedBill = {
      ...activeInvoice,
      id: finalInvoiceNo,
      invoiceNo: finalInvoiceNo,
      sequenceNo: finalSequenceNo,
      docType: docTypeToUse,
      docTitle: docTypeToUse === 'estimate'
        ? (latestSettings.printFormat?.estimateTitle || 'ESTIMATE / QUOTATION')
        : (latestSettings.printFormat?.invoiceTitle || 'TAX INVOICE'),
      date: activeInvoice.date || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: activeInvoice.time || new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      items: updatedItems,
      invoiceOverrides: invoiceOverridesToUse,
      totals: computedTotals,
      payments: { cash, upi, card, exchange, credit },
      status: credit === 0 ? 'PAID' : (totalPaid > 0 ? 'PARTIAL' : 'CREDIT')
    };

    // Auto-save customer record in separate customer directory
    if (activeInvoice.customer?.name || activeInvoice.customer?.phone) {
      const updatedCustomers = upsertCustomerRecord(activeInvoice.customer, grandTotal);
      setCustomers([...updatedCustomers]);
    }

    // BUG FIX: Strengthened deduplication — check by id, invoiceNo, AND sequenceNo
    // to prevent duplicate entries when id/invoiceNo mismatch occurs on older records
    const sanitizedLatest = latestBills.filter(
      (b) =>
        b.id !== finalInvoiceNo &&
        b.invoiceNo !== finalInvoiceNo &&
        !(b.sequenceNo && b.sequenceNo === finalSequenceNo && (b.docType || 'invoice') === docTypeToUse)
    );

    const updatedBills = [completedBill, ...sanitizedLatest];
    setBills(updatedBills);
    saveBills(updatedBills);

    if (shouldPrint !== false) {
      setPrintedInvoice(completedBill);
    }

    // Auto-increment document sequence if enabled
    // BUG FIX: Use uniqueDoc?.sequenceNo safely (null-safe) since uniqueDoc may be
    // null when editing an existing document (no new sequence was generated)
    if (latestSettings[docTypeToUse]?.autoIncrement !== false && uniqueDoc) {
      const updatedSettings = {
        ...latestSettings,
        [docTypeToUse]: {
          ...latestSettings[docTypeToUse],
          nextNumber: uniqueDoc.sequenceNo + 1
        }
      };
      setNumberingSettings(updatedSettings);
      // Reset active billing screen with fresh next document number
      clearActiveInvoice();
      setActiveInvoice(createEmptyInvoice(docTypeToUse, updatedSettings));
    } else {
      resetInvoice(docTypeToUse);
    }
  };

  return (
    <AppContext.Provider
      value={{
        rates,
        updateRates,
        categories,
        updateCategories,
        addCategory,
        deleteCategory,
        numberingSettings,
        updateNumberingSettings,
        switchInvoiceDocType,
        refreshInvoiceNumber,
        updateInvoiceNumber,
        updateInvoiceDate,
        customers,
        addOrUpdateCustomer,
        deleteCustomer,
        suppliers,
        addOrUpdateSupplier,
        deleteSupplier,
        bills,
        purchases,
        addPurchase,
        deletePurchase,
        openingStock,
        addOpeningStockItem,
        deleteOpeningStockItem,
        deleteMultipleOpeningStockItems,
        clearAllOpeningStock,
        bulkAddOpeningStock,
        setOpeningStock,
        activeTab,
        setActiveTab,
        activeInvoice,
        resetInvoice,
        loadInvoiceForEditing,
        updateInvoiceCustomer,
        addItemToInvoice,
        updateItemInInvoice,
        removeItemFromInvoice,
        updateOldGold,
        updateInvoiceOverrides,
        updatePayments,
        saveInvoice,
        printedInvoice,
        setPrintedInvoice
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);

