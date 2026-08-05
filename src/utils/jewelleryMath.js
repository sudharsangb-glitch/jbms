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

/**
 * Restricts numeric input string to specified maximum decimal places.
 * maxDecimals: 3 for weights/quantities, 2 for rates/amounts/currency.
 */
export const limitDecimalPlaces = (val, maxDecimals = 3) => {
  if (val === null || val === undefined || val === '') return '';
  let str = String(val).trim();
  if (str.length > 1 && str.startsWith('0') && str[1] !== '.') {
    str = str.replace(/^0+(?=\d)/, '');
  }
  if (str.includes('.')) {
    const parts = str.split('.');
    const intPart = parts[0];
    const decPart = parts.slice(1).join('').slice(0, maxDecimals);
    return `${intPart}.${decPart}`;
  }
  return str;
};

/**
 * Removes prefix zeros from numeric input values (e.g., "013500" -> "13500", "00" -> "0")
 */
export const cleanNumberString = (val, maxDecimals = 3) => {
  return limitDecimalPlaces(val, maxDecimals);
};

export const cleanInputNumber = (val, maxDecimals = 3) => {
  const cleanStr = limitDecimalPlaces(val, maxDecimals);
  if (cleanStr === '') return '';
  const num = Number(cleanStr);
  return isNaN(num) ? cleanStr : (cleanStr.endsWith('.') ? cleanStr : num);
};

export const cleanWeightInput = (val) => {
  return cleanInputNumber(val, 3);
};

export const cleanMoneyInput = (val) => {
  return cleanInputNumber(val, 2);
};

export function formatCurrency(amount, includeSymbol = true) {
  const rounded = roundMoney(amount);
  const formattedStr = rounded.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return includeSymbol ? `₹${formattedStr}` : formattedStr;
}

export function formatWeight(weight, maxDecimals = 3) {
  const rounded = roundWeight(weight);
  return rounded.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals
  });
}

/**
 * Determines whether a bill document is an Estimate / Quotation or a Tax Invoice
 */
export function isEstimateDoc(b) {
  if (!b) return false;
  if (b.docType === 'estimate' || b.type === 'estimate') return true;
  if (b.isEstimate === true || b.isEstimate === 'true') return true;
  const invNo = String(b.invoiceNo || b.estimateNo || b.invNo || b.billNo || '').toUpperCase().trim();
  if (invNo.startsWith('EST') || invNo.includes('EST/') || invNo.includes('ESTIMATE')) return true;
  return false;
}

/**
 * Calculates validated Taxable Amount, GST Amount, and Grand Total for a bill document
 */
export function getBillTaxableAndGst(b) {
  if (!b) return { taxableAmount: 0, gstAmount: 0, grandTotal: 0 };
  
  const isEst = isEstimateDoc(b);
  const grandTotal = Number(b.totals?.grandTotal ?? b.totals?.netPayableAmount ?? b.grandTotal ?? 0);
  
  if (isEst) {
    return {
      taxableAmount: grandTotal,
      gstAmount: 0,
      grandTotal: grandTotal
    };
  }

  const gstAmount = Number(
    b.totals?.totalTaxGst ?? 
    b.totals?.totalGst ?? 
    b.totalGstAmount ?? 
    (Number(b.totals?.cgst || 0) + Number(b.totals?.sgst || 0))
  ) || 0;

  let taxableAmount = Number(b.totals?.taxableAmount ?? b.totals?.taxable ?? b.taxableAmount) || 0;
  if (!taxableAmount && grandTotal > 0) {
    taxableAmount = gstAmount > 0 ? Math.max(0, grandTotal - gstAmount) : Math.round(grandTotal / 1.03);
  }

  return { taxableAmount, gstAmount, grandTotal };
}

/**
 * Calculates Wastage Weight in Grams
 */
