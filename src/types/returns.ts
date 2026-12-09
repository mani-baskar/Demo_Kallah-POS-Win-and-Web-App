export type ReturnsSubModuleId =
  | 'overview'
  | 'returns_refunds'
  | 'exchanges_damaged'
  | 'approvals_history';

export type ReturnsRefundsSection = 'intake' | 'refunds';
export type ExchangesDamagedSection = 'exchanges' | 'damaged_vendor';
export type ApprovalsHistorySection = 'approvals' | 'history';

export type ReturnCaseStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'POSTED' | 'REJECTED';
export type ItemInspectionState = 'PENDING_INSPECTION' | 'RESTOCKED' | 'QUARANTINED' | 'WRITTEN_OFF';
export type RefundMethod = 'CASH' | 'UPI' | 'CARD' | 'CREDIT_ADJUSTMENT' | 'STORE_CREDIT';
export type RefundStatus = 'COMPLETED' | 'PENDING_CONFIRMATION';
export type SupplierReturnStatus = 'STAGED' | 'DISPATCHED' | 'CREDIT_ADJUSTED';

export interface ReturnCase {
  uid: string;
  returnNo: string;
  creditNoteNo?: string;
  invoiceUid: string | null; // null = no-receipt exception
  billNo: string;
  customerUid: string | null;
  customerName: string;
  productUid: string;
  productName: string;
  sku: string;
  returnedQty: number;
  originalQty: number;
  unitPricePaise: number;
  gstPct: number;
  returnValuePaise: number;
  refundedPaise: number;
  reason: string;
  conditionNote: string;
  isNoReceiptException: boolean;
  isSuspiciousFlag: boolean;
  disputeNote?: string;
  disputeResolved?: boolean;
  status: ReturnCaseStatus;
  inspectionState: ItemInspectionState;
  submittedBy: string;
  submittedAtMs: number;
  reviewedBy?: string;
  reviewedAtMs?: number;
}

export interface RefundRecord {
  uid: string;
  refundNo: string;
  returnUid: string;
  returnNo: string;
  billNo: string;
  customerName: string;
  method: RefundMethod;
  amountPaise: number;
  reference: string;
  status: RefundStatus;
  processedBy: string;
  processedAtMs: number;
  confirmedBy?: string;
  confirmedAtMs?: number;
}

export interface ProductExchangeRecord {
  uid: string;
  exchangeNo: string;
  sourceBillNo: string;
  customerName: string;
  returnedProductUid: string;
  returnedProductName: string;
  returnedQty: number;
  returnedValuePaise: number;
  replacementProductUid: string;
  replacementProductName: string;
  replacementQty: number;
  replacementValuePaise: number;
  netDeltaPaise: number; // positive = customer pays diff, negative = refund due
  settlementNote: string;
  actorName: string;
  createdAtMs: number;
}

export interface SupplierReturnCase {
  uid: string;
  debitNoteNo: string;
  supplierUid: string;
  supplierName: string;
  poNo: string;
  productUid: string;
  productName: string;
  qty: number;
  unitCode: string;
  claimValuePaise: number;
  defectReason: string;
  status: SupplierReturnStatus;
  supplierCreditNoteRef?: string;
  createdBy: string;
  createdAtMs: number;
  dispatchedAtMs?: number;
}

export interface ReturnDecisionAudit {
  uid: string;
  caseNo: string;
  action: string;
  actorName: string;
  role: string;
  note: string;
  atMs: number;
}
