import {
  BarChart3,
  Briefcase,
  LayoutDashboard,
  Package,
  Receipt,
  RotateCcw,
  Settings2,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
  Users,
  UtensilsCrossed,
  Wallet,
  Wrench,
} from 'lucide-react';

export type PosModuleId =
  | 'dashboard'
  | 'inventory'
  | 'sales'
  | 'orders'
  | 'purchase'
  | 'returns'
  | 'cash'
  | 'expenses'
  | 'customers'
  | 'suppliers'
  | 'employees'
  | 'branches'
  | 'assets'
  | 'administration'
  | 'reports';

export type ModuleGroupId =
  | 'YOUR SHOP'
  | 'DAILY OPERATIONS'
  | 'PEOPLE & PARTNERS'
  | 'BUSINESS MANAGEMENT';

export interface ModuleDefinition {
  id: PosModuleId;
  order: number;
  title: string;
  shortTitle: string;
  group: ModuleGroupId;
  description: string;
  icon: typeof LayoutDashboard;
  isBuilt: boolean;
  plannedSubModules: { label: string; caption: string }[];
}

export const MODULE_GROUPS: { id: ModuleGroupId; label: string }[] = [
  { id: 'YOUR SHOP', label: 'Your Shop' },
  { id: 'DAILY OPERATIONS', label: 'Daily Operations' },
  { id: 'PEOPLE & PARTNERS', label: 'People & Partners' },
  { id: 'BUSINESS MANAGEMENT', label: 'Business Management' },
];

