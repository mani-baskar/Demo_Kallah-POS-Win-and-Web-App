export type SalesSubModuleId =
  | 'overview'
  | 'billing'
  | 'quotes_recurring'
  | 'history_payments';

export type QuotesRecurringSection = 'quotations' | 'held_recurring';
export type HistoryPaymentsSection = 'history' | 'payments' | 'import';

export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'CREDIT';

export type InvoiceStatus = 'PAID' | 'PARTIAL' | 'UNPAID' | 'PENDING_VERIFY';

export type QuotationStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'CONVERTED' | 'EXPIRED';

export type RecurringFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export type PaymentVerificationState = 'VERIFIED' | 'PENDING_VERIFY' | 'CANCELLED';

export interface SaleLineItem {
  productUid: string;
  sku: string;
  name: string;
  unitCode: string;
  qty: number;
  unitPricePaise: number;
  gstPct: number;
  lineTotalPaise: number;
}

export interface SalesInvoice {
  uid: string;
  billNo: string;
  customerUid: string | null; // null = Walk-in Counter
  customerName: string;
  customerPhone: string;
  customerGstin?: string;
  items: SaleLineItem[]; // Immutable preserved snapshot
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  grandTotalPaise: number;
  paidPaise: number;
  balancePaise: number;
  paymentMethod: PaymentMethod;
  status: InvoiceStatus;
  cashTenderedPaise?: number;
  changeReturnedPaise?: number;
  utrReference?: string;
  note?: string;
  sourceKind: 'POS' | 'QUOTATION' | 'RECURRING' | 'IMPORTED';
  sourceRef?: string;
  returnFlagged?: boolean;
  returnNote?: string;
  createdAtMs: number;
  actorName: string;
}

export interface HeldBill {
  uid: string;
  holdCode: string;
  label: string;
  customerUid: string | null;
  customerName: string;
  items: SaleLineItem[];
  discountMode: 'FLAT' | 'PCT';
  discountValue: number;
  note: string;
  heldAtMs: number;
  actorName: string;
}

export interface SalesQuotation {
  uid: string;
  quoteNo: string;
  docType: 'QUOTATION' | 'PROFORMA';
  customerUid: string | null;
  customerName: string;
  customerPhone: string;
  items: SaleLineItem[];
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  grandTotalPaise: number;
  validUntilMs: number;
  status: QuotationStatus;
  convertedInvoiceNo?: string;
  note: string;
  createdAtMs: number;
  actorName: string;
}

export interface RecurringSchedule {
  uid: string;
  scheduleCode: string;
  title: string;
  customerUid: string;
  customerName: string;
  frequency: RecurringFrequency;
  nextRunMs: number;
  lastRunMs?: number;
  items: SaleLineItem[];
  totalPaise: number;
  paymentMethod: PaymentMethod;
  isActive: boolean;
  runsCompleted: number;
  note: string;
}

export interface SalesPaymentRecord {
  uid: string;
  receiptNo: string;
  invoiceUid: string;
  billNo: string;
  customerName: string;
  method: PaymentMethod;
  amountPaise: number;
  reference: string;
  state: PaymentVerificationState;
  receivedAtMs: number;
  verifiedBy?: string;
  verifiedAtMs?: number;
  note?: string;
}

export interface ImportedLegacyBill {
  uid: string;
  legacyBillNo: string;
  billDateLabel: string;
  customerName: string;
  customerPhone: string;
  itemSummary: string;
  grandTotalPaise: number;
  paidPaise: number;
  paymentMethod: PaymentMethod;
  imported: boolean;
  reconciled: boolean;
  importedInvoiceUid?: string;
}
