import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_RATES, INITIAL_BILLS, QUICK_CUSTOMERS } from '../utils/mockData';
import { evaluateItemState, calculateInvoiceTotals, calculateOldGoldExchange } from '../utils/jewelleryMath';

const AppContext = createContext();

const createEmptyInvoice = (rates) => ({
  id: '',
  invoiceNo: `SJ-2026-${Math.floor(1000 + Math.random() * 9000)}`,
  date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
  time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  customer: {
    phone: '',
    name: '',
    address: '',
    gstin: ''
  },
  items: [],
  oldGold: {
    items: [],
    exchangeValue: 0
  },
  invoiceOverrides: {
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
});

export const AppProvider = ({ children }) => {
  const [rates, setRates] = useState(INITIAL_RATES);
  const [bills, setBills] = useState(INITIAL_BILLS);
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'new_invoice' | 'daybook' | 'rates'
  const [activeInvoice, setActiveInvoice] = useState(() => createEmptyInvoice(INITIAL_RATES));
  const [printedInvoice, setPrintedInvoice] = useState(null); // Receipt preview modal target

  // Update rates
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
  };

  // Reset active invoice draft
  const resetInvoice = () => {
    setActiveInvoice(createEmptyInvoice(rates));
  };

  // Update customer fields in active invoice
  const updateInvoiceCustomer = (fields) => {
    setActiveInvoice((prev) => {
      // If phone matched a quick customer, auto populate
      let matched = null;
      if (fields.phone && fields.phone.length === 10) {
        matched = QUICK_CUSTOMERS.find((c) => c.phone === fields.phone);
      }
      return {
        ...prev,
        customer: {
          ...prev.customer,
          ...fields,
          ...(matched ? { name: matched.name, address: matched.address, gstin: matched.gstin || '' } : {})
        }
      };
    });
  };

  // Add Item to Invoice
  const addItemToInvoice = (rawItem) => {
    const evaluated = evaluateItemState(rawItem);
    setActiveInvoice((prev) => ({
      ...prev,
      items: [...prev.items, evaluated]
    }));
  };

  // Update Item in Invoice
  const updateItemInInvoice = (index, rawItem) => {
    const evaluated = evaluateItemState(rawItem);
    setActiveInvoice((prev) => {
      const newItems = [...prev.items];
      newItems[index] = evaluated;
      return {
        ...prev,
        items: newItems
      };
    });
  };

  // Remove Item from Invoice
  const removeItemFromInvoice = (index) => {
    setActiveInvoice((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  // Update Old Gold Exchange state (multi-item list & total value)
  const updateOldGold = (oldGoldData) => {
    setActiveInvoice((prev) => {
      if (Array.isArray(oldGoldData?.items)) {
        const total = oldGoldData.items.reduce((sum, item) => sum + (Number(item.itemTotal) || 0), 0);
        return {
          ...prev,
          oldGold: {
            ...prev.oldGold,
            ...oldGoldData,
            items: oldGoldData.items,
            exchangeValue: total
          }
        };
      }
      const merged = { ...prev.oldGold, ...oldGoldData };
      return {
        ...prev,
        oldGold: merged
      };
    });
  };

  // Update Invoice Overrides (Taxable Amount, GST, Grand Total)
  const updateInvoiceOverrides = (overrideFields) => {
    setActiveInvoice((prev) => ({
      ...prev,
      invoiceOverrides: {
        ...prev.invoiceOverrides,
        ...overrideFields
      }
    }));
  };

  // Update Payments
  const updatePayments = (paymentFields) => {
    setActiveInvoice((prev) => ({
      ...prev,
      payments: {
        ...prev.payments,
        ...paymentFields
      }
    }));
  };

  // Save Completed Invoice to Daybook
  const saveInvoice = (paymentData) => {
    const computedTotals = calculateInvoiceTotals(
      activeInvoice.items,
      activeInvoice.oldGold,
      activeInvoice.invoiceOverrides
    );

    const cash = Number(paymentData.cash) || 0;
    const upi = Number(paymentData.upi) || 0;
    const card = Number(paymentData.card) || 0;
    const exchange = Number(activeInvoice.oldGold?.exchangeValue) || 0;
    const totalPaid = cash + upi + card + exchange;
    const grandTotal = computedTotals.grandTotal;
    const credit = Math.max(0, grandTotal - totalPaid);

    const completedBill = {
      ...activeInvoice,
      id: activeInvoice.invoiceNo,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      totals: computedTotals,
      payments: {
        cash,
        upi,
        card,
        exchange,
        credit
      },
      status: credit === 0 ? 'PAID' : (totalPaid > 0 ? 'PARTIAL' : 'CREDIT')
    };

    setBills((prev) => [completedBill, ...prev]);
    setPrintedInvoice(completedBill); // open thermal receipt view
    resetInvoice();
  };

  return (
    <AppContext.Provider
      value={{
        rates,
        updateRates,
        bills,
        activeTab,
        setActiveTab,
        activeInvoice,
        resetInvoice,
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
