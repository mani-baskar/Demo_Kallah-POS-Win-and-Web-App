export type SupplierSubModuleId =
  | 'overview'
  | 'directory_catalog'
  | 'sourcing_orders'
  | 'payables_performance';

export type DirectoryCatalogSection = 'directory' | 'catalog';
export type SourcingOrdersSection = 'quotes' | 'coordination';
export type PayablesPerformanceSection = 'payables' | 'performance';

export interface SupplierProfile {
  partyUid: string;
  partyId: number;
  name: string;
  phone: string;
  taxNumber: string; // GSTIN
  address: string;
  category: string;
  isActive: boolean; // Branch eligible sourcing status
  joinedAtMs: number;
  lastOrderMs: number;
  totalOrdersCount: number;
  ytdPurchasePaise: number;
}

export interface SupplierTerms {
  partyUid: string;
  paymentTerms: string;
  creditLimitPaise: number;
  returnPolicy: string;
  updatedAtMs: number;
  updatedBy: string;
}

export interface RawMaterialProduct {
  productUid: string;
  sku: string;
  name: string;
  unitLabel: string; // e.g. '50 kg Bag', '20 kg Carton'
  category: string;
}

export interface SupplierCatalogOffer {
  recordUid: string;
  supplierUid: string;
  productUid: string;
  unitPricePaise: number;
  estFreightPaise: number;
  estTaxPaise: number;
  moq: number;
  leadDays: number;
  state: 'ACTIVE' | 'INACTIVE';
  validFromMs: number;
  updatedBy: string;
}

export type InboundProposalState = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface InboundCatalogProposal {
  recordUid: string;
  documentNo: string;
  supplierUid: string;
  productUid: string;
  proposedRatePaise: number;
  estFreightPaise: number;
  estTaxPaise: number;
  moq: number;
  leadDays: number;
  proposalNote: string;
  state: InboundProposalState;
  createdAtMs: number;
  reviewedAtMs?: number;
  reviewedBy?: string;
  reviewNote?: string;
}

export interface RfqRecord {
  recordUid: string;
  documentNo: string;
  productUid: string;
  requiredQty: number;
  notes: string;
  state: 'OPEN' | 'CLOSED';
  createdAtMs: number;
  createdBy: string;
}

export interface SelectedOfferRecord {
  recordUid: string;
  documentNo: string;
  offerUid: string;
  supplierUid: string;
  productUid: string;
  landedCostPaise: number;
  moq: number;
  leadDays: number;
  decisionNote: string;
  selectedAtMs: number;
  selectedBy: string;
}

export type CoordinationState =
  | 'REQUESTED'
  | 'ACKNOWLEDGED'
  | 'COMMITTED'
  | 'DISPATCHED';

export interface PurchaseCoordination {
  recordUid: string;
  documentNo: string; // e.g., PO-2026-412
  supplierUid: string;
  requestNote: string;
  state: CoordinationState;
  requestedAtMs: number;
  ackRef?: string;
  acknowledgedAtMs?: number;
  promisedDeliveryMs?: number;
  commitmentNote?: string;
  committedAtMs?: number;
  dispatchRef?: string; // LR / Docket Ref
  carrier?: string; // Vehicle / Courier
  dispatchedAtMs?: number;
  actorName: string;
}

export type PayableState = 'OPEN' | 'PARTIAL' | 'OVERDUE';

export interface SupplierPayable {
  recordUid: string;
  documentNo: string; // Supplier Bill / Invoice No
  supplierUid: string;
  originalPaise: number;
  outstandingPaise: number;
  issuedMs: number;
  dueMs: number;
  state: PayableState;
  poRef?: string;
}

export interface SupplierQualityScore {
  recordUid: string;
  supplierUid: string;
  rating: 1 | 2 | 3 | 4 | 5;
  onTimeDelivery: boolean;
  remarks: string;
  eventMs: number;
  actorName: string;
}

export interface SupplierConnection {
  recordUid: string;
  documentNo: string;
  supplierUid: string;
  connectHandle: string; // B2B Connect ID or Phone
  note: string;
  state: 'CONNECTED' | 'PENDING';
  connectedAtMs: number;
  actorName: string;
}

export type ShipmentProposalState = 'PROPOSED' | 'ACCEPTED' | 'REJECTED';

export interface ShipmentProposal {
  recordUid: string;
  documentNo: string;
  supplierUid: string;
  details: string;
  state: ShipmentProposalState;
  proposedAtMs: number;
  decisionNote?: string;
  decidedAtMs?: number;
  decidedBy?: string;
}

export interface SupplierTrendPoint {
  week: string;
  spendRupees: number;
  onTimePct: number;
  orders: number;
}