export function calculateWastageGrams(netWeight, wastagePct, wastageType = 'percentage', wastageGramsVal = 0, ratePerGram = 0) {
  const net = Number(netWeight) || 0;
  if (net <= 0) return 0;
  
  if (wastageType === 'per_gram') {
    // Rupees per gram wastage rate (e.g. ₹80/g)
    const rupeeRatePerGram = Number(wastageGramsVal) || 0;
    if (rupeeRatePerGram <= 0) return 0;
    const metalRate = Number(ratePerGram) || 0;
    if (metalRate > 0) {
      return roundWeight((rupeeRatePerGram / metalRate) * net);
    }
    return 0;
  }
  
  // Percentage mode (e.g. 8%)
  const pct = Number(wastagePct) || 0;
  if (pct <= 0) return 0;
  return roundWeight((net * pct) / 100);
}

/**
 * Calculates Effective Weight (Net Weight + Wastage Weight)
 */
export function calculateEffectiveWeight(netWeight, wastageGrams) {
  const net = Number(netWeight) || 0;
  if (net <= 0) return 0;
  const waste = Number(wastageGrams) || 0;
  return roundWeight(net + waste);
}

/**
 * Calculates Metal Base Value
 */
export function calculateMetalValue(effectiveWeight, ratePerGram) {
  const eff = Number(effectiveWeight) || 0;
  if (eff <= 0) return 0;
  const rate = Number(ratePerGram) || 0;
  return roundMoney(eff * rate);
}

/**
 * Calculates Making Charges
 */
