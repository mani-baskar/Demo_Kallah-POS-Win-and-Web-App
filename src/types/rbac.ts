import { PosModuleId } from '../data/moduleRegistry';

export type UserRoleId = 'OWNER' | 'SUPERVISOR' | 'CASHIER' | 'KITCHEN';

export type DeviceViewportMode = 'auto' | 'desktop' | 'tablet' | 'mobile';
export type EffectiveDeviceClass = 'desktop' | 'tablet' | 'mobile';

export type FeaturePermissionId =
  | 'viewProfitAndMargins'
  | 'createEditRecords'
  | 'approveRefundsAndVoids'
  | 'manageCashVarianceAndEod'
  | 'managePayrollAndExpenses'
  | 'exportAndReports'
  | 'customizeQuickAccess'
  | 'manageRbacPolicy';

export interface UserRoleProfile {
  id: UserRoleId;
  label: string;
  shortLabel: string;
  userName: string;
  empCode: string;
  title: string;
  scopeSummary: string;
}

export interface FeaturePermissionMeta {
  id: FeaturePermissionId;
  label: string;
  description: string;
  apiKey: string;
}

export interface RoleAccessPolicy {
  modules: Record<PosModuleId, boolean>;
  features: Record<FeaturePermissionId, boolean>;
}

export type RbacPolicyMatrix = Record<UserRoleId, RoleAccessPolicy>;

export const USER_ROLE_PROFILES: UserRoleProfile[] = [
  {
    id: 'OWNER',
    label: 'Owner',
    shortLabel: 'Owner',
    userName: 'Mani Baskar',
    empCode: 'OWN-001',
    title: 'Business Owner',
    scopeSummary: 'Full control across all 15 modules, RBAC policy, margins & branch governance',
  },
  {
    id: 'SUPERVISOR',
    label: 'Supervisor',
    shortLabel: 'Super',
    userName: 'Priya Raman',
    empCode: 'EMP-101',
    title: 'Branch Supervisor',
    scopeSummary: 'Operations, approvals, inventory control, cash EOD & branch staff management',
  },
  {
    id: 'CASHIER',
    label: 'Cashier',
    shortLabel: 'Cashier',
    userName: 'Karthik S',
    empCode: 'EMP-102',
    title: 'Counter Cashier',
    scopeSummary: 'Front-counter billing, orders, customer lookup, returns intake & own cash shift',
  },
  {
    id: 'KITCHEN',
    label: 'Kitchen',
    shortLabel: 'Kitchen',
    userName: 'Murugan K',
    empCode: 'EMP-104',
    title: 'Kitchen & Baker Lead',
    scopeSummary: 'KOT kitchen queue, prep stock visibility & own shift attendance punch',
  },
];

export const FEATURE_PERMISSIONS: FeaturePermissionMeta[] = [
  {
    id: 'viewProfitAndMargins',
    label: 'Profit, Margins & Financial KPIs',
    description: 'Shows profit tabs, COGS/margin cards, and Branch P&L statements.',
    apiKey: 'finance.profit.view',
  },
  {
    id: 'createEditRecords',
    label: 'Create & Edit Branch Records',
    description: 'Shows primary creation CTAs (Add SKU, New Customer, New PO, Register Asset).',
    apiKey: 'records.write',
  },
  {
    id: 'approveRefundsAndVoids',
    label: 'Approve Refunds, Voids & Stock Adjustments',
    description: 'Unlocks approval actions, inventory ledger reorder & supervisor review workflows.',
    apiKey: 'approvals.operations',
  },
  {
    id: 'manageCashVarianceAndEod',
    label: 'Cash Variance Sign-off & EOD Lock',
    description: 'Allows drawer variance reconciliation, bank deposits & EOD closeout.',
    apiKey: 'cash.eod.manage',
  },
  {
    id: 'managePayrollAndExpenses',
    label: 'Payroll, Offboarding & Expense Budgets',
    description: 'Shows Employees Payroll/Offboarding workspaces and Expense budget approvals.',
    apiKey: 'hr_expenses.manage',
  },
  {
    id: 'exportAndReports',
    label: 'CSV / Tax Exports & Custom Report Studio',
    description: 'Shows export buttons, GST downloads, and Custom Report Studio builder.',
    apiKey: 'reports.export',
  },
  {
    id: 'customizeQuickAccess',
    label: 'Customize Quick Access Rail',
    description: 'Shows the Edit Quick Access button to add, remove, and reorder pinned modules.',
    apiKey: 'ui.quick_access.edit',
  },
  {
    id: 'manageRbacPolicy',
    label: 'Manage 4-User RBAC Access Control',
    description: 'Allows toggling module & function visibility across Owner, Supervisor, Cashier & Kitchen.',
    apiKey: 'admin.rbac.manage',
  },
];

