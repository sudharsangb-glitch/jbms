/**
 * Auto Numbering Utilities for Sumangali Jewellers POS
 * Helper functions to construct financial year strings, sequence padding,
 * and format patterns for Invoices and Estimates.
 */

/**
 * Returns Indian Financial Year string for a given Date
 * e.g. July 2026 -> FY 2026-27 ("2026-27" or short "26-27")
 */
export function getFinancialYear(dateInput = new Date()) {
  const date = new Date(dateInput);
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // 1 to 12

  // Financial Year in India starts in April (Month 4)
  const fyStart = month >= 4 ? year : year - 1;
  const fyEnd = fyStart + 1;

  const fullStart = String(fyStart);
  const fullEnd = String(fyEnd);
  const shortStart = fullStart.slice(-2);
  const shortEnd = fullEnd.slice(-2);

  return {
    full: `${fullStart}-${shortEnd}`, // e.g. "2026-27"
    short: `${shortStart}-${shortEnd}`, // e.g. "26-27"
    startYear: fullStart,
    endYear: fullEnd
  };
}

/**
 * Pads a number with leading zeros up to specified digit length
 */
export function padSequenceNumber(num, length = 4) {
  const numStr = String(num || 1);
  if (numStr.length >= length) return numStr;
  return numStr.padStart(length, '0');
}

/**
 * Formats a document number based on pattern and settings
 * 
 * Available Tokens:
 *  {PREFIX}  - e.g. "SJ" or "EST"
 *  {YYYY}    - e.g. "2026"
 *  {YY}      - e.g. "26"
 *  {MM}      - e.g. "07"
 *  {FY}      - e.g. "2026-27"
 *  {FY_SHORT}- e.g. "26-27"
 *  {SEQ}     - Padded sequence number e.g. "0001" or "1001"
 *  {RAW_SEQ} - Unpadded sequence number e.g. "1" or "1001"
 *  {SUFFIX}  - e.g. "-A"
 */
export function formatDocNumber(docType, numberingSettings, dateInput = new Date(), customSeq = null) {
  if (!numberingSettings) {
    return `${docType === 'estimate' ? 'EST' : 'SJ'}-${new Date().getFullYear()}-1001`;
  }

  const config = docType === 'estimate' 
    ? numberingSettings.estimate 
    : (docType === 'stockItem' ? numberingSettings.stockItem : numberingSettings.invoice);
  if (!config) {
    return `${docType === 'stockItem' ? 'STK' : (docType === 'estimate' ? 'EST' : 'SJ')}-101`;
  }

  const date = new Date(dateInput);
  const prefix = config.prefix ?? (docType === 'stockItem' ? 'STK' : (docType === 'estimate' ? 'EST' : 'SJ'));
  const seqNum = customSeq !== null ? customSeq : (config.nextNumber || (docType === 'stockItem' ? 101 : 1001));
  const padding = Number(config.padding) || 4;
  const suffix = config.suffix || '';
  const pattern = config.formatPattern || '{PREFIX}-{YYYY}-{SEQ}{SUFFIX}';

  const fy = getFinancialYear(date);
  const yyyy = String(date.getFullYear());
  const yy = yyyy.slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const paddedSeq = padSequenceNumber(seqNum, padding);
  const rawSeq = String(seqNum);

  let formatted = pattern
    .replace(/{PREFIX}/g, prefix)
    .replace(/{YYYY}/g, yyyy)
    .replace(/{YY}/g, yy)
    .replace(/{MM}/g, mm)
    .replace(/{FY_SHORT}/g, fy.short)
    .replace(/{FY}/g, fy.full)
    .replace(/{SEQ}/g, paddedSeq)
    .replace(/{RAW_SEQ}/g, rawSeq)
    .replace(/{SUFFIX}/g, suffix);

  // Clean up any double slashes or hyphens if prefix or suffix is empty
  formatted = formatted.replace(/\/+/g, '/').replace(/-+/g, '-');
  return formatted;
}

/**
 * Formats printable document number according to print format template in settings
 */
export function formatPrintDocNumber(printedDoc, numberingSettings) {
  if (!printedDoc) return '';
  const docType = printedDoc.docType || (printedDoc.invoiceNo?.startsWith('EST') ? 'estimate' : 'invoice');
  const printPattern = numberingSettings?.printFormat?.printFormatPattern;

  // If a custom print pattern is configured, evaluate it; otherwise use document's invoiceNo
  if (printPattern && printPattern !== 'DEFAULT') {
    const seqNum = printedDoc.sequenceNo || printedDoc.invoiceNo?.split('-').pop() || '1001';
    return formatDocNumber(docType, {
      ...numberingSettings,
      [docType]: {
        ...numberingSettings[docType],
        formatPattern: printPattern
      }
    }, printedDoc.date ? new Date(printedDoc.date) : new Date(), seqNum);
  }

  return printedDoc.invoiceNo || '';
}

/**
 * Guarantees a unique, non-duplicate sequence number for multi-device / multi-tab billing.
 * Scans existing bills in storage to find the highest sequence number used for docType,
 * compares it with numberingSettings[docType].nextNumber, and increments until a completely
 * unique document number is obtained.
 */
export function resolveNextUniqueDocNumber(docType, numberingSettings, existingBills = [], dateInput = new Date()) {
  const currentDocType = docType || 'invoice';
  const config = numberingSettings?.[currentDocType] || {};
  let seq = Number(config.nextNumber) || 1001;

  if (Array.isArray(existingBills) && existingBills.length > 0) {
    const docTypeBills = existingBills.filter((b) => (b.docType || 'invoice') === currentDocType);
    
    // Find max sequence number from existing bills
    const maxSeqInBills = docTypeBills.reduce((max, b) => {
      const bSeq = Number(b.sequenceNo) || 0;
      return bSeq > max ? bSeq : max;
    }, 0);

    // Strictly enforce next consecutive sequence number (max + 1) to prevent skipped numbers!
    if (maxSeqInBills > 0) {
      seq = maxSeqInBills + 1;
    }

    // Double-check collision loop to ensure absolute uniqueness
    let candidateNo = formatDocNumber(currentDocType, numberingSettings, dateInput, seq);
    while (existingBills.some((b) => b.invoiceNo === candidateNo || b.id === candidateNo)) {
      seq++;
      candidateNo = formatDocNumber(currentDocType, numberingSettings, dateInput, seq);
    }

    return {
      sequenceNo: seq,
      invoiceNo: candidateNo
    };
  }

  const invoiceNo = formatDocNumber(currentDocType, numberingSettings, dateInput, seq);
  return { sequenceNo: seq, invoiceNo };
}