export function calculateMakingCharges(makingType, makingRate, netWeight, metalValue = 0) {
  const net = Number(netWeight) || 0;
  if (net <= 0) return 0;
  const rate = Number(makingRate) || 0;
  if (rate <= 0) return 0;
  const val = Number(metalValue) || 0;
  if (makingType === 'per_gram') {
    return roundMoney(rate * net);
  } else if (makingType === 'percentage') {
    return roundMoney((rate / 100) * val);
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
 * Resolves GST percentage based on metal type (Gold vs Silver) and configured rates
 */
export function getMetalGstRate(metal = 'Gold', rates = {}) {
  const isSilver = metal === 'Silver' || metal === '999' || metal === '925';
  if (isSilver) {
    return rates.silverGstPct !== undefined ? Number(rates.silverGstPct) : 3;
  }
  return rates.goldGstPct !== undefined
    ? Number(rates.goldGstPct)
    : (rates.gstPct !== undefined ? Number(rates.gstPct) : 3);
}

/**
 * Evaluates a single Sales Item state with manual override logic
 */
export function evaluateItemState(item, rates = {}) {
  const grossWeight = Number(item.grossWeight || item.weight) || 0;
  const stoneWeight = Number(item.stoneWeight) || 0;

  // Net Weight: Auto-calculated unless manual override is set
  const calculatedNet = roundWeight(Math.max(0, grossWeight - stoneWeight));
  const netWeight = item.isManualNetWeight ? (Number(item.netWeight) || 0) : calculatedNet;

  const wastagePct = item.wastagePct !== '' && item.wastagePct !== undefined && item.wastagePct !== null
    ? item.wastagePct
    : (rates.wastagePct !== undefined ? rates.wastagePct : 0);

  const wastageType = item.wastageType || rates.wastageType || 'percentage';

  const wastageGrams = item.wastageGrams !== '' && item.wastageGrams !== undefined && item.wastageGrams !== null
    ? item.wastageGrams
    : (rates.wastageGrams !== undefined ? rates.wastageGrams : 0);

  const ratePerGram = Number(item.ratePerGram) || 0;
  const makingType = item.makingType || rates.makingType || 'per_gram';
  const makingRate = (item.makingRate !== '' && item.makingRate !== undefined && item.makingRate !== null)
    ? item.makingRate
    : (makingType === 'per_gram'
        ? (Number(rates.makingRatePerGram) || 0)
        : (makingType === 'percentage' ? (Number(rates.makingPct) || 0) : 0));

  const stoneRate = Number(item.stoneRate) || 0;

  const hasNoWeight = netWeight <= 0;

  // Actual computed wastage weight added to effective weight calculation
  const computedWastageWeight = (hasNoWeight && !item.isManualWastage)
    ? 0
    : (item.isManualWastage
        ? Number(wastageGrams) || 0
        : calculateWastageGrams(netWeight, Number(wastagePct) || 0, wastageType, Number(wastageGrams) || 0, ratePerGram));

  // Effective Weight
  let effectiveWeight = (hasNoWeight && !item.isManualEffective)
    ? 0
    : (item.isManualEffective
        ? Number(item.effectiveWeight) || 0
        : calculateEffectiveWeight(netWeight, computedWastageWeight));

  // Metal Value
  let metalValue = (hasNoWeight && !item.isManualMetalValue)
    ? 0
    : (item.isManualMetalValue
        ? Number(item.metalValue) || 0
        : calculateMetalValue(effectiveWeight, ratePerGram));

  // Making Charges
  let makingCharges = (hasNoWeight && !item.isManualMaking)
    ? 0
    : (item.isManualMaking
        ? Number(item.makingCharges) || 0
        : calculateMakingCharges(makingType, makingRate, netWeight, metalValue));

  // Stone Amount
  let stoneAmount = item.isManualStone
    ? Number(item.stoneAmount) || 0
    : (stoneRate > 0 && stoneWeight > 0 ? roundMoney(stoneWeight * stoneRate) : (Number(item.stoneAmount) || 0));

  // Subtotal (Excl Tax)
  let subtotal = 0;
  if (item.isManualItemTotal) {
    const rawTotal = Number(item.subtotal || item.itemTotal) || 0;
    const rate = Number(item.gstRate ?? getMetalGstRate(item.metal || item.metalType, rates));
    subtotal = (item.applyGst !== false && rawTotal > 0)
      ? roundMoney(rawTotal / (1 + rate / 100))
      : rawTotal;
  } else {
    subtotal = calculateItemTotal({ metalValue, makingCharges, stoneAmount });
  }

  // GST Calculation (Metal Specific Rate: Gold vs Silver)
  const applyGst = item.applyGst !== false;
  const defaultRate = getMetalGstRate(item.metal || item.metalType, rates);
  const gstRate = applyGst ? Number(item.gstRate !== undefined && Number(item.gstRate) > 0 ? item.gstRate : defaultRate) : 0;
  const gstAmount = (applyGst && subtotal > 0) ? roundMoney(subtotal * (gstRate / 100)) : 0;

  // Item Total (Incl Tax if applyGst is true)
  const itemTotal = roundMoney(subtotal + gstAmount);

  return {
    ...item,
    wastageGrams,
    effectiveWeight,
    metalValue,
    makingCharges,
    stoneAmount,
    subtotal,
    applyGst,
    gstRate,
    gstAmount,
    taxAmount: gstAmount,
    itemTotal,
    itemTotalWithGst: itemTotal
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
  const isGstActive = overrides.applyGst !== false;
  let subtotalExclTax = 0;
  let itemsTaxSum = 0;

  itemList.forEach((rawItem) => {
    const item = isGstActive ? rawItem : { ...rawItem, applyGst: false, gstRate: 0 };
    const evalItem = evaluateItemState(item);
    subtotalExclTax += Number(evalItem.subtotal) || 0;
    itemsTaxSum += isGstActive ? (Number(evalItem.gstAmount || evalItem.taxAmount) || 0) : 0;
  });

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

  // Total GST calculation: Flows directly from the sales items!
  let totalGst = 0;
  if (!isGstActive) {
    totalGst = 0;
  } else if (overrides.isManualGst) {
    totalGst = roundMoney(Number(overrides.totalGst || overrides.manualGstAmount) || 0);
  } else {
    totalGst = roundMoney(itemsTaxSum);
  }

  const cgst = roundMoney(totalGst / 2);
  const sgst = roundMoney(totalGst - cgst);
  const grossTotalInclTax = roundMoney(finalSubtotalExclTax + totalGst);
  const grandTotal = roundMoney(Math.max(0, grossTotalInclTax - exchangeDeduction));

  return {
    grossSubtotalExclTax: finalSubtotalExclTax,
    taxableAmount: finalSubtotalExclTax,
    totalTaxGst: totalGst,
    totalGst: totalGst,
    cgst,
    sgst,
    exchangeDeduction,
    grossTotalInclTax,
    grandTotal,
    grossWeight: roundWeight(grossWeight),
    netWeight: roundWeight(netWeight)
  };
}

/**
 * Calculate Old Gold Intake Weight from an invoice / bill object
 */
export function calculateOldGoldIntakeWeight(inv) {
  if (!inv) return 0;

  // 1. Check array of items in inv.oldGold?.items
  if (Array.isArray(inv.oldGold?.items) && inv.oldGold.items.length > 0) {
    return roundWeight(
      inv.oldGold.items.reduce(
        (sum, item) => sum + (Number(item.netWeight || item.grossWeight || item.scrapWeight) || 0),
        0
      )
    );
  }

  // 2. Check array in inv.tradeInItems
  if (Array.isArray(inv.tradeInItems) && inv.tradeInItems.length > 0) {
    return roundWeight(
      inv.tradeInItems.reduce(
        (sum, item) => sum + (Number(item.netWeight || item.grossWeight || item.scrapWeight) || 0),
        0
      )
    );
  }

  // 3. Direct scrapWeight, netWeight, or grossWeight on inv.oldGold
  if (inv.oldGold) {
    const wt = Number(inv.oldGold.scrapWeight || inv.oldGold.netWeight || inv.oldGold.grossWeight);
    if (wt && !isNaN(wt)) return roundWeight(wt);
  }

  // 4. Check inv.totals.exchangeWeight
  if (inv.totals?.exchangeWeight) {
    return roundWeight(Number(inv.totals.exchangeWeight) || 0);
  }

  return 0;
}

/**
 * Calculate Old Trade-in Intake Weight by metal type (Gold / Silver)
 */
export function calculateTradeInWeightByMetal(inv, targetMetal = 'Gold') {
  if (!inv) return 0;
  const isTargetGold = targetMetal.toLowerCase() === 'gold';
  let itemsList = [];
  if (Array.isArray(inv.oldGold?.items) && inv.oldGold.items.length > 0) {
    itemsList = inv.oldGold.items;
  } else if (Array.isArray(inv.tradeInItems) && inv.tradeInItems.length > 0) {
    itemsList = inv.tradeInItems;
  }

  if (itemsList.length > 0) {
    const metalSum = itemsList
      .filter((item) => {
        const itemMetal = (item.metalType || item.metal || 'Gold').toLowerCase();
        return isTargetGold ? itemMetal.includes('gold') : itemMetal.includes('silver');
      })
      .reduce((sum, item) => sum + (Number(item.netWeight || item.grossWeight || item.scrapWeight) || 0), 0);
    return roundWeight(metalSum);
  }

  if (inv.oldGold) {
    const itemMetal = (inv.oldGold.metalPurity || inv.oldGold.metalType || inv.oldGold.metal || 'Gold').toLowerCase();
    const isMatch = isTargetGold ? itemMetal.includes('gold') : itemMetal.includes('silver');
    if (isMatch) {
      const wt = Number(inv.oldGold.scrapWeight || inv.oldGold.netWeight || inv.oldGold.grossWeight) || 0;
      if (wt) return roundWeight(wt);
    }
  }

  return isTargetGold ? roundWeight(Number(inv.totals?.exchangeWeight) || 0) : 0;
}
