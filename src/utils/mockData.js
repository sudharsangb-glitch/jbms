/**
 * Sumangali Jewellers - Initial Mock Data
 * Daily Rates & Sample Daybook Bills
 */

export const INITIAL_RATES = {
  gold24k: 7450,
  gold22k: 6830,
  gold18k: 5580,
  gold14k: 4350,
  silver999: 92.0,
  silver925: 85.0,
  platinumPt950: 3150.0,
  lastUpdated: new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
};

export const QUICK_CUSTOMERS = [
  {
    phone: '9876543210',
    name: 'Ramesh Kumar',
    address: '14/2, North Car Street, Mylapore, Chennai',
    gstin: '33AAAAA0000A1Z5'
  },
  {
    phone: '9444123456',
    name: 'Priya Sundaram',
    address: '88, Usman Road, T. Nagar, Chennai',
    gstin: ''
  },
  {
    phone: '9884011223',
    name: 'Anand Raj',
    address: '45, Anna Salai, Guindy, Chennai',
    gstin: ''
  },
  {
    phone: '9710055443',
    name: 'Meena K',
    address: '12, MTH Road, Ambattur, Chennai',
    gstin: ''
  },
  {
    phone: '9176099887',
    name: 'Suresh Babu',
    address: '204, GNT Road, Puzhal, Chennai',
    gstin: ''
  }
];

export const INITIAL_BILLS = [
  {
    id: 'SJ-2026-1001',
    invoiceNo: 'SJ-2026-1001',
    date: '22 Jul 2026',
    time: '11:30 AM',
    customer: {
      phone: '9876543210',
      name: 'Ramesh Kumar',
      address: '14/2, North Car Street, Mylapore, Chennai',
      gstin: '33AAAAA0000A1Z5'
    },
    items: [
      {
        id: 'item-1',
        itemName: '22K Antique Lakshmi Haran',
        metal: 'Gold',
        purity: '22K',
        grossWeight: 22.5,
        netWeight: 22.0,
        wastagePct: 8.0,
        wastageGrams: 1.76,
        effectiveWeight: 23.76,
        ratePerGram: 6830,
        metalValue: 162280.8,
        makingType: 'per_gram',
        makingRate: 450,
        makingCharges: 9900,
        stoneWeight: 0.5,
        stoneAmount: 3500,
        itemTotal: 175680.8
      }
    ],
    oldGold: {
      scrapWeight: 0,
      testedPurity: 0,
      meltingLossPct: 0,
      scrapRate: 0,
      exchangeValue: 0
    },
    totals: {
      itemsTotal: 175680.8,
      grossWeight: 22.5,
      netWeight: 22.0,
      exchangeDeduction: 0,
      taxableAmount: 175680.8,
      cgst: 2635.21,
      sgst: 2635.21,
      totalGst: 5270.42,
      grandTotal: 180951.22
    },
    payments: {
      cash: 50000,
      upi: 100000,
      card: 30951.22,
      exchange: 0,
      credit: 0
    },
    status: 'PAID'
  },
  {
    id: 'SJ-2026-1002',
    invoiceNo: 'SJ-2026-1002',
    date: '22 Jul 2026',
    time: '02:15 PM',
    customer: {
      phone: '9444123456',
      name: 'Priya Sundaram',
      address: '88, Usman Road, T. Nagar, Chennai',
      gstin: ''
    },
    items: [
      {
        id: 'item-2',
        itemName: '22K Solid Gold Bangles (Set of 4)',
        metal: 'Gold',
        purity: '22K',
        grossWeight: 32.0,
        netWeight: 32.0,
        wastagePct: 6.0,
        wastageGrams: 1.92,
        effectiveWeight: 33.92,
        ratePerGram: 6830,
        metalValue: 231673.6,
        makingType: 'per_gram',
        makingRate: 380,
        makingCharges: 12160,
        stoneWeight: 0,
        stoneAmount: 0,
        itemTotal: 243833.6
      }
    ],
    oldGold: {
      scrapWeight: 10.0,
      testedPurity: 88.0,
      meltingLossPct: 2.0,
      scrapRate: 6200,
      exchangeValue: 59784
    },
    totals: {
      itemsTotal: 243833.6,
      grossWeight: 32.0,
      netWeight: 32.0,
      exchangeDeduction: 59784,
      taxableAmount: 184049.6,
      cgst: 2760.74,
      sgst: 2760.74,
      totalGst: 5521.48,
      grandTotal: 189571.08
    },
    payments: {
      cash: 20000,
      upi: 100000,
      card: 69571.08,
      exchange: 59784,
      credit: 0
    },
    status: 'PAID'
  },
  {
    id: 'SJ-2026-1003',
    invoiceNo: 'SJ-2026-1003',
    date: '22 Jul 2026',
    time: '04:45 PM',
    customer: {
      phone: '9884011223',
      name: 'Anand Raj',
      address: '45, Anna Salai, Guindy, Chennai',
      gstin: ''
    },
    items: [
      {
        id: 'item-3',
        itemName: '18K Diamond Studded Mens Ring',
        metal: 'Gold',
        purity: '18K',
        grossWeight: 8.4,
        netWeight: 8.0,
        wastagePct: 10.0,
        wastageGrams: 0.8,
        effectiveWeight: 8.8,
        ratePerGram: 5580,
        metalValue: 49104,
        makingType: 'flat',
        makingRate: 6500,
        makingCharges: 6500,
        stoneWeight: 0.4,
        stoneAmount: 22000,
        itemTotal: 77604
      }
    ],
    oldGold: {
      scrapWeight: 0,
      testedPurity: 0,
      meltingLossPct: 0,
      scrapRate: 0,
      exchangeValue: 0
    },
    totals: {
      itemsTotal: 77604,
      grossWeight: 8.4,
      netWeight: 8.0,
      exchangeDeduction: 0,
      taxableAmount: 77604,
      cgst: 1164.06,
      sgst: 1164.06,
      totalGst: 2328.12,
      grandTotal: 79932.12
    },
    payments: {
      cash: 30000,
      upi: 40000,
      card: 0,
      exchange: 0,
      credit: 9932.12 // Partial Credit
    },
    status: 'PARTIAL'
  }
];
