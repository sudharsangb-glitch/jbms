/**
 * Sumangali Jewellers — Local Database (localStorage)
 * All app data is persisted in the browser's localStorage under namespaced keys.
 *
 * DB_VERSION: bump this number whenever the data schema changes or old mock
 * data needs to be wiped. On boot, if the stored version doesn't match,
 * ALL localStorage data is cleared and the app starts fresh.
 */

const DB_VERSION = 102; // Bumped to 102: removed mock supplier seed data, fixed rate coercions
const VERSION_KEY = 'sj_db_version';

const KEYS = {
  RATES: 'sj_rates',
  BILLS: 'sj_bills',
  PURCHASES: 'sj_purchases',
  OPENING_STOCK: 'sj_opening_stock',
  ACTIVE_INVOICE: 'sj_active_invoice',
  CATEGORIES: 'sj_categories',
  NUMBERING_SETTINGS: 'sj_numbering_settings',
  CUSTOMERS: 'sj_customers',
  SUPPLIERS: 'sj_suppliers',
};

// ── Migration: force clear all stale localStorage on version bump ─────────────

function runMigration() {
  try {
    const storedVersion = Number(localStorage.getItem(VERSION_KEY) || 0);
    if (storedVersion < DB_VERSION) {
      localStorage.clear();
      localStorage.setItem(VERSION_KEY, String(DB_VERSION));
      console.info(`[DB] Hard Wiped LocalStorage (Migrated to v${DB_VERSION}). All old data removed.`);
    }
  } catch (e) {
    console.error('[DB] Migration error:', e);
  }
}

// Run migration immediately on module load
runMigration();

// ── Generic helpers ──────────────────────────────────────────────────────────

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`[DB] Failed to save "${key}":`, e);
  }
}

// ── Rates ────────────────────────────────────────────────────────────────────

export const DEFAULT_RATES = {
  gold24k: 7450,
  gold22k: 6830,
  gold18k: 5588,
  gold14k: 4346,
  silver999: 92,
  silver925: 85,
  platinumPt950: 3800,
  makingType: 'per_gram',
  makingRatePerGram: 450,
  makingPct: 8,
  wastageType: 'percentage',
  wastagePct: 5,
  wastageGrams: 80,
  gstPct: 3.0,
  goldGstPct: 3.0,
  silverGstPct: 3.0,
  lastUpdated: null,
};

export function loadRates() {
  const loaded = load(KEYS.RATES, DEFAULT_RATES);
  if (!loaded) return DEFAULT_RATES;
  return {
    ...DEFAULT_RATES,
    ...loaded,
    gold24k: Number(loaded.gold24k) || DEFAULT_RATES.gold24k,
    gold22k: Number(loaded.gold22k) || DEFAULT_RATES.gold22k,
    gold18k: Number(loaded.gold18k) || DEFAULT_RATES.gold18k,
    gold14k: Number(loaded.gold14k) || DEFAULT_RATES.gold14k,
    silver999: Number(loaded.silver999) || DEFAULT_RATES.silver999,
    silver925: Number(loaded.silver925) || DEFAULT_RATES.silver925,
    // BUG FIX: platinumPt950 was missing from coercion — stored strings bypassed type safety
    platinumPt950: Number(loaded.platinumPt950) || DEFAULT_RATES.platinumPt950,
    makingRatePerGram: Number(loaded.makingRatePerGram) || DEFAULT_RATES.makingRatePerGram,
    makingPct: Number(loaded.makingPct) || DEFAULT_RATES.makingPct,
    wastagePct: Number(loaded.wastagePct) || DEFAULT_RATES.wastagePct,
    // BUG FIX: wastageGrams was missing from coercion — stored strings bypassed type safety
    wastageGrams: Number(loaded.wastageGrams) || DEFAULT_RATES.wastageGrams,
    gstPct: Number(loaded.gstPct) || DEFAULT_RATES.gstPct,
    goldGstPct: Number(loaded.goldGstPct) || DEFAULT_RATES.goldGstPct,
    silverGstPct: Number(loaded.silverGstPct) || DEFAULT_RATES.silverGstPct
  };
}

export function saveRates(rates) {
  save(KEYS.RATES, rates);
}

// ── Item Categories for Gold ──────────────────────────────────────────────────

