export type AdministrationSubModuleId =
  | 'overview'
  | 'data_backup_sync'
  | 'access_license'
  | 'business_settings';

export type AdminDataSyncSection = 'data_mgmt' | 'backup_sync';
export type AdminAccessLicenseSection = 'access_security' | 'license_devices';

export type OnboardingDatasetKind =
  | 'CUSTOMERS'
  | 'PRODUCTS'
  | 'SUPPLIERS'
  | 'OPENING_STOCK'
  | 'EXPENSES'
  | 'STAFF';

export interface AdminImportExportJob {
  uid: string;
  jobCode: string;
  kind: 'IMPORT' | 'EXPORT';
  dataset: OnboardingDatasetKind;
  rowsProcessed: number;
  duplicatesMatched: number;
  state: 'COMMITTED' | 'ROLLED_BACK' | 'COMPLETED';
  actorName: string;
  eventMs: number;
  note: string;
}

export interface EncryptedBackupSnapshot {
  uid: string;
  snapshotCode: string;
  sizeMb: number;
  cipherSpec: string;
  integrityStatus: 'VERIFIED' | 'PENDING_CHECK';
  retentionDays: number;
  createdAtMs: number;
  createdBy: string;
}

export interface SyncQueueItem {
  uid: string;
  queueCode: string;
  channel: 'BUSINESS_SYNC' | 'SYSTEM_SYNC';
  moduleTitle: string;
  entityRef: string;
  state: 'SYNCED' | 'PENDING' | 'CONFLICT';
  detail: string;
  updatedAtMs: number;
}

export interface RolePolicyRow {
  moduleKey: string;
  moduleLabel: string;
  owner: string;
  supervisor: string;
  cashier: string;
  kitchen: string;
}

export interface BusinessSettingsConfig {
  gstDefaultRate: '5_BAKERY' | '12_PACKAGED' | '18_BEVERAGE';
  taxInclusivePricing: boolean;
  currencyDisplay: 'INR_SYMBOL' | 'INR_CODE';
  financialYear: string;
  invoicePrefix: string;
  invoicePadDigits: number;
  receiptTitle: string;
  receiptFooter: string;
  showGstinOnReceipt: boolean;
  showFssaiOnReceipt: boolean;
  billPrinterName: string;
  billPaperSize: '80MM_THERMAL' | '58MM_THERMAL' | 'A4_LASER';
  barcodePrinterName: string;
  barcodeLabelSize: '50X25MM' | '38X25MM' | '40X30MM';
  sessionInactivityMins: number;
  stepUpAuthForHighRisk: boolean;
}

export interface AdminActivityLog {
  uid: string;
  category: 'SECURITY' | 'DATA' | 'BACKUP' | 'SETTINGS' | 'LICENSE' | 'SYSTEM';
  action: string;
  maskedDetail: string;
  actorName: string;
  eventMs: number;
}
