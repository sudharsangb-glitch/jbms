import {
  collection,
  doc,
  runTransaction,
  addDoc,
  serverTimestamp,
  query,
  where,
  orderBy,
  getDocs,
  Timestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

/**
 * Atomically generates the next sequential invoice number (e.g. INV-2026-0001)
 * using a Firestore transaction on the counters/invoices document.
 */
export async function getNextInvoiceNumber() {
  const currentYear = new Date().getFullYear();
  const counterRef = doc(db, 'counters', 'invoices');

  try {
    const newSeqNumber = await runTransaction(db, async (transaction) => {
      const counterDoc = await transaction.get(counterRef);
      let currentVal = 0;

      if (counterDoc.exists()) {
        currentVal = counterDoc.data().lastInvoiceNumber || 0;
      }

      const nextVal = currentVal + 1;
      transaction.set(
        counterRef,
        {
          lastInvoiceNumber: nextVal,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );

      return nextVal;
    });

    const formattedSeq = String(newSeqNumber).padStart(4, '0');
    return `INV-${currentYear}-${formattedSeq}`;
  } catch (error) {
    console.error('Error generating sequential invoice number:', error);
    // Fallback ID if offline or counter error
    const fallbackSeq = Math.floor(1000 + Math.random() * 9000);
    return `INV-${currentYear}-${fallbackSeq}`;
  }
}

/**
 * Saves a completed sale transaction to the 'invoices' Firestore collection.
 */
export async function saveInvoiceToFirestore(invoiceData) {
  // 1. Get atomic sequential invoice number
  const invoiceNo = await getNextInvoiceNumber();

  // 2. Prepare structured payload strictly following schema
  const payload = {
    invoiceNo,
    createdAt: serverTimestamp(),
    customer: {
      name: invoiceData.customer?.name?.trim() || 'Walk-in Customer',
      phone: invoiceData.customer?.phone?.trim() || ''
    },
    purchaseItems: (invoiceData.items || []).map((item) => ({
      articleName: item.articleName || '',
      huid: item.huidCode || '',
      purity: item.purity || '',
      metalType: item.metalType || 'Gold',
      grossWeight: Number(item.grossWeight || item.weight) || 0,
      stoneWeight: Number(item.stoneDeduction) || 0,
      netWeight: Number(item.netWeight || item.weight) || 0,
      boardRate: Number(item.rate) || 0,
      wastagePct: Number(item.wastagePct) || 0,
      makingChargePerGram: Number(item.makingRate) || 0,
      taxPct: Number(item.taxPct) || 0,
      itemTotal: Number(item.itemTotal) || 0
    })),
    tradeInItems: (invoiceData.oldJewellery?.items || []).map((og) => ({
      articleName: og.articleName || '',
      metalType: og.metalType || 'Gold',
      purity: og.purity || '',
      grossWeight: Number(og.grossWeight) || 0,
      stoneWeight: Number(og.stoneDeduction) || 0,
      netWeight: Number(og.netWeight) || 0,
      buybackRate: Number(og.buybackRate) || 0,
      meltingLossPct: Number(og.meltingLossPct) || 0,
      itemCreditTotal: Number(og.itemTotal) || 0
    })),
    totals: {
      grossSubtotalExclTax: Number(invoiceData.grossSubtotalExclTax) || 0,
      cgstAmount: Number(invoiceData.cgstAmount) || 0,
      sgstAmount: Number(invoiceData.sgstAmount) || 0,
      totalGstAmount: Number(invoiceData.totalTaxGst) || 0,
      grossTotalInclTax: Number(invoiceData.grossTotalInclTax) || 0,
      oldJewelleryDeduction: Number(invoiceData.oldJewelleryDeduction) || 0,
      netPayableAmount: Number(invoiceData.finalPayableAmount) || 0,
      counterId: 'DESK_01'
    },
    payment: {
      cashPaid: Number(invoiceData.payments?.cash) || 0,
      upiCardPaid: Number(invoiceData.payments?.online) || 0,
      status: 'SETTLED'
    }
  };

  // 3. Save to Firestore invoices collection
  const invoicesColRef = collection(db, 'invoices');
  const docRef = await addDoc(invoicesColRef, payload);

  return {
    firestoreDocId: docRef.id,
    ...payload,
    // Formatted date string for printable receipt
    date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  };
}

/**
 * Retrieves all invoice documents for a given date (defaults to today's date in IST).
 */
export async function getInvoicesByDate(selectedDateStr) {
  const targetDateStr = selectedDateStr || new Date().toISOString().split('T')[0];
  const startOfDay = new Date(`${targetDateStr}T00:00:00`);
  const endOfDay = new Date(`${targetDateStr}T23:59:59.999`);

  const startTimestamp = Timestamp.fromDate(startOfDay);
  const endTimestamp = Timestamp.fromDate(endOfDay);

  const invoicesColRef = collection(db, 'invoices');

  try {
    const q = query(
      invoicesColRef,
      where('createdAt', '>=', startTimestamp),
      where('createdAt', '<=', endTimestamp),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    const docs = [];
    querySnapshot.forEach((docSnap) => {
      docs.push({ id: docSnap.id, ...docSnap.data() });
    });
    return docs;
  } catch (error) {
    console.warn('Falling back to client-side timestamp filter:', error);
    try {
      const allSnapshot = await getDocs(query(invoicesColRef, orderBy('createdAt', 'desc')));
      const docs = [];
      allSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const createdDate = data.createdAt?.toDate ? data.createdAt.toDate() : new Date();
        if (createdDate >= startOfDay && createdDate <= endOfDay) {
          docs.push({ id: docSnap.id, ...data });
        }
      });
      return docs;
    } catch (err) {
      console.error('Error fetching invoices by date:', err);
      return [];
    }
  }
}