export const DEFAULT_GOLD_CATEGORIES = [
  { code: 'G', name: 'Gold ornament', metal: 'Gold' },
  { code: 'BR', name: 'Bracelet', metal: 'Gold' },
  { code: 'TH', name: 'Thongal', metal: 'Gold' },
  { code: 'NL', name: 'Necklace', metal: 'Gold' },
  { code: 'RG', name: 'Ring', metal: 'Gold' },
  { code: 'CH', name: 'Chain', metal: 'Gold' },
  { code: 'BN', name: 'Bangle', metal: 'Gold' },
  { code: 'ER', name: 'Earring', metal: 'Gold' },
  { code: 'PN', name: 'Pendant', metal: 'Gold' },
  { code: 'TL', name: 'Thali', metal: 'Gold' }
];

export const DEFAULT_SILVER_CATEGORIES = [
  { code: 'S', name: 'Silver item', metal: 'Silver' },
  { code: 'SI', name: 'Silver item', metal: 'Silver' },
  { code: 'SO', name: 'Silver ornament', metal: 'Silver' }
];

export const DEFAULT_CATEGORIES = [
  ...DEFAULT_GOLD_CATEGORIES,
  ...DEFAULT_SILVER_CATEGORIES
];

export function loadCategories() {
  const loaded = load(KEYS.CATEGORIES, DEFAULT_CATEGORIES);
  if (!Array.isArray(loaded)) return DEFAULT_CATEGORIES;
  
  // Ensure S, SI and SO are present if missing from previously saved localStorage
  const hasS = loaded.some((c) => c.code === 'S');
  const hasSI = loaded.some((c) => c.code === 'SI');
  const hasSO = loaded.some((c) => c.code === 'SO');
  let result = [...loaded];
  if (!hasS) result.unshift({ code: 'S', name: 'Silver item', metal: 'Silver' });
  if (!hasSI) result.push({ code: 'SI', name: 'Silver item', metal: 'Silver' });
  if (!hasSO) result.push({ code: 'SO', name: 'Silver ornament', metal: 'Silver' });

  return result.map((c) => ({
    ...c,
    metal: c.metal || ((c.code === 'S' || c.code === 'SI' || c.code === 'SO') ? 'Silver' : 'Gold')
  }));
}

export function saveCategories(categories) {
  save(KEYS.CATEGORIES, categories);
}

// ── Bills (Daybook) ──────────────────────────────────────────────────────────

export function loadBills() {
  const raw = load(KEYS.BILLS, []);
  if (!Array.isArray(raw)) return [];
  // Deduplicate array by id / invoiceNo to sanitize storage
  const map = new Map();
  raw.forEach((item) => {
    if (!item) return;
    const key = item.id || item.invoiceNo;
    if (key && !map.has(key)) {
      map.set(key, item);
    }
  });
  return Array.from(map.values());
}

export function saveBills(bills) {
  save(KEYS.BILLS, bills);
}

// ── Purchases ────────────────────────────────────────────────────────────────

export function loadPurchases() {
  return load(KEYS.PURCHASES, []);
}

export function savePurchases(purchases) {
  save(KEYS.PURCHASES, purchases);
}

// ── Opening Stock ─────────────────────────────────────────────────────────────

export function loadOpeningStock() {
  return load(KEYS.OPENING_STOCK, []);
}

export function saveOpeningStock(stock) {
  save(KEYS.OPENING_STOCK, stock);
}

// ── Active Invoice Draft ─────────────────────────────────────────────────────

export function loadActiveInvoice() {
  return load(KEYS.ACTIVE_INVOICE, null);
}

export function saveActiveInvoice(invoice) {
  save(KEYS.ACTIVE_INVOICE, invoice);
}

export function clearActiveInvoice() {
  localStorage.removeItem(KEYS.ACTIVE_INVOICE);
}

// ── Auto Numbering & Print Format Settings ────────────────────────────────────

export const DEFAULT_NUMBERING_SETTINGS = {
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
    printFormatPattern: 'DEFAULT', // 'DEFAULT' or custom pattern like '{PREFIX}-{FY}/{SEQ}'
    showDocTypeInHeader: true,
  }
};

export function loadNumberingSettings() {
  const loaded = load(KEYS.NUMBERING_SETTINGS, DEFAULT_NUMBERING_SETTINGS);
  if (!loaded) return DEFAULT_NUMBERING_SETTINGS;
  return {
    invoice: {
      ...DEFAULT_NUMBERING_SETTINGS.invoice,
      ...(loaded.invoice || {})
    },
    estimate: {
      ...DEFAULT_NUMBERING_SETTINGS.estimate,
      ...(loaded.estimate || {})
    },
    stockItem: {
      ...DEFAULT_NUMBERING_SETTINGS.stockItem,
      ...(loaded.stockItem || {})
    },
    printFormat: {
      ...DEFAULT_NUMBERING_SETTINGS.printFormat,
      ...(loaded.printFormat || {})
    }
  };
}

