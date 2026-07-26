/**
 * Sumangali Jewellers - Core Jewellery Mathematics Engine
 * Supports automatic calculation & manual overrides.
 */

// Rounding utility to 2 decimal places for currency, 3 for weights in grams
export const roundMoney = (num) => {
  const n = Number(num) || 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
};

export const roundWeight = (num) => {
  const n = Number(num) || 0;
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
};

export function formatCurrency(amount, includeSymbol = true) {
  const rounded = roundMoney(amount);
  const formattedStr = rounded.toLocaleString('en-IN', {
    minimumFractionDigits: rounded % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  });
  return includeSymbol ? `₹${formattedStr}` : formattedStr;
}

/**
 * Calculates Wastage Weight in Grams
 */
export function calculateWastageGrams(netWeight, wastagePct) {
  const net = Number(netWeight) || 0;
  const pct = Number(wastagePct) || 0;
  return roundWeight((net * pct) / 100);
}

/**
 * Calculates Effective Weight (Net Weight + Wastage Weight)
 */
export function calculateEffectiveWeight(netWeight, wastageGrams) {
  const net = Number(netWeight) || 0;
  const waste = Number(wastageGrams) || 0;
  return roundWeight(net + waste);
}

/**
 * Calculates Metal Base Value
 */
export function calculateMetalValue(effectiveWeight, ratePerGram) {
  const eff = Number(effectiveWeight) || 0;
  const rate = Number(ratePerGram) || 0;
  return roundMoney(eff * rate);
}

/**
 * Calculates Making Charges
 */
export function calculateMakingCharges(makingType, makingRate, netWeight) {
  const rate = Number(makingRate) || 0;
  const net = Number(netWeight) || 0;
  if (makingType === 'per_gram') {
    return roundMoney(rate * net);
  }
  return roundMoney(rate); // flat
}

/**
 * Calculates Full Item Total
 */
export function calculateItemTotal({
  metalValue,
  makingCharges,
  stoneAmount = 0
}) {
  return roundMoney(
    (Number(metalValue) || 0) +
    (Number(makingCharges) || 0) +
    (Number(stoneAmount) || 0)
  );
}

/**
 * Re-evaluates complete item calculation considering manual overrides
 */
export function evaluateItemState(item) {
  const netWeight = Number(item.netWeight) || 0;
  const wastagePct = Number(item.wastagePct) || 0;
  const ratePerGram = Number(item.ratePerGram) || 0;
  const makingType = item.makingType || 'per_gram';
  const makingRate = Number(item.makingRate) || 0;
  const stoneAmount = Number(item.stoneAmount) || 0;

  // Wastage Grams
  let wastageGrams = item.isManualWastage
    ? Number(item.wastageGrams) || 0
    : calculateWastageGrams(netWeight, wastagePct);

  // Effective Weight
  let effectiveWeight = item.isManualEffective
    ? Number(item.effectiveWeight) || 0
    : calculateEffectiveWeight(netWeight, wastageGrams);

  // Metal Value
  let metalValue = item.isManualMetalValue
    ? Number(item.metalValue) || 0
    : calculateMetalValue(effectiveWeight, ratePerGram);

  // Making Charges
  let makingCharges = item.isManualMaking
    ? Number(item.makingCharges) || 0
    : calculateMakingCharges(makingType, makingRate, netWeight);

  // Item Total
  let itemTotal = item.isManualItemTotal
    ? Number(item.itemTotal) || 0
    : calculateItemTotal({ metalValue, makingCharges, stoneAmount });

  return {
    ...item,
    wastageGrams,
    effectiveWeight,
    metalValue,
    makingCharges,
    itemTotal
  };
}

/**
 * Evaluates a single Old Gold Trade-In Item with manual override logic
 */
export function evaluateOldGoldItem(item) {
  const gross = Number(item.grossWeight) || 0;
  const stone = Number(item.stoneDeduction) || 0;

  // Net Weight: Auto-calculated unless manual override is set
  const calculatedNet = roundWeight(Math.max(0, gross - stone));
  const netWeight = item.isManualNetWeight ? (Number(item.netWeight) || 0) : calculatedNet;

  const meltingLossPct = Number(item.meltingLossPct) || 0;
  const buybackRate = Number(item.buybackRate) || 0;

  // Refined Weight = Net Weight * (1 - Melting Loss %)
  const refinedWeight = roundWeight(netWeight * (1 - meltingLossPct / 100));

  // Item Total = Refined Weight * Buyback Rate
  const calculatedTotal = roundMoney(refinedWeight * buybackRate);
  const itemTotal = item.isManualItemTotal ? (Number(item.itemTotal) || 0) : calculatedTotal;

  return {
    ...item,
    netWeight,
    refinedWeight,
    itemTotal
  };
}

