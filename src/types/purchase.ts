export type PurchaseSubModuleId =
  | 'overview'
  | 'planning_orders'
  | 'receiving_invoices'
  | 'history';

export type PlanningOrdersSection = 'planning' | 'orders';
export type ReceivingInvoicesSection = 'receipts' | 'invoices';

export type PrStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CONVERTED';
export type PoStatus = 'OPEN' | 'PARTIAL_RECEIVED' | 'RECEIVED' | 'AMENDED' | 'CANCELLED';
export type GrnStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
export type PurchaseInvoiceStatus = 'DRAFT' | 'EXCEPTION' | 'APPROVED_POSTED' | 'REJECTED';

export interface PurchaseRequest {
  uid: string;
  prNo: string;
  productUid: string;
  productName: string;
  sku: string;
  requestedQty: number;
  unitCode: string;
  preferredSupplierUid: string;
  preferredSupplierName: string;
  estimatedUnitCostPaise: number;
  reason: string;
  status: PrStatus;
  requestedBy: string;
  requestedAtMs: number;
  reviewedBy?: string;
  reviewedAtMs?: number;
  reviewNote?: string;
  convertedPoNo?: string;
}

export interface PurchaseOrderLine {
  productUid: string;
  sku: string;
  name: string;
  unitCode: string;
  orderedQty: number;
  receivedQty: number;
  unitCostPaise: number;
  gstPct: number;
}

export interface PurchaseOrder {
  uid: string;
  poNo: string;
  supplierUid: string;
  supplierName: string;
  lines: PurchaseOrderLine[];
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  expectedDateLabel: string;
  status: PoStatus;
  sourcePrNo?: string;
  amendmentNote?: string;
  createdBy: string;
  createdAtMs: number;
}

export interface GoodsReceiptNote {
  uid: string;
  grnNo: string;
  poUid: string;
  poNo: string;
  supplierName: string;
  productUid: string;
  productName: string;
  orderedQty: number;
  receivedQty: number;
  unitCode: string;
  isPartial: boolean;
  batchCode: string;
  dockNote: string;
  status: GrnStatus;
  receivedBy: string;
  receivedAtMs: number;
  reviewedBy?: string;
  reviewedAtMs?: number;
}

export interface PurchaseInvoice {
  uid: string;
  invoiceNo: string;
  supplierBillNo: string;
  poNo: string;
  grnNo?: string;
  supplierUid: string;
  supplierName: string;
  goodsSubtotalPaise: number;
  gstTaxPaise: number;
  freightChargePaise: number;
  handlingChargePaise: number;
  grandTotalPaise: number;
  poReferenceTotalPaise: number;
  hasVarianceException: boolean;
  exceptionReason?: string;
  status: PurchaseInvoiceStatus;
  capturedBy: string;
  capturedAtMs: number;
  approvedBy?: string;
  approvedAtMs?: number;
}

export interface PurchaseApprovalAudit {
  uid: string;
  docType: 'PR' | 'PO' | 'GRN' | 'INVOICE';
  docNo: string;
  decision: 'APPROVED' | 'REJECTED' | 'AMENDED' | 'CANCELLED' | 'POSTED';
  actorName: string;
  note: string;
  atMs: number;
}