export const DEFAULT_RBAC_POLICY: RbacPolicyMatrix = {
  OWNER: {
    modules: {
      dashboard: true,
      inventory: true,
      sales: true,
      orders: true,
      purchase: true,
      returns: true,
      cash: true,
      expenses: true,
      customers: true,
      suppliers: true,
      employees: true,
      branches: true,
      assets: true,
      administration: true,
      reports: true,
    },
    features: {
      viewProfitAndMargins: true,
      createEditRecords: true,
      approveRefundsAndVoids: true,
      manageCashVarianceAndEod: true,
      managePayrollAndExpenses: true,
      exportAndReports: true,
      customizeQuickAccess: true,
      manageRbacPolicy: true,
    },
  },
  SUPERVISOR: {
    modules: {
      dashboard: true,
      inventory: true,
      sales: true,
      orders: true,
      purchase: true,
      returns: true,
      cash: true,
      expenses: true,
      customers: true,
      suppliers: true,
      employees: true,
      branches: true,
      assets: true,
      administration: true,
      reports: true,
    },
    features: {
      viewProfitAndMargins: true,
      createEditRecords: true,
      approveRefundsAndVoids: true,
      manageCashVarianceAndEod: true,
      managePayrollAndExpenses: true,
      exportAndReports: true,
      customizeQuickAccess: true,
      manageRbacPolicy: false,
    },
  },
  CASHIER: {
    modules: {
      dashboard: true,
      inventory: true,
      sales: true,
      orders: true,
      purchase: false,
      returns: true,
      cash: true,
      expenses: false,
      customers: true,
      suppliers: false,
      employees: true,
      branches: false,
      assets: false,
      administration: false,
      reports: false,
    },
    features: {
      viewProfitAndMargins: false,
      createEditRecords: true,
      approveRefundsAndVoids: false,
      manageCashVarianceAndEod: false,
      managePayrollAndExpenses: false,
      exportAndReports: false,
      customizeQuickAccess: true,
      manageRbacPolicy: false,
    },
  },
  KITCHEN: {
    modules: {
      dashboard: false,
      inventory: true,
      sales: false,
      orders: true,
      purchase: false,
      returns: false,
      cash: false,
      expenses: false,
      customers: false,
      suppliers: false,
      employees: true,
      branches: false,
      assets: false,
      administration: false,
      reports: false,
    },
    features: {
      viewProfitAndMargins: false,
      createEditRecords: false,
      approveRefundsAndVoids: false,
      manageCashVarianceAndEod: false,
      managePayrollAndExpenses: false,
      exportAndReports: false,
      customizeQuickAccess: false,
      manageRbacPolicy: false,
    },
  },
};

export function getRoleProfile(roleId: UserRoleId): UserRoleProfile {
  return USER_ROLE_PROFILES.find((r) => r.id === roleId) ?? USER_ROLE_PROFILES[0];
}

export function canAccessSubModule(
  policy: RoleAccessPolicy,
  moduleId: PosModuleId,
  subModuleId: string,
): boolean {
  if (!policy.modules[moduleId]) return false;
  if (moduleId === 'dashboard' && subModuleId === 'profit_payments') {
    return policy.features.viewProfitAndMargins;
  }
  if (moduleId === 'inventory' && subModuleId === 'ledger_reorder') {
    return policy.features.approveRefundsAndVoids || policy.features.createEditRecords;
  }
  if (
    moduleId === 'employees' &&
    (subModuleId === 'payroll_incentives' || subModuleId === 'documents_offboarding')
  ) {
    return policy.features.managePayrollAndExpenses;
  }
  if (moduleId === 'administration' && subModuleId === 'access_license') {
    return policy.features.manageRbacPolicy;
  }
  if (moduleId === 'reports' && subModuleId === 'financial_tax') {
    return policy.features.viewProfitAndMargins;
  }
  if (moduleId === 'reports' && subModuleId === 'people_trends_studio') {
    return policy.features.exportAndReports;
  }
  return true;
}
