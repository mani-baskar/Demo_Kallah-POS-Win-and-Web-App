export type ReportsSubModuleId =
  | 'overview_sales'
  | 'inventory_purchase'
  | 'financial_tax'
  | 'people_trends_studio';

export type PeopleStudioSection = 'people_orders' | 'custom_studio';

export type ReportDatasetKey =
  | 'SALES_INVOICES'
  | 'INVENTORY_SKUS'
  | 'EXPENSES_LEDGER'
  | 'CASH_BOOK'
  | 'CUSTOMERS_MASTER'
  | 'STAFF_PAYROLL';

export interface SavedCustomReport {
  uid: string;
  code: string;
  name: string;
  dataset: ReportDatasetKey;
  groupBy: string;
  metric: 'COUNT' | 'SUM_AMOUNT' | 'AVG_AMOUNT';
  scheduleCadence: 'MANUAL' | 'DAILY_EOD' | 'WEEKLY_MON';
  createdBy: string;
  createdAtMs: number;
}

export interface ReportRunAudit {
  uid: string;
  reportTitle: string;
  format: 'VIEW' | 'CSV' | 'PRINT_PDF';
  rowCount: number;
  privacyMasked: boolean;
  actorName: string;
  eventMs: number;
}
