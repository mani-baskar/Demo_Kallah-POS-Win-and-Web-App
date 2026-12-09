export type InventorySubModuleId =
  | 'overview'
  | 'products_categories'
  | 'balance_count'
  | 'ledger_reorder';

export type ProductsCategoriesSection = 'products' | 'categories_units';
export type BalanceCountSection = 'balance' | 'count_adjust';
export type LedgerReorderSection = 'ledger' | 'reorder';

export interface InventoryCategory {
  uid: string;
  code: string;
  name: string;
  description: string;
  socialCaption: string;
  isActive: boolean;
}

export interface InventoryUnit {
  uid: string;
  code: string; // e.g., PCS, KG, BOX, PKT
  name: string;
  allowDecimals: boolean;
}

export interface UnitConversion {
  uid: string;
  fromUnitCode: string;
  toUnitCode: string;
  factor: number; // 1 fromUnit = factor toUnit
  note: string;
}

export interface InventoryProduct {
  uid: string;
  sku: string;
  barcode: string;
  name: string;
  categoryUid: string;
  unitCode: string;
  sellingPricePaise: number;
  costPricePaise: number;
  gstPct: number;
  onHandQty: number;
  reorderThreshold: number;
  reorderTargetQty: number;
  socialCaption: string;
  isActive: boolean;
  updatedAtMs: number;
}

export type ReservationState = 'ACTIVE' | 'FULFILLED' | 'RELEASED';

export interface StockReservation {
  uid: string;
  documentNo: string;
  productUid: string;
  qty: number;
  purpose: 'PRE_ORDER' | 'TRANSFER' | 'CORPORATE_HOLD';
  note: string;
  state: ReservationState;
  createdAtMs: number;
  actorName: string;
}

export type AdjustmentReviewState = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface StagedAdjustment {
  uid: string;
  documentNo: string;
  productUid: string;
  systemQty: number;
  countedQty: number;
  deltaQty: number;
  reason: string;
  submittedBy: string;
  submittedAtMs: number;
  state: AdjustmentReviewState;
  reviewedBy?: string;
  reviewedAtMs?: number;
  reviewNote?: string;
}

export type StockMovementKind =
  | 'SALE_POST'
  | 'PURCHASE_RECEIPT'
  | 'SALE_RETURN'
  | 'PURCHASE_RETURN'
  | 'TRANSFER_OUT'
  | 'TRANSFER_IN'
  | 'ADJUSTMENT';

export interface StockLedgerEntry {
  uid: string;
  idempotencyKey: string;
  documentNo: string;
  sourceModule: string;
  kind: StockMovementKind;
  productUid: string;
  qtyDelta: number;
  balanceAfter: number;
  note: string;
  actorName: string;
  eventMs: number;
}

export interface StockPolicy {
  allowNegativeOnSale: boolean;
  requireSupervisorAboveVariance: number;
  defaultLeadDays: number;
  updatedBy: string;
  updatedAtMs: number;
}
