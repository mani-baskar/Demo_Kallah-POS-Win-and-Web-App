export type ExpensesSubModuleId =
  | 'overview'
  | 'entry_claims'
  | 'recurring_bills'
  | 'approvals_budgets';

export type ExpenseEntryClaimsSection = 'expenses' | 'claims' | 'import';
export type ExpenseRecurringBillsSection = 'recurring' | 'bills';
export type ExpenseApprovalsBudgetsSection = 'approvals' | 'budgets' | 'audit';

export type ExpenseOwnershipKind =
  | 'BRANCH_OPERATING'
  | 'SHARED_OVERHEAD'
  | 'CAPITAL_ASSET'
  | 'PAYROLL_OBLIGATION';

export type ExpenseState =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'RECOGNIZED'
  | 'REJECTED';

export interface ExpenseRecord {
  uid: string;
  voucherNo: string;
  category: string;
  title: string;
  vendorName: string;
  ownership: ExpenseOwnershipKind;
  amountPaise: number;
  taxPaise: number;
  paymentMode: 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CREDIT_BILL';
  state: ExpenseState;
  receiptFileName?: string;
  sourceCostLink?: string;
  note: string;
  incurredAtMs: number;
  createdBy: string;
  reviewedBy?: string;
  reviewNote?: string;
  recognizedAtMs?: number;
  cashPaidRef?: string;
}

export interface RecurringExpenseSchedule {
  uid: string;
  scheduleCode: string;
  title: string;
  category: string;
  vendorName: string;
  ownership: ExpenseOwnershipKind;
  amountPaise: number;
  cadence: 'WEEKLY' | 'MONTHLY' | 'QUARTERLY';
  dueDayOfMonth: number;
  nextDueLabel: string;
  lastGeneratedCycle?: string;
  isActive: boolean;
}

export interface UtilityVendorBill {
  uid: string;
  billNo: string;
  category: string;
  vendorName: string;
  dueDateLabel: string;
  chargePaise: number;
  state: 'UNPAID' | 'PAYMENT_REQUESTED' | 'OVERDUE' | 'PAID';
  paymentMode?: 'CASH' | 'UPI' | 'BANK_TRANSFER';
  settlementRef?: string;
  note: string;
  createdAtMs: number;
  settledAtMs?: number;
}

export interface StaffReimbursementClaim {
  uid: string;
  claimNo: string;
  staffUid: string;
  staffName: string;
  category: string;
  purpose: string;
  amountPaise: number;
  receiptRef: string;
  state: 'SUBMITTED' | 'APPROVED' | 'RECOGNIZED' | 'REJECTED';
  submittedAtMs: number;
  reviewedBy?: string;
  recognizedExpenseVoucher?: string;
}

export interface ExpenseCategoryBudget {
  uid: string;
  category: string;
  monthlyLimitPaise: number;
  alertThresholdPct: number;
  updatedBy: string;
  updatedAtMs: number;
}

export interface ExpenseAuditEntry {
  uid: string;
  action: string;
  refCode: string;
  detail: string;
  actorName: string;
  eventMs: number;
}
