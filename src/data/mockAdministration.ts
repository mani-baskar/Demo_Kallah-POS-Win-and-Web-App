import {
  AdminActivityLog,
  AdminImportExportJob,
  BusinessSettingsConfig,
  EncryptedBackupSnapshot,
  RolePolicyRow,
  SyncQueueItem,
} from '../types/administration';

const now = Date.now();
const hr = 3600 * 1000;
const day = 24 * hr;

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettingsConfig = {
  gstDefaultRate: '5_BAKERY',
  taxInclusivePricing: true,
  currencyDisplay: 'INR_SYMBOL',
  financialYear: 'FY 2026–27 (01 Apr 2026 – 31 Mar 2027)',
  invoicePrefix: 'INV-AN-2026-',
  invoicePadDigits: 4,
  receiptTitle: 'PONMALAR BAKERY & FOODS · ANNA NAGAR EAST',
  receiptFooter: 'Freshly Baked Daily · FSSAI 12424002001894 · Thank you!',
  showGstinOnReceipt: true,
  showFssaiOnReceipt: true,
  billPrinterName: 'EPSON TM-T82III (USB-01 · Ready)',
  billPaperSize: '80MM_THERMAL',
  barcodePrinterName: 'TSC TE244 Thermal Label Printer (USB-02)',
  barcodeLabelSize: '50X25MM',
  sessionInactivityMins: 15,
  stepUpAuthForHighRisk: true,
};

export const INITIAL_ADMIN_JOBS: AdminImportExportJob[] = [
  {
    uid: 'job-01',
    jobCode: 'IMP-2026-019',
    kind: 'IMPORT',
    dataset: 'PRODUCTS',
    rowsProcessed: 48,
    duplicatesMatched: 4,
    state: 'COMMITTED',
    actorName: 'Senthil Nathan',
    eventMs: now - 3 * day,
    note: 'Festive Plum Cake & Savouries seasonal SKU catalog onboarding.',
  },
  {
    uid: 'job-02',
    jobCode: 'EXP-2026-044',
    kind: 'EXPORT',
    dataset: 'CUSTOMERS',
    rowsProcessed: 112,
    duplicatesMatched: 0,
    state: 'COMPLETED',
    actorName: 'Senthil Nathan',
    eventMs: now - 18 * hr,
    note: 'Branch-scoped GST B2B customer master CSV extraction.',
  },
];

export const INITIAL_BACKUPS: EncryptedBackupSnapshot[] = [
  {
    uid: 'bkp-01',
    snapshotCode: 'SQLC-AN-20261209-0700',
    sizeMb: 28.4,
    cipherSpec: 'SQLCipher AES-256-CBC · PBKDF2',
    integrityStatus: 'VERIFIED',
    retentionDays: 30,
    createdAtMs: now - 5 * hr,
    createdBy: 'Scheduled Daily Snapshot',
  },
  {
    uid: 'bkp-02',
    snapshotCode: 'SQLC-AN-20261208-2215',
    sizeMb: 27.9,
    cipherSpec: 'SQLCipher AES-256-CBC · PBKDF2',
    integrityStatus: 'VERIFIED',
    retentionDays: 30,
    createdAtMs: now - 19 * hr,
    createdBy: 'Senthil Nathan (Pre-EOD Close)',
  },
];