export const KALLAH_MODULES: ModuleDefinition[] = [
  // YOUR SHOP
  {
    id: 'dashboard',
    order: 1,
    title: 'Dashboard',
    shortTitle: 'Dashboard',
    group: 'YOUR SHOP',
    description: 'Executive branch pulse, KPI drilldowns, privacy guard, profit preview, and quick launch.',
    icon: LayoutDashboard,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'KPIs · Attention · Trend' },
      { label: 'Profit & Payments', caption: 'Margins · Mix · Privacy' },
      { label: 'Quick Access', caption: 'Launch Pad · Shortcuts' },
    ],
  },
  {
    id: 'inventory',
    order: 2,
    title: 'Inventory & Stock',
    shortTitle: 'Inventory',
    group: 'YOUR SHOP',
    description: 'SKUs, categories & unit conversions, stock counts, reservations, idempotent ledger, and reorders.',
    icon: Package,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'Valuation · Negative · Policy' },
      { label: 'Products & Categories', caption: 'SKUs · Units · Conversions' },
      { label: 'Stock Balance & Count', caption: 'Reservations · Staged Review' },
      { label: 'Ledger & Reorder', caption: '6 Movements · Replenish' },
    ],
  },
  {
    id: 'sales',
    order: 3,
    title: 'Sales & Billing',
    shortTitle: 'Sales',
    group: 'YOUR SHOP',
    description: 'Fast POS checkout, quotations & proforma, held & recurring bills, payment verification, and bulk import.',
    icon: ShoppingCart,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'Period Totals · Tenders' },
      { label: 'POS Counter Billing', caption: 'Register · Cash · UPI · Credit' },
      { label: 'Quotations & Recurring', caption: 'Proforma · Held · Schedules' },
      { label: 'History, Payments & Import', caption: 'Snapshots · Verify · CSV' },
    ],
  },
  {
    id: 'orders',
    order: 4,
    title: 'Orders & Tables',
    shortTitle: 'Orders',
    group: 'YOUR SHOP',
    description: 'Dine-in floor plan, reservations, Kitchen KOT tickets, table transfers, merges, and Sales billing handoffs.',
    icon: UtensilsCrossed,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'Open Orders · Tables · KOT' },
      { label: 'New & Live Orders', caption: 'Board · Transfer · Merge' },
      { label: 'Tables & Kitchen KOT', caption: 'Floor · Bookings · Stations' },
      { label: 'Order History', caption: 'Timeline · Customer · Trace' },
    ],
  },

  // DAILY OPERATIONS
  {
    id: 'purchase',
    order: 5,
    title: 'Purchase',
    shortTitle: 'Purchase',
    group: 'DAILY OPERATIONS',
    description: 'Purchase requests, supplier POs, partial/full GRN stock receipts, landed-cost invoices, and approval audits.',
    icon: ShoppingBag,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'Open POs · GRNs · Exceptions' },
      { label: 'Planning & POs', caption: 'PR Approvals · Amend · Cancel' },
      { label: 'Receiving & Invoices', caption: 'GRN Stock · Landed Cost' },
      { label: 'Purchase History', caption: 'Approvals · Audit CSV' },
    ],
  },
  {
    id: 'returns',
    order: 6,
    title: 'Returns & Refunds',
    shortTitle: 'Returns',
    group: 'DAILY OPERATIONS',
    description: 'Invoice-linked returns, credit notes, cash/UPI/store-credit refunds, product exchanges, stock QC, and vendor returns.',
    icon: RotateCcw,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'Today Cases · Refunds · QC' },
      { label: 'Sales Returns & Refunds', caption: 'Lookup · CN · Payouts' },
      { label: 'Exchanges & Damaged', caption: 'Swaps · Restock · Vendor' },
      { label: 'Approvals & History', caption: 'Disputes · Audit · Reprint' },
    ],
  },
  {
    id: 'cash',
    order: 7,
    title: 'Cash Handling',
    shortTitle: 'Cash',
    group: 'DAILY OPERATIONS',
    description: 'Multiple drawers, blind denomination closing, shift handovers, safe/bank drops, and daily cash book.',
    icon: Wallet,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'Balances · Limit Alert · Queue' },
      { label: 'Register, Shifts & Variance', caption: 'Drawers · Handover · Blind Close' },
      { label: 'Cash Ops & Transfers', caption: '8 Flows · Safe · Bank Deposit' },
      { label: 'Cash Book & Audit', caption: 'Ledger · Statements · CSV' },
    ],
  },
  {
    id: 'expenses',
    order: 8,
    title: 'Expenses',
    shortTitle: 'Expenses',
    group: 'DAILY OPERATIONS',
    description: 'Operating vouchers, receipts, staff reimbursements, recurring schedules, utility bills due, and budgets.',
    icon: Receipt,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'Burn · Bills Due · Budgets' },
      { label: 'Entry & Reimbursements', caption: 'Vouchers · Claims · CSV Import' },
      { label: 'Recurring & Bills Due', caption: 'Schedules · Utilities · Settle' },
      { label: 'Approvals, Budgets & Audit', caption: 'Controls · Variance · CSV' },
    ],
  },

  // PEOPLE & PARTNERS
  {
    id: 'customers',
    order: 9,
    title: 'Customers',
    shortTitle: 'Customers',
    group: 'PEOPLE & PARTNERS',
    description: 'Customer 360°, segments & groups, loyalty points, credit receivables, and feedback.',
    icon: Users,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'KPIs · Trends · Alerts' },
      { label: 'Customers & Groups', caption: 'Directory · 360° · Segments' },
      { label: 'Loyalty & Credit', caption: 'Points · Offers · Receivables' },
      { label: 'Engagement & Feedback', caption: 'WhatsApp · Consent · Reviews' },
    ],
  },
  {
    id: 'suppliers',
    order: 10,
    title: 'Suppliers',
    shortTitle: 'Suppliers',
    group: 'PEOPLE & PARTNERS',
    description: 'Vendor directory, catalog offers, landed-cost RFQs, PO coordination, and payables.',
    icon: Truck,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'KPIs · Spend · Review Queue' },
      { label: 'Directory & Catalog', caption: 'Vendors · Terms · Offers' },
      { label: 'Sourcing & Orders', caption: 'RFQs · Landed Cost · POs' },
      { label: 'Payables & Performance', caption: 'Dues · B2B · Quality' },
    ],
  },
  {
    id: 'employees',
    order: 11,
    title: 'Employees',
    shortTitle: 'Employees',
    group: 'PEOPLE & PARTNERS',
    description: 'Staff roster, QR/PIN attendance, leave balances, payroll lock & advances, incentives, and offboarding.',
    icon: Briefcase,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'On Duty · Leaves · Payroll' },
      { label: 'Directory, Attendance & Leave', caption: 'Profiles · QR/PIN · Balances' },
      { label: 'Payroll & Incentives', caption: 'Lock · Advances · Targets' },
      { label: 'Documents & Offboarding', caption: 'KYC · Clearances · F&F' },
    ],
  },

  // BUSINESS MANAGEMENT
  {
    id: 'branches',
    order: 12,
    title: 'Branches',
    shortTitle: 'Branches',
    group: 'BUSINESS MANAGEMENT',
    description: 'Active-branch identity, device quota, staff allocation, operating config, and inter-branch stock transfers.',
    icon: Store,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview', caption: 'Readiness · KPIs · Notices' },
      { label: 'Branch, Devices & Staff', caption: 'Profile · Quota · Roster' },
      { label: 'Config & Stock Transfers', caption: 'Policies · Dispatch · Receipt' },
      { label: 'Performance & Audit', caption: 'Privacy Guard · Audit Trail' },
    ],
  },
  {
    id: 'assets',
    order: 13,
    title: 'Assets & Maintenance',
    shortTitle: 'Assets',
    group: 'BUSINESS MANAGEMENT',
    description: 'Equipment QR register, staff custody, fault work orders, AMC/warranty coverage, and TCO lifecycle.',
    icon: Wrench,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview & Alerts', caption: 'Health · Overdue · IST Alerts' },
      { label: 'Asset Register & Custody', caption: 'QR Tags · Handover · Clearance' },
      { label: 'Maintenance & AMC', caption: 'Work Orders · Warranty · Cost' },
      { label: 'Lifecycle & TCO', caption: 'Depreciation · Replace · Retire' },
    ],
  },
  {
    id: 'administration',
    order: 14,
    title: 'Administration',
    shortTitle: 'Admin',
    group: 'BUSINESS MANAGEMENT',
    description: 'Onboarding CSV import/export, SQLCipher backups, sync queue, RBAC policy, license slots, and printers.',
    icon: Settings2,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Overview & Health', caption: 'Catalog · Sync · Diagnostics' },
      { label: 'Data, Backup & Sync', caption: 'CSV Import · SQLCipher · Queue' },
      { label: 'Access & License', caption: 'RBAC · Lock · Device Slots' },
      { label: 'Business & Printers', caption: 'GST · Receipt · Thermal/Barcode' },
    ],
  },
  {
    id: 'reports',
    order: 15,
    title: 'Reports & Analytics',
    shortTitle: 'Reports',
    group: 'BUSINESS MANAGEMENT',
    description: 'Live Branch P&L, GST register, inventory ageing, supplier reliability, 7-day forecast, and Custom Studio.',
    icon: BarChart3,
    isBuilt: true,
    plannedSubModules: [
      { label: 'Catalog, Sales & Profit', caption: 'Margins · Bridge · Tenders' },
      { label: 'Inventory & Procurement', caption: 'Ageing · Valuation · Vendors' },
      { label: 'Financial P&L & GST', caption: 'OPEX · AR/AP · Tax Register' },
      { label: 'People, Trends & Studio', caption: 'CLV · Forecast · Pivot Builder' },
    ],
  },
];

export const DEFAULT_PINNED_MODULES: PosModuleId[] = [
  'dashboard',
  'sales',
  'inventory',
  'purchase',
  'customers',
  'suppliers',
  'reports',
];

export function getModuleById(id: PosModuleId): ModuleDefinition {
  return KALLAH_MODULES.find((m) => m.id === id) || KALLAH_MODULES[8];
}
