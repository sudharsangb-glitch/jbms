/**
 * Sumangali Jewellers - Core Jewellery Mathematics Engine
 * Supports automatic calculation & manual overrides.
 */

// Rounding utility to 2 decimal places for currency, 3 for weights in grams
export const roundMoney = (num) => Math.round((Number(num) || 0) * 100) / 100;
export const roundWeight = (num) => Math.round((Number(num) || 0) * 1000) / 1000;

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
 * Old Gold Exchange Calculation
 */
export function calculateOldGoldExchange(scrapWeight, testedPurity, meltingLossPct, scrapRate) {
  const wt = Number(scrapWeight) || 0;
  const purity = Number(testedPurity) || 0;
  const loss = Number(meltingLossPct) || 0;
  const rate = Number(scrapRate) || 0;

  const netScrapWt = wt * (1 - loss / 100);
  const pureGoldWt = netScrapWt * (purity / 100);
  const exchangeValue = roundMoney(pureGoldWt * rate);

  return {
    netScrapWt: roundWeight(netScrapWt),
    pureGoldWt: roundWeight(pureGoldWt),
    exchangeValue
  };
}

/**
 * Full Invoice Totals Calculation
 */
export function calculateInvoiceTotals(items = [], oldGold = {}, invoiceOverrides = {}) {
  // Sum item totals
  const itemsTotal = items.reduce((sum, item) => sum + (Number(item.itemTotal) || 0), 0);
  const grossWeight = items.reduce((sum, item) => sum + (Number(item.grossWeight) || 0), 0);
  const netWeight = items.reduce((sum, item) => sum + (Number(item.netWeight) || 0), 0);

  // Exchange deduction
  const exchangeDeduction = oldGold?.exchangeValue ? Number(oldGold.exchangeValue) || 0 : 0;

  // Taxable Amount
  let taxableAmount = invoiceOverrides.isManualTaxable
    ? Number(invoiceOverrides.taxableAmount) || 0
    : Math.max(0, itemsTotal - exchangeDeduction);

  // GST 3% (1.5% CGST + 1.5% SGST)
  let cgst = invoiceOverrides.isManualGst
    ? roundMoney(Number(invoiceOverrides.cgst) || 0)
    : roundMoney(taxableAmount * 0.015);

  let sgst = invoiceOverrides.isManualGst
    ? roundMoney(Number(invoiceOverrides.sgst) || 0)
    : roundMoney(taxableAmount * 0.015);

  let totalGst = roundMoney(cgst + sgst);

  // Grand Total
  let grandTotal = invoiceOverrides.isManualGrandTotal
    ? Number(invoiceOverrides.grandTotal) || 0
    : roundMoney(taxableAmount + totalGst);

  return {
    itemsTotal: roundMoney(itemsTotal),
    grossWeight: roundWeight(grossWeight),
    netWeight: roundWeight(netWeight),
    exchangeDeduction: roundMoney(exchangeDeduction),
    taxableAmount: roundMoney(taxableAmount),
    cgst,
    sgst,
    totalGst,
    grandTotal: roundMoney(grandTotal)
  };
}