export const INITIAL_SYNC_QUEUE: SyncQueueItem[] = [
  {
    uid: 'syn-01',
    queueCode: 'BSYNC-8841',
    channel: 'BUSINESS_SYNC',
    moduleTitle: 'Sales & Billing',
    entityRef: 'INV-AN-2026-1042',
    state: 'PENDING',
    detail: 'Queued offline invoice batch (2 bills) awaiting next HTTPS push.',
    updatedAtMs: now - 12 * 60 * 1000,
  },
  {
    uid: 'syn-02',
    queueCode: 'BSYNC-8839',
    channel: 'BUSINESS_SYNC',
    moduleTitle: 'Inventory & Stock',
    entityRef: 'ADJ-2026-011',
    state: 'CONFLICT',
    detail: 'Staged stock count timestamp differs from HQ snapshot — route to Inventory to resolve.',
    updatedAtMs: now - 2 * hr,
  },
  {
    uid: 'syn-03',
    queueCode: 'SSYNC-301',
    channel: 'SYSTEM_SYNC',
    moduleTitle: 'System Catalog & License',
    entityRef: 'PLAN-PRO-BRCHN01',
    state: 'SYNCED',
    detail: 'Effective 15-module catalog, device roster, and plan quota verified.',
    updatedAtMs: now - 35 * 60 * 1000,
  },
];

export const ROLE_PERMISSION_MATRIX: RolePolicyRow[] = [
  {
    moduleKey: 'sales',
    moduleLabel: 'Sales & Billing',
    owner: 'View · Add · Void · Override',
    supervisor: 'View · Add · Void · Verify UPI',
    cashier: 'View · Add · Hold Bill',
    kitchen: 'No Access',
  },
  {
    moduleKey: 'inventory',
    moduleLabel: 'Inventory & Stock',
    owner: 'Full Access + Approve Adj',
    supervisor: 'Full Access + Approve Adj',
    cashier: 'View Stock Only',
    kitchen: 'View Prep SKUs',
  },
  {
    moduleKey: 'cash',
    moduleLabel: 'Cash Handling',
    owner: 'Full + Variance + EOD Lock',
    supervisor: 'Full + Variance + EOD Lock',
    cashier: 'Own Shift Open / Blind Close',
    kitchen: 'No Access',
  },
  {
    moduleKey: 'expenses',
    moduleLabel: 'Expenses',
    owner: 'Full + Budget + Recognize',
    supervisor: 'Full + Approve + Recognize',
    cashier: 'Submit Claim Only',
    kitchen: 'No Access',
  },
  {
    moduleKey: 'employees',
    moduleLabel: 'Employees & Payroll',
    owner: 'Full + Payroll Lock + F&F',
    supervisor: 'Full + Attendance + Payroll',
    cashier: 'Own Punch & Leave Apply',
    kitchen: 'Own QR/PIN Punch Only',
  },
  {
    moduleKey: 'administration',
    moduleLabel: 'Administration',
    owner: 'Full Policy + License + Backup',
    supervisor: 'Data Import + Printers + Sync',
    cashier: 'Blocked (Permission Denied)',
    kitchen: 'Blocked (Permission Denied)',
  },
];

export const INITIAL_ADMIN_LOGS: AdminActivityLog[] = [
  {
    uid: 'alog-01',
    category: 'BACKUP',
    action: 'ENCRYPTED_BACKUP_VERIFIED',
    maskedDetail: 'Snapshot SQLC-AN-20261209-0700 passed SQLCipher PRAGMA integrity_check (28.4 MB).',
    actorName: 'System',
    eventMs: now - 5 * hr,
  },
  {
    uid: 'alog-02',
    category: 'SETTINGS',
    action: 'PRINTER_TEST_PASSED',
    maskedDetail: '80mm thermal test slip printed on EPSON TM-T82III (USB-01).',
    actorName: 'Senthil Nathan',
    eventMs: now - 9 * hr,
  },
  {
    uid: 'alog-03',
    category: 'SECURITY',
    action: 'INACTIVITY_LOCK_POLICY',
    maskedDetail: 'Session idle timeout verified at 15 minutes with Step-Up Auth enabled.',
    actorName: 'Senthil Nathan',
    eventMs: now - 2 * day,
  },
];

export const V2_ONBOARDING_SHEETS = [
  '01_Branch_Meta',
  '02_Categories_Units',
  '03_Products_Pricing',
  '04_Opening_Stock',
  '05_Customers_Groups',
  '06_Suppliers_Terms',
  '07_Staff_Shifts',
  '08_Expense_Categories',
  '09_Assets_Register',
];