export function saveNumberingSettings(settings) {
  save(KEYS.NUMBERING_SETTINGS, settings);
}

// ── Customer Database Directory ─────────────────────────────────────────────

export function loadCustomers() {
  return load(KEYS.CUSTOMERS, []);
}

export function saveCustomers(customers) {
  save(KEYS.CUSTOMERS, customers);
}

export function upsertCustomerRecord(customerData, billTotal = 0) {
  if (!customerData?.name && !customerData?.phone) return loadCustomers();

  const customers = loadCustomers();
  const phoneKey = customerData.phone?.trim();
  const nameKey = customerData.name?.trim();

  // Match existing customer by phone number or name
  const existingIdx = customers.findIndex((c) => 
    (phoneKey && c.phone?.trim() === phoneKey) ||
    (nameKey && c.name?.trim()?.toLowerCase() === nameKey.toLowerCase())
  );

  const nowStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  if (existingIdx >= 0) {
    const existing = customers[existingIdx];
    const updated = {
      ...existing,
      name: customerData.name?.trim() || existing.name,
      phone: customerData.phone?.trim() || existing.phone,
      pan: customerData.pan?.trim()?.toUpperCase() || existing.pan || '',
      address: customerData.address?.trim() || existing.address || '',
      gstin: customerData.gstin?.trim() || existing.gstin || '',
      lastVisit: nowStr,
      totalBillsCount: (existing.totalBillsCount || 0) + (billTotal > 0 ? 1 : 0),
      totalSpent: (existing.totalSpent || 0) + billTotal
    };
    customers[existingIdx] = updated;
  } else {
    const newCustomer = {
      id: `cust-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: customerData.name?.trim() || 'Valued Customer',
      phone: customerData.phone?.trim() || '',
      pan: customerData.pan?.trim()?.toUpperCase() || '',
      address: customerData.address?.trim() || '',
      gstin: customerData.gstin?.trim() || '',
      createdAt: nowStr,
      lastVisit: nowStr,
      totalBillsCount: billTotal > 0 ? 1 : 0,
      totalSpent: billTotal
    };
    customers.unshift(newCustomer);
  }

  saveCustomers(customers);
  return customers;
}

// ── Suppliers / Vendors ──────────────────────────────────────────────────
export function loadSuppliers() {
  // BUG FIX: Removed mock seed suppliers ("Kundan Gold Refinery", "Emerald Jewel Industry").
  // A fresh install now starts with an empty supplier list instead of phantom vendors.
  return load(KEYS.SUPPLIERS, []);
}

export function saveSuppliers(suppliers) {
  save(KEYS.SUPPLIERS, suppliers);
}

export function upsertSupplierRecord(supplierData, purchaseTotal = 0) {
  if (!supplierData?.name && !supplierData?.phone) return loadSuppliers();

  const suppliers = loadSuppliers();
  const phoneKey = supplierData.phone?.trim();
  const nameKey = supplierData.name?.trim();

  const existingIdx = suppliers.findIndex((s) => 
    (phoneKey && s.phone?.trim() === phoneKey) ||
    (nameKey && s.name?.trim()?.toLowerCase() === nameKey.toLowerCase())
  );

  const nowStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  if (existingIdx >= 0) {
    const existing = suppliers[existingIdx];
    const updated = {
      ...existing,
      name: supplierData.name?.trim() || existing.name,
      phone: supplierData.phone?.trim() || existing.phone,
      area: supplierData.area?.trim() || existing.area || '',
      city: supplierData.city?.trim() || existing.city || '',
      gstin: supplierData.gstin?.trim()?.toUpperCase() || existing.gstin || '',
      lastPurchaseDate: nowStr,
      totalInvoicesCount: (existing.totalInvoicesCount || 0) + (purchaseTotal > 0 ? 1 : 0),
      totalPurchasedAmount: (existing.totalPurchasedAmount || 0) + purchaseTotal
    };
    suppliers[existingIdx] = updated;
  } else {
    const newSupplier = {
      id: `supp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: supplierData.name?.trim() || 'Vendor Supplier',
      phone: supplierData.phone?.trim() || '',
      area: supplierData.area?.trim() || '',
      city: supplierData.city?.trim() || '',
      gstin: supplierData.gstin?.trim()?.toUpperCase() || '',
      createdAt: nowStr,
      lastPurchaseDate: nowStr,
      totalInvoicesCount: purchaseTotal > 0 ? 1 : 0,
      totalPurchasedAmount: purchaseTotal
    };
    suppliers.unshift(newSupplier);
  }

  saveSuppliers(suppliers);
  return suppliers;
}


