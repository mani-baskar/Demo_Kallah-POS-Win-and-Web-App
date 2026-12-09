export type CashSubModuleId =
  | 'overview'
  | 'register_shifts'
  | 'payments_transfers'
  | 'cash_book';

export type RegisterShiftsSection = 'register' | 'shifts' | 'reconciliation';
export type PaymentsTransfersSection = 'payments' | 'transfers';

export interface CashDrawer {
  uid: string;
  code: string;
  name: string;
  terminalLabel: string;
  assignedCashierUid: string;
  assignedCashierName: string;
  cashLimitPaise: number;
  isActive: boolean;
  note: string;
}

export interface DenominationCount {
  n500: number;
  n200: number;
  n100: number;
  n50: number;
  n20: number;
  n10: number;
  coinsRupees: number;
}

export interface RegisterSession {
  uid: string;
  sessionCode: string;
  drawerUid: string;
  drawerName: string;
  cashierUid: string;
  cashierName: string;
  openingFloatPaise: number;
  expectedClosePaise: number;
  countedClosePaise: number | null;
  variancePaise: number | null;
  state: 'OPEN' | 'PENDING_VARIANCE_APPROVAL' | 'CLOSED';
  blindClosed: boolean;
  openedAtMs: number;
  closedAtMs?: number;
  closingNote?: string;
  varianceApprovedBy?: string;
  varianceDecisionNote?: string;
  denominations?: DenominationCount;
}

export type CashEntryType =
  | 'OPENING_FLOAT'
  | 'MANUAL_CASH_IN'
  | 'PETTY_CASH_OUT'
  | 'SALE_COLLECTION'
  | 'SUPPLIER_PAYMENT'
  | 'EXPENSE_PAYMENT'
  | 'SALARY_PAYMENT'
  | 'REFUND_PAYOUT'
  | 'CUSTOMER_ADVANCE'
  | 'SAFE_DROP'
  | 'BANK_DEPOSIT'
  | 'INTERBRANCH_HANDOFF';

export interface CashLedgerEntry {
  uid: string;
  voucherNo: string;
  sessionUid: string;
  drawerUid: string;
  drawerName: string;
  type: CashEntryType;
  direction: 'IN' | 'OUT';
  amountPaise: number;
  counterparty: string;
  sourceModule?: 'sales' | 'suppliers' | 'expenses' | 'employees' | 'returns' | 'customers' | 'cash';
  sourceRef?: string;
  note: string;
  actorName: string;
  eventMs: number;
}

export interface ShiftHandoverRecord {
  uid: string;
  handoverCode: string;
  drawerUid: string;
  drawerName: string;
  fromCashierName: string;
  toCashierName: string;
  expectedPaise: number;
  countedPaise: number;
  state: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EMERGENCY_REASSIGNED';
  note: string;
  createdAtMs: number;
  resolvedAtMs?: number;
  resolvedBy?: string;
}

export type CashTransferKind =
  | 'DRAWER_TO_MANAGER'
  | 'BANK_DEPOSIT'
  | 'INTERBRANCH_HANDOFF';

export interface CashTransferRecord {
  uid: string;
  transferCode: string;
  kind: CashTransferKind;
  drawerUid: string;
  drawerName: string;
  amountPaise: number;
  destination: string;
  referenceNo: string;
  state: 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'SETTLED_VERIFIED';
  requestedBy: string;
  requestedAtMs: number;
  approvedBy?: string;
  approvedAtMs?: number;
  bankSettlementRef?: string;
  verifiedAtMs?: number;
  note: string;
}

export interface CashAuditEntry {
  uid: string;
  action: string;
  refCode: string;
  detail: string;
  actorName: string;
  eventMs: number;
}