/**
 * Calculates Old Gold Multi-Item Summary
 */
export function calculateOldGoldSummary(items = []) {
  const totalGrossWeight = items.reduce((sum, i) => sum + (Number(i.grossWeight) || 0), 0);
  const totalNetWeight = items.reduce((sum, i) => sum + (Number(i.netWeight) || 0), 0);
  const totalTradeInCredit = items.reduce((sum, i) => sum + (Number(i.itemTotal) || 0), 0);

  return {
    itemsCount: items.length,
    totalGrossWeight: roundWeight(totalGrossWeight),
    totalNetWeight: roundWeight(totalNetWeight),
    totalTradeInCredit: roundMoney(totalTradeInCredit)
  };
}

/**
 * Legacy Old Gold Exchange Calculation (for fallback compatibility)
 */
export function calculateOldGoldExchange(grossWeight, stoneWeight, buybackRate, refiningDeductionPct) {
  const gross = Number(grossWeight) || 0;
  const stone = Number(stoneWeight) || 0;
  const netWeight = roundWeight(Math.max(0, gross - stone));
  const rate = Number(buybackRate) || 0;
  const deductionPct = Number(refiningDeductionPct) || 0;

  const refinedWeight = roundWeight(netWeight * (1 - deductionPct / 100));
  const exchangeValue = roundMoney(refinedWeight * rate);

  return {
    netWeight,
    refinedWeight,
    exchangeValue
  };
}

/**
 * Full Invoice Totals Calculation
 */
export function calculateInvoiceTotals(items = [], oldGold = {}, invoiceOverrides = {}) {
  let itemList = items;
  let oldGoldObj = oldGold;
  let overrides = invoiceOverrides;

  // Support calling calculateInvoiceTotals(activeInvoice)
  if (items && !Array.isArray(items) && typeof items === 'object') {
    itemList = items.items || [];
    oldGoldObj = items.oldGold || oldGold || {};
    overrides = items.invoiceOverrides || invoiceOverrides || {};
  }

  // Sum gross subtotal (excl tax) and item taxes
  const subtotalExclTax = itemList.reduce((sum, item) => sum + (Number(item.subtotal) || (Number(item.itemTotal) || 0)), 0);
  const itemsTaxSum = itemList.reduce((sum, item) => sum + (Number(item.taxAmount) || 0), 0);
  const grossWeight = itemList.reduce((sum, item) => sum + (Number(item.grossWeight || item.weight) || 0), 0);
  const netWeight = itemList.reduce((sum, item) => sum + (Number(item.netWeight || item.weight) || 0), 0);

  // Exchange deduction: sum of multi-item trade-in values
  let exchangeDeduction = 0;
  if (Array.isArray(oldGoldObj?.items) && oldGoldObj.items.length > 0) {
    exchangeDeduction = oldGoldObj.items.reduce((sum, i) => sum + (Number(i.itemTotal) || 0), 0);
  } else if (oldGoldObj?.exchangeValue) {
    exchangeDeduction = Number(oldGoldObj.exchangeValue) || 0;
  }

  const finalSubtotalExclTax = roundMoney(subtotalExclTax);

  // Total GST calculation
  let totalGst = 0;
  if (overrides.isManualGst) {
    totalGst = roundMoney(Number(overrides.totalGst || overrides.manualGstAmount) || 0);
  } else if (itemsTaxSum > 0) {
    totalGst = roundMoney(itemsTaxSum);
  } else {
    totalGst = roundMoney(finalSubtotalExclTax * 0.03);
  }

  const cgst = roundMoney(totalGst / 2);
  const sgst = roundMoney(totalGst - cgst);
  const grossTotalInclTax = roundMoney(finalSubtotalExclTax + totalGst);
  const grandTotal = roundMoney(Math.max(0, grossTotalInclTax - exchangeDeduction));

  return {
    subtotalExclTax: finalSubtotalExclTax,
    itemsTotal: grossTotalInclTax,
    grossWeight: roundWeight(grossWeight),
    netWeight: roundWeight(netWeight),
    exchangeDeduction: roundMoney(exchangeDeduction),
    cgst,
    sgst,
    totalGst,
    grandTotal
  };
}
