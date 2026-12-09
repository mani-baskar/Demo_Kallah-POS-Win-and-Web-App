export type EmployeesSubModuleId =
  | 'overview'
  | 'directory_attendance'
  | 'payroll_incentives'
  | 'documents_offboarding';

export type DirectoryAttendanceSection = 'directory' | 'attendance' | 'leave';
export type PayrollIncentivesSection = 'payroll' | 'incentives';
export type DocumentsOffboardingSection = 'documents' | 'offboarding';

export interface StaffProfile {
  uid: string;
  empCode: string;
  fullName: string;
  roleTitle: string;
  roleBadge: 'SUPERVISOR' | 'CASHIER' | 'BAKER' | 'CHEF' | 'FLOOR' | 'DELIVERY';
  phone: string;
  shiftSlot: string;
  pinCode: string; // 4-digit QR/PIN attendance code
  joinedDateLabel: string;
  employmentState: 'ACTIVE' | 'ON_NOTICE' | 'INACTIVE';
  baseSalaryPaise: number;
  hraPaise: number;
  shiftAllowancePaise: number;
  pfDeductionPaise: number;
  emergencyContact: string;
}

export interface AttendancePunch {
  uid: string;
  staffUid: string;
  staffName: string;
  kind: 'CLOCK_IN' | 'CLOCK_OUT';
  method: 'DESKTOP' | 'QR_PIN';
  isLate: boolean;
  workedMinutesOnClose?: number;
  note: string;
  eventMs: number;
}

export interface LeaveAccrual {
  uid: string;
  staffUid: string;
  daysDelta: number;
  reason: string;
  eventMs: number;
  actorName: string;
}

export interface LeaveRequest {
  uid: string;
  leaveCode: string;
  staffUid: string;
  staffName: string;
  leaveType: 'CASUAL' | 'SICK' | 'UNPAID';
  days: number;
  dateRangeLabel: string;
  reason: string;
  state: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAtMs: number;
  reviewedBy?: string;
}

export interface PayrollLine {
  uid: string;
  payrollCode: string;
  periodLabel: string;
  staffUid: string;
  staffName: string;
  workedDays: number;
  unpaidLeaveDays: number;
  baseGrossPaise: number;
  incentivesPaise: number;
  advanceRecoveryPaise: number;
  statutoryDeductionPaise: number;
  netPayPaise: number;
  state: 'DRAFT' | 'FINALIZED' | 'PAID';
  paymentMode?: 'BANK_TRANSFER' | 'CASH' | 'UPI';
  paymentRef?: string;
  finalizedBy?: string;
  paidAtMs?: number;
}

export interface SalaryAdvance {
  uid: string;
  advanceCode: string;
  staffUid: string;
  staffName: string;
  amountPaise: number;
  reason: string;
  state: 'REQUESTED' | 'APPROVED_DISBURSED' | 'RECOVERED';
  createdAtMs: number;
  approvedBy?: string;
}

export interface CommissionRecord {
  uid: string;
  commCode: string;
  staffUid: string;
  staffName: string;
  sourceBillNo: string;
  saleAmountPaise: number;
  commissionPaise: number;
  kind: 'SALE_COMMISSION' | 'BONUS' | 'RETURN_CLAWBACK';
  attributionState: 'PENDING_REVIEW' | 'APPROVED' | 'DISPUTED';
  note: string;
  eventMs: number;
}

export interface SalesTargetRecord {
  uid: string;
  staffUid: string;
  staffName: string;
  periodLabel: string;
  targetPaise: number;
  achievedPaise: number;
  bonusOnHitPaise: number;
}

export interface StaffDocument {
  uid: string;
  staffUid: string;
  staffName: string;
  docType: 'AADHAAR_KYC' | 'FSSAI_CERT' | 'BANK_PASSBOOK' | 'OFFER_LETTER' | 'POLICE_VERIFICATION';
  fileName: string;
  verified: boolean;
  uploadedAtMs: number;
}

export interface OffboardingTask {
  uid: string;
  staffUid: string;
  staffName: string;
  ownerModule: 'Administration' | 'Cash Handling' | 'Assets & Maintenance' | 'Branches';
  taskTitle: string;
  cleared: boolean;
  clearedBy?: string;
  clearedAtMs?: number;
}

export interface FullFinalSettlement {
  uid: string;
  settlementCode: string;
  staffUid: string;
  staffName: string;
  proRataSalaryPaise: number;
  leaveEncashmentPaise: number;
  pendingIncentivesPaise: number;
  advanceDeductionPaise: number;
  netPayablePaise: number;
  state: 'CALCULATED' | 'SETTLED';
  createdAtMs: number;
  actorName: string;
}

export interface EmploymentTimelineEvent {
  uid: string;
  staffUid: string;
  title: string;
  detail: string;
  eventMs: number;
}
