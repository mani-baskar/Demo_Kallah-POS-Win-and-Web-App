export type AssetsSubModuleId =
  | 'overview'
  | 'register_custody'
  | 'maintenance_amc'
  | 'lifecycle_tco';

export type AssetRegisterCustodySection = 'register' | 'custody';
export type AssetMaintenanceAmcSection = 'work_orders' | 'warranty_amc';

export type AssetConditionState = 'WORKING' | 'ATTENTION' | 'OUT_OF_SERVICE' | 'RETIRED';

export interface AssetRecord {
  uid: string;
  assetCode: string;
  qrTag: string;
  name: string;
  category: 'Baking & Ovens' | 'Refrigeration' | 'POS & Printers' | 'Display & Counters' | 'Kitchen Prep';
  serialNo: string;
  locationZone: string;
  conditionState: AssetConditionState;
  purchaseDateLabel: string;
  usefulLifeMonths: number;
  ageMonths: number;
  purchaseCostPaise: number;
  salvageValuePaise: number;
  depreciationMethod: 'STRAIGHT_LINE' | 'WDV_15';
  purchaseRefNo: string;
  vendorName: string;
  custodianStaffName: string;
  custodianEmpCode: string;
  warrantyExpiryLabel: string;
  warrantyActive: boolean;
  amcContractNo?: string;
  amcProvider?: string;
  amcExpiryLabel?: string;
  amcVisitsTotal?: number;
  amcVisitsUsed?: number;
  amcAnnualFeePaise?: number;
  preventiveIntervalDays: number;
  nextServiceDueLabel: string;
  serviceOverdue: boolean;
  evidenceNote?: string;
  retirementNote?: string;
}

export interface MaintenanceWorkOrder {
  uid: string;
  woCode: string;
  assetUid: string;
  assetName: string;
  assetCode: string;
  kind: 'CORRECTIVE' | 'PREVENTIVE';
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  state: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED';
  faultSummary: string;
  assignedTechnician: string;
  isExternalVendor: boolean;
  reportedBy: string;
  reportedAtMs: number;
  completedAtMs?: number;
  downtimeHours: number;
  sparePartNote?: string;
  serviceChargePaise: number;
  expenseRecognized: boolean;
  coveredByWarrantyOrAmc: boolean;
  completionNote?: string;
}

export interface AssetCustodyLog {
  uid: string;
  assetUid: string;
  assetCode: string;
  assetName: string;
  action: 'ASSIGNED' | 'RELOCATED' | 'RETURNED' | 'MISSING_REPORTED' | 'TRANSFER_REQUESTED';
  fromHolder: string;
  toHolder: string;
  zone: string;
  conditionNote: string;
  actorName: string;
  eventMs: number;
}

export interface WarrantyClaimRecord {
  uid: string;
  claimNo: string;
  assetUid: string;
  assetName: string;
  providerName: string;
  issueSummary: string;
  state: 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  estimatedSavingsPaise: number;
  createdAtMs: number;
}

export interface AssetOperationalAlert {
  uid: string;
  assetCode: string;
  assetName: string;
  kind: 'SERVICE_DUE' | 'WARRANTY_EXPIRY' | 'AMC_RENEWAL' | 'OUT_OF_SERVICE' | 'REPEAT_FAULT';
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  message: string;
  state: 'ACTIVE' | 'ACKNOWLEDGED' | 'SNOOZED';
  snoozeUntilLabel?: string;
  updatedAtMs: number;
}

export interface AssetAuditEntry {
  uid: string;
  refCode: string;
  action: string;
  detail: string;
  actorName: string;
  eventMs: number;
}
