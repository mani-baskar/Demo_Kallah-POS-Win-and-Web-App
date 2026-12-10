import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChefHat,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Database,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  History,
  IndianRupee,
  Landmark,
  LayoutDashboard,
  LayoutGrid,
  Menu,
  MessageSquare,
  Monitor,
  Package,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Receipt,
  RotateCcw,
  Scale,
  Search,
  Settings2,
  Shield,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Store,
  Tablet,
  TrendingUp,
  Truck,
  UserPlus,
  Users,
  UtensilsCrossed,
  Wallet,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  ActorRole,
  ComplaintRecord,
  ComplaintSeverity,
  ConsentChannel,
  ConsentRecord,
  CreditObligation,
  CustomerGroup,
  CustomerProfile,
  EngagementChannel,
  EngagementFeedbackSection,
  EngagementLog,
  FeedbackRecord,
  GreetingTemplate,
  GroupKind,
  GroupMember,
  LoyaltyCreditSection,
  LoyaltyRule,
  RewardEntry,
  SubModuleId,
  ToastNotice,
} from './types/customers';
import {
  BRANCH_INFO,
  INITIAL_COMPLAINTS,
  INITIAL_CONSENTS,
  INITIAL_CUSTOMERS,
  INITIAL_ENGAGEMENTS,
  INITIAL_FEEDBACKS,
  INITIAL_GROUPS,
  INITIAL_GROUP_MEMBERS,
  INITIAL_LOYALTY_RULE,
  INITIAL_OBLIGATIONS,
  INITIAL_REWARDS,
  INITIAL_TEMPLATES,
  WEEKLY_TREND,
} from './data/mockCustomers';
import { OverviewView } from './components/OverviewView';
import { CustomersGroupsView } from './components/CustomersGroupsView';
import { LoyaltyCreditView } from './components/LoyaltyCreditView';
import { EngagementFeedbackView } from './components/EngagementFeedbackView';
import {
  AssignGroupModal,
  AwardPointsModal,
  ComplaintModal,
  ConsentModal,
  CreateGroupModal,
  CustomerFormModal,
  InteractionModal,
  LoyaltyRuleModal,
  MergeProfilesModal,
  PreferencesModal,
  RedeemAdjustModal,
  ResolveComplaintModal,
  ReverseRewardModal,
  TemplateModal,
} from './components/CustomerModals';
import { CustomerAvatar } from './components/CustomerAvatar';
import { SupplierSubModuleId } from './types/suppliers';
import { useSuppliersModule } from './hooks/useSuppliersModule';
import { SuppliersModuleHost } from './components/suppliers/SuppliersModuleHost';
import {
  DashboardAttentionItem,
  DashboardLiveMetrics,
  DashboardSubModuleId,
} from './types/dashboard';
import { DashboardModuleHost } from './components/dashboard/DashboardModuleHost';
import { InventorySubModuleId } from './types/inventory';
import { useInventoryModule } from './hooks/useInventoryModule';
import { InventoryModuleHost } from './components/inventory/InventoryModuleHost';
import { SalesSubModuleId } from './types/sales';
import { useSalesModule } from './hooks/useSalesModule';
import { SalesModuleHost } from './components/sales/SalesModuleHost';
import { OrdersSubModuleId } from './types/orders';
import { useOrdersModule } from './hooks/useOrdersModule';
import { OrdersModuleHost } from './components/orders/OrdersModuleHost';
import { PurchaseSubModuleId } from './types/purchase';
import { usePurchaseModule } from './hooks/usePurchaseModule';
import { PurchaseModuleHost } from './components/purchase/PurchaseModuleHost';
import { ReturnsSubModuleId } from './types/returns';
import { useReturnsModule } from './hooks/useReturnsModule';
import { ReturnsModuleHost } from './components/returns/ReturnsModuleHost';
import { CashSubModuleId } from './types/cash';
import { useCashModule } from './hooks/useCashModule';
import { CashModuleHost } from './components/cash/CashModuleHost';
import { ExpensesSubModuleId } from './types/expenses';
import { useExpensesModule } from './hooks/useExpensesModule';
import { ExpensesModuleHost } from './components/expenses/ExpensesModuleHost';
import { EmployeesSubModuleId } from './types/employees';
import { useEmployeesModule } from './hooks/useEmployeesModule';
import { EmployeesModuleHost } from './components/employees/EmployeesModuleHost';
import { BranchesSubModuleId } from './types/branches';
import { useBranchesModule } from './hooks/useBranchesModule';
import { BranchesModuleHost } from './components/branches/BranchesModuleHost';
import { AssetsSubModuleId } from './types/assets';
import { useAssetsModule } from './hooks/useAssetsModule';
import { AssetsModuleHost } from './components/assets/AssetsModuleHost';
import { AdministrationSubModuleId } from './types/administration';
import { useAdministrationModule } from './hooks/useAdministrationModule';
import { AdministrationModuleHost } from './components/administration/AdministrationModuleHost';
import { ReportsSubModuleId } from './types/reports';
import { useReportsModule } from './hooks/useReportsModule';
import { ReportsModuleHost } from './components/reports/ReportsModuleHost';
import {
  DEFAULT_PINNED_MODULES,
  KALLAH_MODULES,
  PosModuleId,
  getModuleById,
} from './data/moduleRegistry';
import {
  ActiveSubModuleItem,
  DesktopSidebarRail,
} from './components/shell/DesktopSidebarRail';
import { WorkspaceTabBar } from './components/shell/WorkspaceTabBar';
import { ModuleLauncherModal } from './components/shell/ModuleLauncherModal';
import { MobileBottomNav } from './components/shell/MobileBottomNav';
import { MobileDrawer } from './components/shell/MobileDrawer';
import { PlannedModuleView } from './components/shell/PlannedModuleView';
import { useRbacPolicy } from './hooks/useRbacPolicy';
import {
  DeviceViewportMode,
  EffectiveDeviceClass,
  USER_ROLE_PROFILES,
} from './types/rbac';
import { DeviceViewportContext } from './context/DeviceViewportContext';

const PINNED_STORAGE_KEY = 'kallah_pos_pinned_modules_v1';
const TABS_STORAGE_KEY = 'kallah_pos_open_tabs_v1';

const STORAGE_KEY = 'kallah_pos_customers_desktop_v1';

interface PersistedState {
  customers: CustomerProfile[];
  groups: CustomerGroup[];
  groupMembers: GroupMember[];
  loyaltyRule: LoyaltyRule;
  rewards: RewardEntry[];
  obligations: CreditObligation[];
  templates: GreetingTemplate[];
  consents: ConsentRecord[];
  engagements: EngagementLog[];
  feedbacks: FeedbackRecord[];
  complaints: ComplaintRecord[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.customers) && parsed.customers.length > 0) {
        return {
          customers: parsed.customers,
          groups: parsed.groups || INITIAL_GROUPS,
          groupMembers: parsed.groupMembers || INITIAL_GROUP_MEMBERS,
          loyaltyRule: parsed.loyaltyRule || INITIAL_LOYALTY_RULE,
          rewards: parsed.rewards || INITIAL_REWARDS,
          obligations: parsed.obligations || INITIAL_OBLIGATIONS,
          templates: parsed.templates || INITIAL_TEMPLATES,
          consents: parsed.consents || INITIAL_CONSENTS,
          engagements: parsed.engagements || INITIAL_ENGAGEMENTS,
          feedbacks: parsed.feedbacks || INITIAL_FEEDBACKS,
          complaints: parsed.complaints || INITIAL_COMPLAINTS,
        };
      }
    }
  } catch {
    // Fall back to fresh dummy data
  }
  return {
    customers: INITIAL_CUSTOMERS,
    groups: INITIAL_GROUPS,
    groupMembers: INITIAL_GROUP_MEMBERS,
    loyaltyRule: INITIAL_LOYALTY_RULE,
    rewards: INITIAL_REWARDS,
    obligations: INITIAL_OBLIGATIONS,
    templates: INITIAL_TEMPLATES,
    consents: INITIAL_CONSENTS,
    engagements: INITIAL_ENGAGEMENTS,
    feedbacks: INITIAL_FEEDBACKS,
    complaints: INITIAL_COMPLAINTS,
  };
}

const SUB_MODULES: {
  id: SubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'KPIs · Trends · Alerts',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'customers_groups',
    label: 'Customers & Groups',
    caption: 'Directory · 360° · Segments',
    shortcut: 'Alt+2',
    icon: Users,
  },
  {
    id: 'loyalty_credit',
    label: 'Loyalty & Credit',
    caption: 'Points · Offers · Receivables',
    shortcut: 'Alt+3',
    icon: Award,
  },
  {
    id: 'engagement_feedback',
    label: 'Engagement & Feedback',
    caption: 'WhatsApp · Consent · Reviews',
    shortcut: 'Alt+4',
    icon: MessageSquare,
  },
];

const SUPPLIER_SUB_MODULES: {
  id: SupplierSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'KPIs · Spend · Review Queue',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'directory_catalog',
    label: 'Directory & Catalog',
    caption: 'Vendors · Terms · Offers',
    shortcut: 'Alt+2',
    icon: Building2,
  },
  {
    id: 'sourcing_orders',
    label: 'Sourcing & Orders',
    caption: 'RFQs · Landed Cost · POs',
    shortcut: 'Alt+3',
    icon: Scale,
  },
  {
    id: 'payables_performance',
    label: 'Payables & Performance',
    caption: 'Dues · B2B · Quality',
    shortcut: 'Alt+4',
    icon: IndianRupee,
  },
];

const DASHBOARD_SUB_MODULES: {
  id: DashboardSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'KPIs · Attention · Trend',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'profit_payments',
    label: 'Profit & Payments',
    caption: 'Margins · Mix · Privacy',
    shortcut: 'Alt+2',
    icon: TrendingUp,
  },
  {
    id: 'quick_access',
    label: 'Quick Access',
    caption: 'Launch Pad · Shortcuts',
    shortcut: 'Alt+3',
    icon: Zap,
  },
];

const INVENTORY_SUB_MODULES: {
  id: InventorySubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'Valuation · Negative · Policy',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'products_categories',
    label: 'Products & Categories',
    caption: 'SKUs · Units · Conversions',
    shortcut: 'Alt+2',
    icon: Package,
  },
  {
    id: 'balance_count',
    label: 'Stock Balance & Count',
    caption: 'Reservations · Staged Review',
    shortcut: 'Alt+3',
    icon: ClipboardCheck,
  },
  {
    id: 'ledger_reorder',
    label: 'Ledger & Reorder',
    caption: '6 Movements · Replenish',
    shortcut: 'Alt+4',
    icon: History,
  },
];

const SALES_SUB_MODULES: {
  id: SalesSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'Period Totals · Tenders',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'billing',
    label: 'POS Counter Billing',
    caption: 'Register · Cash · UPI · Credit',
    shortcut: 'Alt+2',
    icon: ShoppingCart,
  },
  {
    id: 'quotes_recurring',
    label: 'Quotations & Recurring',
    caption: 'Proforma · Held · Schedules',
    shortcut: 'Alt+3',
    icon: FileText,
  },
  {
    id: 'history_payments',
    label: 'History, Payments & Import',
    caption: 'Snapshots · Verify · CSV',
    shortcut: 'Alt+4',
    icon: History,
  },
];

const ORDERS_SUB_MODULES: {
  id: OrdersSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'Open · Delayed · KOT Mix',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'new_live',
    label: 'New & Live Orders',
    caption: 'Composer · Hold · Transfer',
    shortcut: 'Alt+2',
    icon: UtensilsCrossed,
  },
  {
    id: 'tables_kitchen',
    label: 'Tables & Kitchen KOT',
    caption: 'Floor · Booking · KDS Board',
    shortcut: 'Alt+3',
    icon: ChefHat,
  },
  {
    id: 'history',
    label: 'Order History',
    caption: 'Posted · Cancelled · Timeline',
    shortcut: 'Alt+4',
    icon: History,
  },
];

const PURCHASE_SUB_MODULES: {
  id: PurchaseSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'Open POs · GRN · Exceptions',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'planning_orders',
    label: 'Planning & POs',
    caption: 'Requisitions · Orders · Amend',
    shortcut: 'Alt+2',
    icon: ClipboardList,
  },
  {
    id: 'receiving_invoices',
    label: 'Receiving & Invoices',
    caption: 'GRN Stock · 3-Way Match',
    shortcut: 'Alt+3',
    icon: PackageCheck,
  },
  {
    id: 'history',
    label: 'Purchase History',
    caption: 'Posted Ledger · Audits',
    shortcut: 'Alt+4',
    icon: History,
  },
];

const RETURNS_SUB_MODULES: {
  id: ReturnsSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'Returns · Refunds · Queues',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'returns_refunds',
    label: 'Sales Returns & Refunds',
    caption: 'Intake · Credit Note · Payout',
    shortcut: 'Alt+2',
    icon: RotateCcw,
  },
  {
    id: 'exchanges_damaged',
    label: 'Exchanges & Damaged',
    caption: 'Swaps · Restock · Vendor RMA',
    shortcut: 'Alt+3',
    icon: ArrowLeftRight,
  },
  {
    id: 'approvals_history',
    label: 'Approvals & History',
    caption: 'Review Queue · Disputes · Audit',
    shortcut: 'Alt+4',
    icon: ShieldAlert,
  },
];

const CASH_SUB_MODULES: {
  id: CashSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'Balances · Limit Alert · Queue',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'register_shifts',
    label: 'Register, Shifts & Variance',
    caption: 'Drawers · Handover · Blind Close',
    shortcut: 'Alt+2',
    icon: Wallet,
  },
  {
    id: 'payments_transfers',
    label: 'Cash Ops & Transfers',
    caption: '8 Flows · Safe · Bank Deposit',
    shortcut: 'Alt+3',
    icon: Landmark,
  },
  {
    id: 'cash_book',
    label: 'Cash Book & Audit',
    caption: 'Ledger · Statements · CSV',
    shortcut: 'Alt+4',
    icon: History,
  },
];

const EXPENSES_SUB_MODULES: {
  id: ExpensesSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'Burn · Bills Due · Budgets',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'entry_claims',
    label: 'Entry & Reimbursements',
    caption: 'Vouchers · Claims · CSV Import',
    shortcut: 'Alt+2',
    icon: Receipt,
  },
  {
    id: 'recurring_bills',
    label: 'Recurring & Bills Due',
    caption: 'Schedules · Utilities · Settle',
    shortcut: 'Alt+3',
    icon: CalendarClock,
  },
  {
    id: 'approvals_budgets',
    label: 'Approvals, Budgets & Audit',
    caption: 'Controls · Variance · CSV',
    shortcut: 'Alt+4',
    icon: ShieldAlert,
  },
];

const EMPLOYEES_SUB_MODULES: {
  id: EmployeesSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'On Duty · Leaves · Payroll',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'directory_attendance',
    label: 'Directory, Attendance & Leave',
    caption: 'Profiles · QR/PIN · Balances',
    shortcut: 'Alt+2',
    icon: Briefcase,
  },
  {
    id: 'payroll_incentives',
    label: 'Payroll & Incentives',
    caption: 'Lock · Advances · Targets',
    shortcut: 'Alt+3',
    icon: IndianRupee,
  },
  {
    id: 'documents_offboarding',
    label: 'Documents & Offboarding',
    caption: 'KYC · Clearances · F&F',
    shortcut: 'Alt+4',
    icon: FileCheck2,
  },
];

const BRANCHES_SUB_MODULES: {
  id: BranchesSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    caption: 'Readiness · KPIs · Notices',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'profile_devices_staff',
    label: 'Branch, Devices & Staff',
    caption: 'Profile · Quota · Roster',
    shortcut: 'Alt+2',
    icon: Store,
  },
  {
    id: 'config_transfers',
    label: 'Config & Stock Transfers',
    caption: 'Policies · Dispatch · Receipt',
    shortcut: 'Alt+3',
    icon: Truck,
  },
  {
    id: 'performance_audit',
    label: 'Performance & Audit',
    caption: 'Privacy Guard · Audit Trail',
    shortcut: 'Alt+4',
    icon: History,
  },
];

const ASSETS_SUB_MODULES: {
  id: AssetsSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview & Alerts',
    caption: 'Health · Overdue · IST Alerts',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'register_custody',
    label: 'Asset Register & Custody',
    caption: 'QR Tags · Handover · Clearance',
    shortcut: 'Alt+2',
    icon: Package,
  },
  {
    id: 'maintenance_amc',
    label: 'Maintenance & AMC',
    caption: 'Work Orders · Warranty · Cost',
    shortcut: 'Alt+3',
    icon: Wrench,
  },
  {
    id: 'lifecycle_tco',
    label: 'Lifecycle & TCO',
    caption: 'Depreciation · Replace · Retire',
    shortcut: 'Alt+4',
    icon: TrendingUp,
  },
];

const ADMIN_SUB_MODULES: {
  id: AdministrationSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview & Health',
    caption: 'Catalog · Sync · Diagnostics',
    shortcut: 'Alt+1',
    icon: LayoutDashboard,
  },
  {
    id: 'data_backup_sync',
    label: 'Data, Backup & Sync',
    caption: 'CSV Import · SQLCipher · Queue',
    shortcut: 'Alt+2',
    icon: Database,
  },
  {
    id: 'access_license',
    label: 'Access & License',
    caption: 'RBAC · Lock · Device Slots',
    shortcut: 'Alt+3',
    icon: Shield,
  },
  {
    id: 'business_settings',
    label: 'Business & Printers',
    caption: 'GST · Receipt · Thermal/Barcode',
    shortcut: 'Alt+4',
    icon: Settings2,
  },
];

const REPORTS_SUB_MODULES: {
  id: ReportsSubModuleId;
  label: string;
  caption: string;
  shortcut: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview_sales',
    label: 'Catalog, Sales & Profit',
    caption: 'Margins · Bridge · Tenders',
    shortcut: 'Alt+1',
    icon: BarChart3,
  },
  {
    id: 'inventory_purchase',
    label: 'Inventory & Procurement',
    caption: 'Ageing · Valuation · Vendors',
    shortcut: 'Alt+2',
    icon: Package,
  },
  {
    id: 'financial_tax',
    label: 'Financial P&L & GST',
    caption: 'OPEX · AR/AP · Tax Register',
    shortcut: 'Alt+3',
    icon: IndianRupee,
  },
  {
    id: 'people_trends_studio',
    label: 'People, Trends & Studio',
    caption: 'CLV · Forecast · Pivot Builder',
    shortcut: 'Alt+4',
    icon: FileSpreadsheet,
  },
];

export default function App() {
  const [openTabs, setOpenTabs] = useState<PosModuleId[]>(() => {
    try {
      const raw = localStorage.getItem(TABS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PosModuleId[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const merged: PosModuleId[] = [...parsed];
          (
            [
              'dashboard',
              'sales',
              'orders',
              'inventory',
              'purchase',
              'returns',
              'cash',
              'expenses',
              'employees',
              'branches',
              'assets',
              'administration',
              'reports',
            ] as PosModuleId[]
          ).forEach((m) => {
            if (!merged.includes(m)) merged.push(m);
          });
          return merged;
        }
      }
    } catch {
      // ignore
    }
    return [
      'dashboard',
      'sales',
      'orders',
      'inventory',
      'purchase',
      'returns',
      'cash',
      'expenses',
      'employees',
      'customers',
      'suppliers',
      'branches',
      'assets',
      'administration',
      'reports',
    ];
  });
  const [activeModule, setActiveModule] = useState<PosModuleId>('dashboard');
  const [dashboardTab, setDashboardTab] = useState<DashboardSubModuleId>('overview');
  const [pinnedModules, setPinnedModules] = useState<PosModuleId[]>(() => {
    try {
      const raw = localStorage.getItem(PINNED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PosModuleId[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_PINNED_MODULES;
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [railEditMode, setRailEditMode] = useState(false);
  const [deviceViewport, setDeviceViewport] = useState<DeviceViewportMode>('auto');
  const [windowWidth, setWindowWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<SubModuleId>('overview');
  const [loyaltyCreditSection, setLoyaltyCreditSection] =
    useState<LoyaltyCreditSection>('loyalty');
  const [engagementFeedbackSection, setEngagementFeedbackSection] =
    useState<EngagementFeedbackSection>('feedback');
  const [selectedPartyUid, setSelectedPartyUid] = useState<string | null>(
    INITIAL_CUSTOMERS[0].partyUid,
  );
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('kallah_pos_theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Command palette (Ctrl+K)
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [quickJumpQuery, setQuickJumpQuery] = useState('');

  // Modal states
  const [customerModal, setCustomerModal] = useState<{
    open: boolean;
    existing: CustomerProfile | null;
  }>({ open: false, existing: null });
  const [preferencesCustomer, setPreferencesCustomer] = useState<CustomerProfile | null>(null);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [assignGroupModal, setAssignGroupModal] = useState<{
    open: boolean;
    partyUid?: string;
    groupUid?: string;
  }>({ open: false });
  const [loyaltyRuleOpen, setLoyaltyRuleOpen] = useState(false);
  const [awardPointsModal, setAwardPointsModal] = useState<{
    open: boolean;
    partyUid?: string;
  }>({ open: false });
  const [redeemAdjustOpen, setRedeemAdjustOpen] = useState(false);
  const [reverseEntry, setReverseEntry] = useState<RewardEntry | null>(null);
  const [consentModal, setConsentModal] = useState<{
    open: boolean;
    partyUid?: string;
  }>({ open: false });
  const [templateOpen, setTemplateOpen] = useState(false);
  const [interactionModal, setInteractionModal] = useState<{
    open: boolean;
    mode: 'FEEDBACK' | 'ENGAGEMENT';
    partyUid?: string;
  }>({ open: false, mode: 'FEEDBACK' });
  const [complaintOpen, setComplaintOpen] = useState(false);
  const [resolvingComplaint, setResolvingComplaint] = useState<ComplaintRecord | null>(null);

  // Toast stack
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const pushToast = useCallback(
    (message: string, tone: ToastNotice['tone'] = 'success') => {
      const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  // Sync dark class
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('kallah_pos_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Persist customer module state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Track real browser window width for responsive auto-mode
  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const effectiveDevice: EffectiveDeviceClass = useMemo(() => {
    if (deviceViewport !== 'auto') return deviceViewport;
    if (windowWidth < 768) return 'mobile';
    if (windowWidth < 1024) return 'tablet';
    return 'desktop';
  }, [deviceViewport, windowWidth]);

  // 4-User RBAC Controlling System (Owner · Supervisor · Cashier · Kitchen)
  const rbac = useRbacPolicy(pushToast);
  const role: ActorRole =
    rbac.userRole === 'OWNER' || rbac.userRole === 'SUPERVISOR'
      ? 'SUPERVISOR'
      : 'CASHIER';
  const actorDisplayName = rbac.activeProfile.userName;

  const sup = useSuppliersModule(actorDisplayName, pushToast);
  const inv = useInventoryModule(actorDisplayName, role, pushToast);
  const sales = useSalesModule(
    actorDisplayName,
    state.customers,
    inv.state.products,
    inv.handlers.postIdempotentMovement,
    pushToast,
  );
  const orders = useOrdersModule(
    actorDisplayName,
    role,
    state.customers,
    inv.state.products,
    sales.handlers.importHeldBillFromOrders,
    pushToast,
  );
  const purchase = usePurchaseModule(
    actorDisplayName,
    role,
    sup.state.suppliers,
    inv.state.products,
    inv.handlers.postIdempotentMovement,
    pushToast,
  );
  const returns = useReturnsModule(
    actorDisplayName,
    role,
    sales.state.invoices,
    inv.state.products,
    sup.state.suppliers,
    inv.handlers.postIdempotentMovement,
    pushToast,
  );
  const cash = useCashModule(actorDisplayName, role, pushToast);
  const expenses = useExpensesModule(
    actorDisplayName,
    role,
    cash.handlers.postOperationalCash,
    pushToast,
  );
  const employees = useEmployeesModule(
    actorDisplayName,
    role,
    cash.handlers.postOperationalCash,
    expenses.handlers.recognizePayrollObligation,
    pushToast,
  );
  const branches = useBranchesModule(
    actorDisplayName,
    role,
    inv.handlers.postIdempotentMovement,
    pushToast,
  );
  const assets = useAssetsModule(
    actorDisplayName,
    role,
    expenses.handlers.saveExpense,
    pushToast,
  );
  const admin = useAdministrationModule(actorDisplayName, role, pushToast);
  const reports = useReportsModule(actorDisplayName, pushToast);

  // Persist open workspace tabs & pinned modules
  useEffect(() => {
    try {
      localStorage.setItem(TABS_STORAGE_KEY, JSON.stringify(openTabs));
      localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(pinnedModules));
    } catch {
      // ignore
    }
  }, [openTabs, pinnedModules]);

  // Open or focus a module in the Windows multi-tab workspace (strictly gated by RBAC)
  const openModule = useCallback(
    (id: PosModuleId) => {
      if (!rbac.canViewModule(id)) return;
      setOpenTabs((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setActiveModule(id);
    },
    [rbac],
  );

  // Auto-redirect immediately if role switch or policy edit hides the currently active module
  useEffect(() => {
    if (!rbac.canViewModule(activeModule)) {
      const fallback = rbac.allowedModuleIds[0] ?? 'orders';
      setActiveModule(fallback);
      setOpenTabs((prev) => (prev.includes(fallback) ? prev : [...prev, fallback]));
    }
    if (!rbac.canUseFeature('customizeQuickAccess') && railEditMode) {
      setRailEditMode(false);
    }
  }, [activeModule, railEditMode, rbac]);

  const handleOpenRbacControl = useCallback(() => {
    if (!rbac.canViewModule('administration') || !rbac.canUseFeature('manageRbacPolicy')) return;
    admin.setAccessLicenseSection('access_security');
    admin.setActiveTab('access_license');
    openModule('administration');
  }, [admin, openModule, rbac]);

  const closeModuleTab = useCallback(
    (id: PosModuleId) => {
      const allowedSet = new Set(rbac.allowedModuleIds);
      setOpenTabs((prev) => {
        const visible = prev.filter((t) => allowedSet.has(t));
        if (visible.length <= 1) return prev;
        const next = prev.filter((t) => t !== id);
        if (activeModule === id) {
          const nextVisible = next.filter((t) => allowedSet.has(t));
          setActiveModule(nextVisible[nextVisible.length - 1] ?? rbac.allowedModuleIds[0] ?? 'dashboard');
        }
        return next;
      });
    },
    [activeModule, rbac.allowedModuleIds],
  );

  const togglePinModule = useCallback(
    (id: PosModuleId) => {
      const mod = getModuleById(id);
      setPinnedModules((prev) => {
        const exists = prev.includes(id);
        if (exists) {
          pushToast(`Removed ${mod.title} from Quick Access.`, 'info');
          return prev.filter((m) => m !== id);
        }
        pushToast(`Added ${mod.title} to Quick Access.`);
        return [...prev, id];
      });
    },
    [pushToast],
  );

  const reorderPinnedModules = useCallback((fromIndex: number, toIndex: number) => {
    setPinnedModules((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const resetPinnedModules = useCallback(() => {
    setPinnedModules(DEFAULT_PINNED_MODULES);
    pushToast('Quick Access rail restored to default modules.', 'info');
  }, [pushToast]);

  const handleToggleRailEdit = useCallback(() => {
    setQuickJumpOpen(false);
    setRailEditMode((prev) => {
      const next = !prev;
      setLauncherOpen(next);
      if (!next) {
        pushToast('Quick Access rail saved.', 'info');
      }
      return next;
    });
  }, [pushToast]);

  const handleOpenLauncherNormal = useCallback(() => {
    setQuickJumpOpen(false);
    setRailEditMode(false);
    setLauncherOpen(true);
  }, []);

  const handleCloseLauncher = useCallback(() => {
    setLauncherOpen(false);
    setRailEditMode(false);
  }, []);

  // Windows desktop keyboard shortcuts (Alt+1..4, Ctrl+K, Ctrl+M, Ctrl+B)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setLauncherOpen(false);
        setRailEditMode(false);
        setQuickJumpOpen((prev) => !prev);
        setQuickJumpQuery('');
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setQuickJumpOpen(false);
        setLauncherOpen((prev) => {
          if (prev) setRailEditMode(false);
          return !prev;
        });
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSidebarCollapsed((prev) => !prev);
        return;
      }
      if (e.altKey && e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        const idx = Number(e.key) - 1;
        if (activeModule === 'dashboard') {
          if (DASHBOARD_SUB_MODULES[idx]) setDashboardTab(DASHBOARD_SUB_MODULES[idx].id);
        } else if (activeModule === 'inventory') {
          if (INVENTORY_SUB_MODULES[idx]) inv.setActiveTab(INVENTORY_SUB_MODULES[idx].id);
        } else if (activeModule === 'sales') {
          if (SALES_SUB_MODULES[idx]) sales.setActiveTab(SALES_SUB_MODULES[idx].id);
        } else if (activeModule === 'orders') {
          if (ORDERS_SUB_MODULES[idx]) orders.setActiveTab(ORDERS_SUB_MODULES[idx].id);
        } else if (activeModule === 'purchase') {
          if (PURCHASE_SUB_MODULES[idx]) purchase.setActiveTab(PURCHASE_SUB_MODULES[idx].id);
        } else if (activeModule === 'returns') {
          if (RETURNS_SUB_MODULES[idx]) returns.setActiveTab(RETURNS_SUB_MODULES[idx].id);
        } else if (activeModule === 'cash') {
          if (CASH_SUB_MODULES[idx]) cash.setActiveTab(CASH_SUB_MODULES[idx].id);
        } else if (activeModule === 'expenses') {
          if (EXPENSES_SUB_MODULES[idx]) expenses.setActiveTab(EXPENSES_SUB_MODULES[idx].id);
        } else if (activeModule === 'employees') {
          if (EMPLOYEES_SUB_MODULES[idx]) employees.setActiveTab(EMPLOYEES_SUB_MODULES[idx].id);
        } else if (activeModule === 'branches') {
          if (BRANCHES_SUB_MODULES[idx]) branches.setActiveTab(BRANCHES_SUB_MODULES[idx].id);
        } else if (activeModule === 'assets') {
          if (ASSETS_SUB_MODULES[idx]) assets.setActiveTab(ASSETS_SUB_MODULES[idx].id);
        } else if (activeModule === 'administration') {
          if (ADMIN_SUB_MODULES[idx]) admin.setActiveTab(ADMIN_SUB_MODULES[idx].id);
        } else if (activeModule === 'reports') {
          if (REPORTS_SUB_MODULES[idx]) reports.setActiveTab(REPORTS_SUB_MODULES[idx].id);
        } else if (activeModule === 'customers') {
          if (SUB_MODULES[idx]) setActiveTab(SUB_MODULES[idx].id);
        } else if (activeModule === 'suppliers') {
          if (SUPPLIER_SUB_MODULES[idx]) sup.setActiveTab(SUPPLIER_SUB_MODULES[idx].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeModule,
    admin.setActiveTab,
    assets.setActiveTab,
    branches.setActiveTab,
    cash.setActiveTab,
    employees.setActiveTab,
    expenses.setActiveTab,
    inv.setActiveTab,
    orders.setActiveTab,
    purchase.setActiveTab,
    reports.setActiveTab,
    returns.setActiveTab,
    sales.setActiveTab,
    sup.setActiveTab,
  ]);

  // Derived maps
  const activeCustomers = useMemo(
    () => state.customers.filter((c) => !c.mergedIntoUid),
    [state.customers],
  );

  const pointsByParty = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of state.rewards) {
      map[r.partyUid] = (map[r.partyUid] || 0) + r.pointsDelta;
    }
    return map;
  }, [state.rewards]);

  const totalLoyaltyPoints = useMemo(
    () => Object.values(pointsByParty).reduce((s, n) => s + n, 0),
    [pointsByParty],
  );

  const openComplaintsCount = useMemo(
    () => state.complaints.filter((c) => c.state === 'OPEN').length,
    [state.complaints],
  );

  const partyName = useCallback(
    (uid: string) => state.customers.find((c) => c.partyUid === uid)?.name || 'Customer',
    [state.customers],
  );

  const navigateToModule = useCallback(
    (tab: SubModuleId, inner?: LoyaltyCreditSection | EngagementFeedbackSection) => {
      setActiveTab(tab);
      if (tab === 'loyalty_credit' && (inner === 'loyalty' || inner === 'credit')) {
        setLoyaltyCreditSection(inner);
      }
      if (tab === 'engagement_feedback' && (inner === 'feedback' || inner === 'engagement')) {
        setEngagementFeedbackSection(inner);
      }
    },
    [],
  );

  const inspectCustomer = useCallback((partyUid: string) => {
    setSelectedPartyUid(partyUid);
    setActiveTab('customers_groups');
    setQuickJumpOpen(false);
  }, []);

  // ── Mutation Handlers (All 27 Kallah POS Customer Functions) ─────────────

  const handleSaveCustomer = (data: {
    name: string;
    phone: string;
    taxNumber: string;
    address: string;
    isActive: boolean;
  }) => {
    const existing = customerModal.existing;
    if (existing) {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.partyUid === existing.partyUid ? { ...c, ...data } : c,
        ),
      }));
      pushToast(`Customer profile "${data.name}" updated.`);
    } else {
      const nextId = Math.max(1000, ...state.customers.map((c) => c.partyId)) + 1;
      const uid = `cust-${String(nextId - 1000).padStart(3, '0')}-${Date.now().toString(36).slice(-3)}`;
      const created: CustomerProfile = {
        partyUid: uid,
        partyId: nextId,
        ...data,
        joinedAtMs: Date.now(),
        lastVisitMs: Date.now(),
        visitCount: 0,
        lifetimeSpendPaise: 0,
        preferences: '',
      };
      setState((prev) => ({
        ...prev,
        customers: [created, ...prev.customers],
      }));
      setSelectedPartyUid(uid);
      pushToast(`Customer "${data.name}" added to branch directory.`);
    }
    setCustomerModal({ open: false, existing: null });
  };

  const handleSavePreferences = (partyUid: string, preferences: string) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.partyUid === partyUid ? { ...c, preferences } : c,
      ),
    }));
    setPreferencesCustomer(null);
    pushToast('Customer preferences saved.');
  };

  const handleMergeProfiles = (primaryUid: string, dupUid: string, reason: string) => {
    const dup = state.customers.find((c) => c.partyUid === dupUid);
    const primary = state.customers.find((c) => c.partyUid === primaryUid);
    if (!dup || !primary) return;

    setState((prev) => {
      const existingGroupUidsForPrimary = new Set(
        prev.groupMembers.filter((m) => m.partyUid === primaryUid).map((m) => m.groupUid),
      );
      return {
        ...prev,
        customers: prev.customers.map((c) => {
          if (c.partyUid === primaryUid) {
            return {
              ...c,
              visitCount: c.visitCount + dup.visitCount,
              lifetimeSpendPaise: c.lifetimeSpendPaise + dup.lifetimeSpendPaise,
              preferences: c.preferences || dup.preferences,
            };
          }
          if (c.partyUid === dupUid) {
            return { ...c, isActive: false, mergedIntoUid: primaryUid };
          }
          return c;
        }),
        groupMembers: prev.groupMembers
          .filter((m) => !(m.partyUid === dupUid && existingGroupUidsForPrimary.has(m.groupUid)))
          .map((m) => (m.partyUid === dupUid ? { ...m, partyUid: primaryUid } : m)),
        rewards: prev.rewards.map((r) =>
          r.partyUid === dupUid ? { ...r, partyUid: primaryUid } : r,
        ),
        obligations: prev.obligations.map((o) =>
          o.partyUid === dupUid ? { ...o, partyUid: primaryUid } : o,
        ),
        consents: prev.consents.map((x) =>
          x.partyUid === dupUid ? { ...x, partyUid: primaryUid } : x,
        ),
        engagements: [
          {
            recordUid: `eng-${Date.now()}`,
            partyUid: primaryUid,
            channel: 'IN_PERSON',
            summary: `Merged duplicate profile "${dup.name}" into "${primary.name}". Reason: ${reason}`,
            eventMs: Date.now(),
            actorName: actorDisplayName,
          },
          ...prev.engagements.map((e) =>
            e.partyUid === dupUid ? { ...e, partyUid: primaryUid } : e,
          ),
        ],
        feedbacks: prev.feedbacks.map((f) =>
          f.partyUid === dupUid ? { ...f, partyUid: primaryUid } : f,
        ),
        complaints: prev.complaints.map((cmp) =>
          cmp.partyUid === dupUid ? { ...cmp, partyUid: primaryUid } : cmp,
        ),
      };
    });

    setMergeOpen(false);
    setSelectedPartyUid(primaryUid);
    pushToast(`Merged "${dup.name}" into "${primary.name}".`);
  };

  const handleCreateGroup = (name: string, kind: GroupKind, description: string) => {
    const duplicate = state.groups.some(
      (g) => g.name.trim().toLowerCase() === name.trim().toLowerCase(),
    );
    if (duplicate) {
      pushToast('A customer group with that name already exists.', 'warning');
      return;
    }
    const nextCode = `GRP-${String(state.groups.length + 1).padStart(3, '0')}`;
    const created: CustomerGroup = {
      recordUid: `grp-${Date.now()}`,
      groupCode: nextCode,
      name,
      groupKind: kind,
      state: 'ACTIVE',
      description,
      createdAtMs: Date.now(),
    };
    setState((prev) => ({ ...prev, groups: [...prev.groups, created] }));
    setCreateGroupOpen(false);
    pushToast(`Customer group "${name}" (${nextCode}) created.`);
  };

  const handleAssignGroup = (groupUid: string, partyUid: string) => {
    const exists = state.groupMembers.some(
      (m) => m.groupUid === groupUid && m.partyUid === partyUid,
    );
    if (exists) {
      pushToast('Customer is already assigned to this group.', 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      groupMembers: [
        {
          recordUid: `gmb-${Date.now()}`,
          groupUid,
          partyUid,
          startMs: Date.now(),
        },
        ...prev.groupMembers,
      ],
    }));
    setAssignGroupModal({ open: false });
    pushToast(`Assigned ${partyName(partyUid)} to group.`);
  };

  const handleRemoveGroupMember = (
    memberRecordUid: string,
    customerName: string,
    groupName: string,
  ) => {
    setState((prev) => ({
      ...prev,
      groupMembers: prev.groupMembers.filter((m) => m.recordUid !== memberRecordUid),
    }));
    pushToast(`Removed ${customerName} from ${groupName}.`, 'info');
  };

  const handleSaveLoyaltyRule = (pointsPer100: number, summary: string) => {
    setState((prev) => ({
      ...prev,
      loyaltyRule: {
        ...prev.loyaltyRule,
        pointsPerHundredRupees: pointsPer100,
        summary,
        updatedAtMs: Date.now(),
        updatedBy: actorDisplayName,
      },
    }));
    setLoyaltyRuleOpen(false);
    pushToast('Loyalty program rule updated.');
  };

  const handleAwardPoints = (partyUid: string, billNo: string, amountRupees: number) => {
    const earned = Math.floor(amountRupees / 100) * state.loyaltyRule.pointsPerHundredRupees;
    const entry: RewardEntry = {
      recordUid: `rew-${Date.now()}`,
      partyUid,
      entryKind: 'EARN',
      pointsDelta: earned,
      documentNo: billNo,
      note: `Eligible sale ₹${amountRupees.toLocaleString('en-IN')}`,
      eventMs: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      rewards: [entry, ...prev.rewards],
      customers: prev.customers.map((c) =>
        c.partyUid === partyUid
          ? {
              ...c,
              visitCount: c.visitCount + 1,
              lastVisitMs: Date.now(),
              lifetimeSpendPaise: c.lifetimeSpendPaise + amountRupees * 100,
            }
          : c,
      ),
    }));
    setAwardPointsModal({ open: false });
    pushToast(`Awarded +${earned} pts to ${partyName(partyUid)}.`);
  };

  const handleRedeemAdjust = (partyUid: string, delta: number, reason: string) => {
    const isRedeem = delta < 0;
    const docPrefix = isRedeem ? 'RED' : 'ADJ';
    const entry: RewardEntry = {
      recordUid: `rew-${Date.now()}`,
      partyUid,
      entryKind: isRedeem ? 'REDEEM' : 'ADJUSTMENT',
      pointsDelta: delta,
      documentNo: `${docPrefix}-2026-${Math.floor(100 + Math.random() * 899)}`,
      note: reason,
      eventMs: Date.now(),
    };
    setState((prev) => ({ ...prev, rewards: [entry, ...prev.rewards] }));
    setRedeemAdjustOpen(false);
    pushToast(
      `Posted ${delta >= 0 ? `+${delta}` : delta} pts loyalty ${
        isRedeem ? 'redemption' : 'adjustment'
      }.`,
    );
  };

  const handleReverseReward = (originalEntryUid: string, reason: string) => {
    const orig = state.rewards.find((r) => r.recordUid === originalEntryUid);
    if (!orig) return;
    const reversal: RewardEntry = {
      recordUid: `rev-${Date.now()}`,
      partyUid: orig.partyUid,
      entryKind: 'REVERSAL',
      pointsDelta: -Math.abs(orig.pointsDelta),
      documentNo: `REV-2026-${Math.floor(100 + Math.random() * 899)}`,
      note: `Reversed ${orig.documentNo} — ${reason}`,
      eventMs: Date.now(),
      reversalOf: orig.recordUid,
    };
    setState((prev) => ({ ...prev, rewards: [reversal, ...prev.rewards] }));
    setReverseEntry(null);
    pushToast(`Reversed ${orig.pointsDelta} pts for ${partyName(orig.partyUid)}.`);
  };

  const handleRecordConsent = (
    partyUid: string,
    channel: ConsentChannel,
    granted: boolean,
    note: string,
  ) => {
    const rec: ConsentRecord = {
      recordUid: `cns-${Date.now()}`,
      partyUid,
      channel,
      state: granted ? 'GRANTED' : 'REVOKED',
      note,
      eventMs: Date.now(),
      actorName: actorDisplayName,
    };
    setState((prev) => ({ ...prev, consents: [rec, ...prev.consents] }));
    setConsentModal({ open: false });
    pushToast(
      `${channel} consent ${granted ? 'GRANTED' : 'REVOKED'} recorded for ${partyName(partyUid)}.`,
    );
  };

  const handleSaveTemplate = (
    title: string,
    category: GreetingTemplate['category'],
    body: string,
  ) => {
    const code = `TPL-${String(state.templates.length + 1).padStart(3, '0')}`;
    const tpl: GreetingTemplate = {
      recordUid: `tpl-${Date.now()}`,
      documentNo: code,
      title,
      category,
      body,
      createdAtMs: Date.now(),
    };
    setState((prev) => ({ ...prev, templates: [tpl, ...prev.templates] }));
    setTemplateOpen(false);
    pushToast(`Greeting template "${title}" (${code}) saved.`);
  };

  const handleShareTemplateWhatsapp = (tpl: GreetingTemplate, targetPartyUid: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(tpl.body).catch(() => {});
    }
    const log: EngagementLog = {
      recordUid: `eng-${Date.now()}`,
      partyUid: targetPartyUid,
      channel: 'WHATSAPP',
      templateCode: tpl.documentNo,
      summary: `[${tpl.documentNo}] ${tpl.title}: ${tpl.body}`,
      eventMs: Date.now(),
      actorName: actorDisplayName,
    };
    setState((prev) => ({ ...prev, engagements: [log, ...prev.engagements] }));
    pushToast(`WhatsApp greeting copied & logged for ${partyName(targetPartyUid)}.`);
  };

  const handleLogCreditReminder = (
    partyUid: string,
    documentNo: string,
    amountText: string,
  ) => {
    const msg = `Vanakkam from Ponmalar Bakery, Anna Nagar. Friendly reminder for invoice ${documentNo} balance ${amountText}. Thank you!`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(msg).catch(() => {});
    }
    const log: EngagementLog = {
      recordUid: `eng-${Date.now()}`,
      partyUid,
      channel: 'WHATSAPP',
      summary: `Payment reminder copied for ${documentNo} (${amountText}): ${msg}`,
      eventMs: Date.now(),
      actorName: actorDisplayName,
    };
    setState((prev) => ({ ...prev, engagements: [log, ...prev.engagements] }));
    pushToast(`WhatsApp reminder copied & logged for ${partyName(partyUid)}.`);
  };

  const handleSaveFeedback = (
    partyUid: string,
    score: 1 | 2 | 3 | 4 | 5,
    note: string,
  ) => {
    const fb: FeedbackRecord = {
      recordUid: `fb-${Date.now()}`,
      partyUid,
      score,
      note,
      eventMs: Date.now(),
      actorName: actorDisplayName,
    };
    setState((prev) => ({ ...prev, feedbacks: [fb, ...prev.feedbacks] }));
    setInteractionModal({ open: false, mode: 'FEEDBACK' });
    pushToast(`Feedback (${score} ★) recorded for ${partyName(partyUid)}.`);
  };

  const handleSaveEngagement = (
    partyUid: string,
    channel: EngagementChannel,
    summary: string,
  ) => {
    const log: EngagementLog = {
      recordUid: `eng-${Date.now()}`,
      partyUid,
      channel,
      summary,
      eventMs: Date.now(),
      actorName: actorDisplayName,
    };
    setState((prev) => ({ ...prev, engagements: [log, ...prev.engagements] }));
    setInteractionModal({ open: false, mode: 'ENGAGEMENT' });
    pushToast(`${channel} engagement logged for ${partyName(partyUid)}.`);
  };

  const handleCreateComplaint = (
    partyUid: string,
    severity: ComplaintSeverity,
    subject: string,
    details: string,
  ) => {
    const cmp: ComplaintRecord = {
      recordUid: `cmp-${Date.now()}`,
      partyUid,
      subject,
      details,
      severity,
      state: 'OPEN',
      eventMs: Date.now(),
      actorName: actorDisplayName,
    };
    setState((prev) => ({ ...prev, complaints: [cmp, ...prev.complaints] }));
    setComplaintOpen(false);
    pushToast(`Complaint logged for ${partyName(partyUid)}.`);
  };

  const handleResolveComplaint = (complaintUid: string, resolution: string) => {
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) =>
        c.recordUid === complaintUid
          ? { ...c, state: 'RESOLVED', resolution, resolvedAtMs: Date.now() }
          : c,
      ),
    }));
    setResolvingComplaint(null);
    pushToast('Customer complaint marked RESOLVED.');
  };

  const handleResetDemoData = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      customers: INITIAL_CUSTOMERS,
      groups: INITIAL_GROUPS,
      groupMembers: INITIAL_GROUP_MEMBERS,
      loyaltyRule: INITIAL_LOYALTY_RULE,
      rewards: INITIAL_REWARDS,
      obligations: INITIAL_OBLIGATIONS,
      templates: INITIAL_TEMPLATES,
      consents: INITIAL_CONSENTS,
      engagements: INITIAL_ENGAGEMENTS,
      feedbacks: INITIAL_FEEDBACKS,
      complaints: INITIAL_COMPLAINTS,
    });
    setSelectedPartyUid(INITIAL_CUSTOMERS[0].partyUid);
    sup.resetSuppliersDemo();
    inv.resetInventoryDemo();
    sales.handlers.resetSalesDemo();
    orders.handlers.resetOrdersDemo();
    purchase.handlers.resetPurchaseDemo();
    returns.handlers.resetReturnsDemo();
    cash.handlers.resetCashDemo();
    expenses.handlers.resetExpensesDemo();
    employees.handlers.resetEmployeesDemo();
    branches.handlers.resetBranchesDemo();
    assets.handlers.resetAssetsDemo();
    admin.handlers.resetAdminDemo();
    reports.handlers.resetReportsDemo();
    pushToast(
      'All 15 live module datasets restored to Ponmalar Bakery demo defaults.',
      'info',
    );
  };

  const badgeCountForTab = (id: SubModuleId): string | null => {
    switch (id) {
      case 'customers_groups':
        return `${activeCustomers.length}`;
      case 'loyalty_credit':
        return `${totalLoyaltyPoints} pts`;
      case 'engagement_feedback':
        return openComplaintsCount > 0
          ? `${openComplaintsCount} open`
          : `${state.templates.length}`;
      default:
        return null;
    }
  };

  const badgeCountForSupplierTab = (id: SupplierSubModuleId): string | null => {
    switch (id) {
      case 'directory_catalog':
        return sup.pendingInboundCount > 0
          ? `${sup.pendingInboundCount} rev`
          : `${sup.state.suppliers.length}`;
      case 'sourcing_orders':
        return sup.openPosCount > 0 ? `${sup.openPosCount} PO` : `${sup.state.rfqs.length}`;
      case 'payables_performance':
        return sup.overduePayablesCount > 0
          ? `${sup.overduePayablesCount} due`
          : `${sup.state.payables.length}`;
      default:
        return null;
    }
  };

  const badgeCountForInventoryTab = (id: InventorySubModuleId): string | null => {
    switch (id) {
      case 'products_categories':
        return `${inv.state.products.length}`;
      case 'balance_count':
        return inv.pendingAdjustmentsCount > 0
          ? `${inv.pendingAdjustmentsCount} rev`
          : `${inv.state.reservations.filter((r) => r.state === 'ACTIVE').length} rsv`;
      case 'ledger_reorder':
        return inv.lowStockProducts.length > 0
          ? `${inv.lowStockProducts.length} low`
          : `${inv.state.ledger.length}`;
      default:
        return null;
    }
  };

  const badgeCountForSalesTab = (id: SalesSubModuleId): string | null => {
    switch (id) {
      case 'billing':
        return sales.pos.cart.length > 0
          ? `${sales.pos.cart.reduce((s, i) => s + i.qty, 0)} cart`
          : sales.metrics.heldCount > 0
            ? `${sales.metrics.heldCount} held`
            : null;
      case 'quotes_recurring':
        return `${sales.metrics.openQuotesCount + sales.metrics.activeRecurringCount}`;
      case 'history_payments':
        return sales.metrics.pendingVerifyPayments.length > 0
          ? `${sales.metrics.pendingVerifyPayments.length} upi`
          : `${sales.state.invoices.length}`;
      default:
        return null;
    }
  };

  const badgeCountForOrdersTab = (id: OrdersSubModuleId): string | null => {
    switch (id) {
      case 'new_live':
        return orders.metrics.openOrdersCount > 0 ? `${orders.metrics.openOrdersCount} open` : null;
      case 'tables_kitchen':
        return orders.metrics.delayedOrders.length > 0
          ? `${orders.metrics.delayedOrders.length} late`
          : `${orders.metrics.occupiedCount}/${orders.metrics.activeTablesCount}`;
      case 'history':
        return `${orders.state.orders.length}`;
      default:
        return null;
    }
  };

  const badgeCountForPurchaseTab = (id: PurchaseSubModuleId): string | null => {
    switch (id) {
      case 'planning_orders':
        return purchase.metrics.pendingPrCount > 0
          ? `${purchase.metrics.pendingPrCount} PR`
          : `${purchase.metrics.openOrdersCount} PO`;
      case 'receiving_invoices':
        return purchase.metrics.invoiceExceptionsCount > 0
          ? `${purchase.metrics.invoiceExceptionsCount} exc`
          : purchase.metrics.pendingGrnCount > 0
            ? `${purchase.metrics.pendingGrnCount} grn`
            : `${purchase.state.invoices.length}`;
      case 'history':
        return `${purchase.state.audits.length}`;
      default:
        return null;
    }
  };

  const badgeCountForReturnsTab = (id: ReturnsSubModuleId): string | null => {
    switch (id) {
      case 'returns_refunds':
        return returns.metrics.outstandingRefundCount > 0
          ? `${returns.metrics.outstandingRefundCount} due`
          : `${returns.state.cases.length}`;
      case 'exchanges_damaged':
        return returns.metrics.pendingInspectionCount > 0
          ? `${returns.metrics.pendingInspectionCount} qc`
          : `${returns.metrics.exchangesCount}`;
      case 'approvals_history':
        return returns.metrics.pendingApprovalsCount > 0
          ? `${returns.metrics.pendingApprovalsCount} rev`
          : `${returns.state.audits.length}`;
      default:
        return null;
    }
  };

  const badgeCountForCashTab = (id: CashSubModuleId): string | null => {
    switch (id) {
      case 'register_shifts':
        return cash.metrics.pendingVarianceSessions.length > 0
          ? `${cash.metrics.pendingVarianceSessions.length} var`
          : cash.metrics.pendingHandovers.length > 0
            ? `${cash.metrics.pendingHandovers.length} hnd`
            : `${cash.metrics.openSessions.length} open`;
      case 'payments_transfers':
        return cash.metrics.pendingTransfers.length + cash.metrics.pendingBankSettlements.length > 0
          ? `${cash.metrics.pendingTransfers.length + cash.metrics.pendingBankSettlements.length} xfr`
          : `${cash.state.transfers.length}`;
      case 'cash_book':
        return `${cash.state.entries.length}`;
      default:
        return null;
    }
  };

  const badgeCountForExpensesTab = (id: ExpensesSubModuleId): string | null => {
    switch (id) {
      case 'entry_claims':
        return expenses.metrics.pendingClaims.length > 0
          ? `${expenses.metrics.pendingClaims.length} clm`
          : `${expenses.state.expenses.length}`;
      case 'recurring_bills':
        return expenses.metrics.overdueBillsCount > 0
          ? `${expenses.metrics.overdueBillsCount} due`
          : `${expenses.metrics.unpaidBillsCount} bill`;
      case 'approvals_budgets':
        return expenses.metrics.totalPendingApprovals > 0
          ? `${expenses.metrics.totalPendingApprovals} rev`
          : expenses.metrics.overBudgetCount > 0
            ? `${expenses.metrics.overBudgetCount} cap`
            : `${expenses.state.budgets.length}`;
      default:
        return null;
    }
  };

  const badgeCountForEmployeesTab = (id: EmployeesSubModuleId): string | null => {
    switch (id) {
      case 'directory_attendance':
        return employees.metrics.pendingLeavesCount > 0
          ? `${employees.metrics.pendingLeavesCount} lv`
          : `${employees.metrics.onDutyNowCount} duty`;
      case 'payroll_incentives':
        return employees.metrics.draftPayrollCount + employees.metrics.pendingAttributionCount > 0
          ? `${employees.metrics.draftPayrollCount + employees.metrics.pendingAttributionCount} rev`
          : `${employees.state.payLines.length}`;
      case 'documents_offboarding':
        return employees.metrics.pendingOffboardingCount > 0
          ? `${employees.metrics.pendingOffboardingCount} exit`
          : `${employees.state.documents.length}`;
      default:
        return null;
    }
  };

  const badgeCountForBranchesTab = (id: BranchesSubModuleId): string | null => {
    switch (id) {
      case 'profile_devices_staff':
        return `${branches.metrics.activeDevicesCount}/6`;
      case 'config_transfers':
        return branches.metrics.pendingInboundCount > 0
          ? `${branches.metrics.pendingInboundCount} in`
          : `${branches.state.stockTransfers.length}`;
      case 'performance_audit':
        return `${branches.state.audits.length}`;
      default:
        return null;
    }
  };

  const badgeCountForAssetsTab = (id: AssetsSubModuleId): string | null => {
    switch (id) {
      case 'overview':
        return assets.metrics.activeAlertsCount > 0 ? `${assets.metrics.activeAlertsCount} alt` : null;
      case 'register_custody':
        return `${assets.state.assets.length}`;
      case 'maintenance_amc':
        return assets.metrics.openWorkOrdersCount > 0
          ? `${assets.metrics.openWorkOrdersCount} wo`
          : `${assets.metrics.activeAmcCount} amc`;
      default:
        return null;
    }
  };

  const badgeCountForAdminTab = (id: AdministrationSubModuleId): string | null => {
    switch (id) {
      case 'data_backup_sync':
        return admin.metrics.totalSyncAttention > 0
          ? `${admin.metrics.totalSyncAttention} sync`
          : `${admin.metrics.backupsCount} bkp`;
      case 'access_license':
        return `${admin.metrics.licenseDaysRemaining}d`;
      default:
        return null;
    }
  };

  const badgeCountForReportsTab = (id: ReportsSubModuleId): string | null => {
    switch (id) {
      case 'overview_sales':
        return `${reports.state.favourites.length} ★`;
      case 'people_trends_studio':
        return `${reports.state.savedCustomReports.length} cus`;
      default:
        return null;
    }
  };

  const dashboardLiveMetrics: DashboardLiveMetrics = useMemo(() => {
    let cashPaise = 0;
    let upiPaise = 0;
    let cardPaise = 0;
    let creditPaise = 0;

    sales.state.invoices.forEach((i) => {
      if (i.paymentMethod === 'CASH') cashPaise += i.paidPaise;
      else if (i.paymentMethod === 'UPI') upiPaise += i.paidPaise;
      else if (i.paymentMethod === 'CARD') cardPaise += i.paidPaise;
      if (i.balancePaise > 0) creditPaise += i.balancePaise;
    });

    const collectionsPaise = sales.state.payments
      .filter((p) => p.state === 'VERIFIED')
      .reduce((s, p) => s + p.amountPaise, 0);

    const attentionItems: DashboardAttentionItem[] = [];
    if (orders.metrics.delayedOrders.length > 0) {
      attentionItems.push({
        id: 'att-orders-delayed',
        severity: 'critical',
        title: `${orders.metrics.delayedOrders.length} active kitchen order delayed >20 mins`,
        subtitle: 'Check Kitchen KOT progress or assign rush priority in Orders & Tables',
        targetModule: 'orders',
        actionLabel: 'Open KOT',
      });
    }
    if (purchase.metrics.invoiceExceptionsCount > 0 || purchase.metrics.pendingGrnCount > 0) {
      attentionItems.push({
        id: 'att-purchase-exc',
        severity: 'warning',
        title: `${purchase.metrics.pendingGrnCount} GRN pending stock approval · ${purchase.metrics.invoiceExceptionsCount} invoice variance`,
        subtitle: 'Approve Goods Receipt or resolve 3-way match variance in Purchase',
        targetModule: 'purchase',
        actionLabel: 'Review Purchase',
      });
    }
    if (returns.metrics.pendingApprovalsCount > 0 || returns.metrics.pendingRefundConfirmCount > 0) {
      attentionItems.push({
        id: 'att-returns-rev',
        severity: 'warning',
        title: `${returns.metrics.pendingApprovalsCount} return awaiting approval · ${returns.metrics.pendingRefundConfirmCount} UPI refund to confirm`,
        subtitle: 'Resolve supervisor return queue and refund confirmations in Returns & Refunds',
        targetModule: 'returns',
        actionLabel: 'Open Returns',
      });
    }
    if (sales.metrics.pendingVerifyPayments.length > 0) {
      attentionItems.push({
        id: 'att-upi-verify',
        severity: 'warning',
        title: `${sales.metrics.pendingVerifyPayments.length} UPI / Card receipts awaiting verification`,
        subtitle: `Match UTR numbers before end-of-shift cash reconciliation`,
        targetModule: 'sales',
        actionLabel: 'Verify UPI',
      });
    }
    if (inv.negativeProducts.length > 0) {
      attentionItems.push({
        id: 'att-neg-stock',
        severity: 'critical',
        title: `${inv.negativeProducts.length} SKU has negative on-hand balance (${inv.negativeProducts[0].name}: ${inv.negativeProducts[0].onHandQty})`,
        subtitle: 'Post count adjustment or purchase receipt to clear negative stock',
        targetModule: 'inventory',
        actionLabel: 'Fix Stock',
      });
    }
    if (inv.lowStockProducts.length > 0) {
      attentionItems.push({
        id: 'att-low-stock',
        severity: 'warning',
        title: `${inv.lowStockProducts.length} SKUs at or below reorder threshold`,
        subtitle: 'Review reorder alerts & trigger supplier RFQ replenishment',
        targetModule: 'inventory',
        actionLabel: 'Reorder Watch',
      });
    }
    if (openComplaintsCount > 0) {
      attentionItems.push({
        id: 'att-complaints',
        severity: 'info',
        title: `${openComplaintsCount} open customer complaint needs resolution`,
        subtitle: 'Respond to bakery order feedback in Engagement & Feedback',
        targetModule: 'customers',
        actionLabel: 'Open Inbox',
      });
    }
    if (cash.metrics.overLimitSessions.length > 0 || cash.metrics.pendingVarianceSessions.length > 0) {
      attentionItems.push({
        id: 'att-cash-controls',
        severity: 'critical',
        title: `${cash.metrics.overLimitSessions.length} drawer above safe-drop limit · ${cash.metrics.pendingVarianceSessions.length} blind-close variance`,
        subtitle: 'Drop excess cash to safe or approve register variance in Cash Handling',
        targetModule: 'cash',
        actionLabel: 'Open Cash',
      });
    }
    if (expenses.metrics.overdueBillsCount > 0 || expenses.metrics.totalPendingApprovals > 0) {
      attentionItems.push({
        id: 'att-expenses-due',
        severity: 'warning',
        title: `${expenses.metrics.overdueBillsCount} overdue utility bill · ${expenses.metrics.totalPendingApprovals} expense/claim awaiting approval`,
        subtitle: 'Settle overdue TANGEDCO/vendor bills or review claims in Expenses',
        targetModule: 'expenses',
        actionLabel: 'Review Expenses',
      });
    }
    if (employees.metrics.pendingLeavesCount > 0 || employees.metrics.pendingAttributionCount > 0) {
      attentionItems.push({
        id: 'att-employees-hr',
        severity: 'info',
        title: `${employees.metrics.pendingLeavesCount} pending leave request · ${employees.metrics.pendingAttributionCount} commission review`,
        subtitle: 'Approve staff leave and incentive attributions in Employees',
        targetModule: 'employees',
        actionLabel: 'Open Staff HR',
      });
    }
    if (assets.metrics.outOfServiceCount > 0 || assets.metrics.overdueServiceCount > 0) {
      attentionItems.push({
        id: 'att-assets-maint',
        severity: 'critical',
        title: `${assets.metrics.outOfServiceCount} equipment out of service · ${assets.metrics.overdueServiceCount} overdue service`,
        subtitle: 'Track repair work orders and AMC renewals in Assets & Maintenance',
        targetModule: 'assets',
        actionLabel: 'Open Assets',
      });
    }
    if (branches.metrics.pendingInboundCount > 0 || admin.metrics.totalSyncAttention > 0) {
      attentionItems.push({
        id: 'att-branch-sync',
        severity: 'warning',
        title: `${branches.metrics.pendingInboundCount} inbound branch transfer · ${admin.metrics.totalSyncAttention} sync queue item`,
        subtitle: 'Verify inbound bakery stock receipt or flush sync queue in Administration',
        targetModule: branches.metrics.pendingInboundCount > 0 ? 'branches' : 'administration',
        actionLabel: branches.metrics.pendingInboundCount > 0 ? 'Receive Transfer' : 'Sync Engine',
      });
    }
    if (sup.pendingInboundCount > 0 || sup.overduePayablesCount > 0) {
      attentionItems.push({
        id: 'att-suppliers',
        severity: 'info',
        title: `${sup.pendingInboundCount} supplier offers to review · ${sup.overduePayablesCount} overdue payables`,
        subtitle: 'Check vendor review queue and due statements',
        targetModule: 'suppliers',
        actionLabel: 'Review Vendors',
      });
    }

    return {
      todaySalesPaise: sales.metrics.todayPostedSalesPaise,
      todayBillCount: sales.metrics.todayPostedBillCount,
      upiPendingPaise: sales.metrics.pendingVerifyTotalPaise,
      billsNeedingReview:
        sales.metrics.pendingVerifyPayments.length +
        inv.pendingAdjustmentsCount +
        purchase.metrics.invoiceExceptionsCount +
        returns.metrics.pendingApprovalsCount +
        cash.metrics.totalPendingApprovals +
        expenses.metrics.totalPendingApprovals,
      collectionsPaise,
      paidExpensesPaise: expenses.metrics.totalRecognizedPaise,
      purchasesPaise: Math.max(1850000, purchase.metrics.postedInvoicesPaise),
      cashDrawerPaise: cash.metrics.totalExpectedInOpenDrawersPaise,
      estimatedCogsPaise: Math.round(sales.metrics.todayPostedSalesPaise * 0.49),
      paymentMix: [
        { name: 'Cash', valueRupees: Math.round(cashPaise / 100), color: '#10B981' },
        { name: 'UPI Verified', valueRupees: Math.round(upiPaise / 100), color: '#2563EB' },
        { name: 'Card', valueRupees: Math.round(cardPaise / 100), color: '#6366F1' },
        { name: 'Credit / Pending', valueRupees: Math.round(creditPaise / 100), color: '#F59E0B' },
      ],
      attentionItems,
    };
  }, [
    admin.metrics.totalSyncAttention,
    assets.metrics.outOfServiceCount,
    assets.metrics.overdueServiceCount,
    branches.metrics.pendingInboundCount,
    cash.metrics.overLimitSessions.length,
    cash.metrics.pendingVarianceSessions.length,
    cash.metrics.totalExpectedInOpenDrawersPaise,
    cash.metrics.totalPendingApprovals,
    employees.metrics.pendingAttributionCount,
    employees.metrics.pendingLeavesCount,
    expenses.metrics.overdueBillsCount,
    expenses.metrics.totalPendingApprovals,
    expenses.metrics.totalRecognizedPaise,
    inv.lowStockProducts.length,
    inv.negativeProducts,
    inv.pendingAdjustmentsCount,
    openComplaintsCount,
    orders.metrics.delayedOrders.length,
    purchase.metrics.invoiceExceptionsCount,
    purchase.metrics.pendingGrnCount,
    purchase.metrics.postedInvoicesPaise,
    returns.metrics.pendingApprovalsCount,
    returns.metrics.pendingRefundConfirmCount,
    sales.metrics,
    sales.state.invoices,
    sales.state.payments,
    sup.overduePayablesCount,
    sup.pendingInboundCount,
  ]);

  const handleDashboardQuickAction = useCallback(
    (
      action:
        | 'new_bill'
        | 'add_product'
        | 'stock_adjust'
        | 'low_stock'
        | 'add_customer'
        | 'add_supplier'
        | 'prepare_rfq'
        | 'collect_payment',
    ) => {
      switch (action) {
        case 'new_bill':
          openModule('sales');
          sales.setActiveTab('billing');
          break;
        case 'add_product':
          openModule('inventory');
          inv.setActiveTab('products_categories');
          inv.setProductModal({ open: true, existing: null });
          break;
        case 'stock_adjust':
          openModule('inventory');
          inv.navigate('balance_count', 'count_adjust');
          break;
        case 'low_stock':
          openModule('inventory');
          inv.navigate('ledger_reorder', 'reorder');
          break;
        case 'add_customer':
          openModule('customers');
          setCustomerModal({ open: true, existing: null });
          break;
        case 'add_supplier':
          openModule('suppliers');
          sup.modals.setSupplierFormModal({ open: true, existing: null });
          break;
        case 'prepare_rfq':
          openModule('suppliers');
          sup.setActiveTab('sourcing_orders');
          sup.modals.setRfqOpen(true);
          break;
        case 'collect_payment':
          openModule('sales');
          sales.setHistorySection('payments');
          sales.setActiveTab('history_payments');
          break;
      }
    },
    [inv, openModule, sales, sup],
  );

  const handleReplenishmentHandoff = useCallback(
    (productName: string, qty: number) => {
      openModule('suppliers');
      sup.setActiveTab('sourcing_orders');
      sup.modals.setRfqOpen(true);
      pushToast(
        `Replenishment handoff ready: RFQ opened for ${qty} units of ${productName}.`,
        'info',
      );
    },
    [openModule, pushToast, sup],
  );

  const currentModuleDef = getModuleById(activeModule);

  const activeSubModules: ActiveSubModuleItem[] = useMemo(() => {
    if (activeModule === 'dashboard') {
      return DASHBOARD_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge:
          m.id === 'overview' && dashboardLiveMetrics.attentionItems.length > 0
            ? `${dashboardLiveMetrics.attentionItems.length}`
            : null,
        isAlert: m.id === 'overview' && inv.negativeProducts.length > 0,
      }));
    }
    if (activeModule === 'inventory') {
      return INVENTORY_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForInventoryTab(m.id),
        isAlert:
          (m.id === 'ledger_reorder' && inv.lowStockProducts.length > 0) ||
          (m.id === 'balance_count' && inv.pendingAdjustmentsCount > 0),
      }));
    }
    if (activeModule === 'sales') {
      return SALES_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForSalesTab(m.id),
        isAlert:
          m.id === 'history_payments' && sales.metrics.pendingVerifyPayments.length > 0,
      }));
    }
    if (activeModule === 'orders') {
      return ORDERS_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForOrdersTab(m.id),
        isAlert: m.id === 'tables_kitchen' && orders.metrics.delayedOrders.length > 0,
      }));
    }
    if (activeModule === 'purchase') {
      return PURCHASE_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForPurchaseTab(m.id),
        isAlert:
          (m.id === 'receiving_invoices' &&
            (purchase.metrics.invoiceExceptionsCount > 0 ||
              purchase.metrics.pendingGrnCount > 0)) ||
          (m.id === 'planning_orders' && purchase.metrics.pendingPrCount > 0),
      }));
    }
    if (activeModule === 'returns') {
      return RETURNS_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForReturnsTab(m.id),
        isAlert:
          (m.id === 'approvals_history' && returns.metrics.pendingApprovalsCount > 0) ||
          (m.id === 'returns_refunds' && returns.metrics.pendingRefundConfirmCount > 0),
      }));
    }
    if (activeModule === 'cash') {
      return CASH_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForCashTab(m.id),
        isAlert:
          (m.id === 'register_shifts' &&
            (cash.metrics.pendingVarianceSessions.length > 0 ||
              cash.metrics.overLimitSessions.length > 0)) ||
          (m.id === 'payments_transfers' && cash.metrics.pendingTransfers.length > 0),
      }));
    }
    if (activeModule === 'expenses') {
      return EXPENSES_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForExpensesTab(m.id),
        isAlert:
          (m.id === 'recurring_bills' && expenses.metrics.overdueBillsCount > 0) ||
          (m.id === 'approvals_budgets' &&
            (expenses.metrics.totalPendingApprovals > 0 || expenses.metrics.overBudgetCount > 0)),
      }));
    }
    if (activeModule === 'employees') {
      return EMPLOYEES_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForEmployeesTab(m.id),
        isAlert:
          (m.id === 'directory_attendance' && employees.metrics.pendingLeavesCount > 0) ||
          (m.id === 'payroll_incentives' && employees.metrics.pendingAttributionCount > 0) ||
          (m.id === 'documents_offboarding' && employees.metrics.pendingOffboardingCount > 0),
      }));
    }
    if (activeModule === 'branches') {
      return BRANCHES_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForBranchesTab(m.id),
        isAlert:
          (m.id === 'config_transfers' &&
            (branches.metrics.pendingInboundCount > 0 || branches.metrics.discrepancyCount > 0)) ||
          (m.id === 'overview' && branches.metrics.unreadNoticesCount > 0),
      }));
    }
    if (activeModule === 'assets') {
      return ASSETS_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForAssetsTab(m.id),
        isAlert:
          (m.id === 'overview' && assets.metrics.activeAlertsCount > 0) ||
          (m.id === 'maintenance_amc' && assets.metrics.openWorkOrdersCount > 0),
      }));
    }
    if (activeModule === 'administration') {
      return ADMIN_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForAdminTab(m.id),
        isAlert: m.id === 'data_backup_sync' && admin.metrics.totalSyncAttention > 0,
      }));
    }
    if (activeModule === 'reports') {
      return REPORTS_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForReportsTab(m.id),
        isAlert: false,
      }));
    }
    if (activeModule === 'customers') {
      return SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForTab(m.id),
        isAlert: m.id === 'engagement_feedback' && openComplaintsCount > 0,
      }));
    }
    if (activeModule === 'suppliers') {
      return SUPPLIER_SUB_MODULES.map((m) => ({
        id: m.id,
        label: m.label,
        caption: m.caption,
        shortcut: m.shortcut,
        icon: m.icon,
        badge: badgeCountForSupplierTab(m.id),
        isAlert:
          (m.id === 'payables_performance' && sup.overduePayablesCount > 0) ||
          (m.id === 'directory_catalog' && sup.pendingInboundCount > 0),
      }));
    }
    return currentModuleDef.plannedSubModules.map((s, idx) => ({
      id: `planned-${idx}`,
      label: s.label,
      caption: s.caption,
      shortcut: `Alt+${idx + 1}`,
      icon: currentModuleDef.icon,
      badge: null,
    }));
  }, [
    activeModule,
    activeCustomers.length,
    totalLoyaltyPoints,
    openComplaintsCount,
    state.templates.length,
    sup.pendingInboundCount,
    sup.openPosCount,
    sup.overduePayablesCount,
    sup.state.suppliers.length,
    sup.state.rfqs.length,
    sup.state.payables.length,
    inv.state.products.length,
    inv.state.reservations,
    inv.state.ledger.length,
    inv.lowStockProducts.length,
    inv.negativeProducts.length,
    inv.pendingAdjustmentsCount,
    sales.pos.cart,
    sales.metrics,
    sales.state.invoices.length,
    orders.metrics,
    orders.state.orders.length,
    purchase.metrics,
    purchase.state.invoices.length,
    purchase.state.audits.length,
    returns.metrics,
    returns.state.cases.length,
    returns.state.audits.length,
    cash.metrics,
    cash.state.entries.length,
    cash.state.transfers.length,
    expenses.metrics,
    expenses.state.expenses.length,
    expenses.state.budgets.length,
    employees.metrics,
    employees.state.payLines.length,
    employees.state.documents.length,
    branches.metrics,
    branches.state.stockTransfers.length,
    branches.state.audits.length,
    assets.metrics,
    assets.state.assets.length,
    admin.metrics,
    reports.state.favourites.length,
    reports.state.savedCustomReports.length,
    dashboardLiveMetrics.attentionItems.length,
    currentModuleDef,
  ]);

  const activeSubModuleId =
    activeModule === 'dashboard'
      ? dashboardTab
      : activeModule === 'inventory'
        ? inv.activeTab
        : activeModule === 'sales'
          ? sales.activeTab
          : activeModule === 'orders'
            ? orders.activeTab
            : activeModule === 'purchase'
              ? purchase.activeTab
              : activeModule === 'returns'
                ? returns.activeTab
                : activeModule === 'cash'
                  ? cash.activeTab
                  : activeModule === 'expenses'
                    ? expenses.activeTab
                    : activeModule === 'employees'
                      ? employees.activeTab
                      : activeModule === 'branches'
                        ? branches.activeTab
                        : activeModule === 'assets'
                          ? assets.activeTab
                          : activeModule === 'administration'
                            ? admin.activeTab
                            : activeModule === 'reports'
                              ? reports.activeTab
                              : activeModule === 'customers'
                                ? activeTab
                                : activeModule === 'suppliers'
                                  ? sup.activeTab
                                  : 'planned-0';

  const currentTabLabel =
    activeModule === 'dashboard'
      ? DASHBOARD_SUB_MODULES.find((m) => m.id === dashboardTab)?.label || 'Overview'
      : activeModule === 'inventory'
        ? INVENTORY_SUB_MODULES.find((m) => m.id === inv.activeTab)?.label || 'Overview'
        : activeModule === 'sales'
          ? SALES_SUB_MODULES.find((m) => m.id === sales.activeTab)?.label || 'Overview'
          : activeModule === 'orders'
            ? ORDERS_SUB_MODULES.find((m) => m.id === orders.activeTab)?.label || 'Overview'
            : activeModule === 'purchase'
              ? PURCHASE_SUB_MODULES.find((m) => m.id === purchase.activeTab)?.label || 'Overview'
              : activeModule === 'returns'
                ? RETURNS_SUB_MODULES.find((m) => m.id === returns.activeTab)?.label || 'Overview'
                : activeModule === 'cash'
                  ? CASH_SUB_MODULES.find((m) => m.id === cash.activeTab)?.label || 'Overview'
                  : activeModule === 'expenses'
                    ? EXPENSES_SUB_MODULES.find((m) => m.id === expenses.activeTab)?.label || 'Overview'
                    : activeModule === 'employees'
                      ? EMPLOYEES_SUB_MODULES.find((m) => m.id === employees.activeTab)?.label || 'Overview'
                      : activeModule === 'branches'
                        ? BRANCHES_SUB_MODULES.find((m) => m.id === branches.activeTab)?.label || 'Overview'
                        : activeModule === 'assets'
                          ? ASSETS_SUB_MODULES.find((m) => m.id === assets.activeTab)?.label || 'Overview & Alerts'
                          : activeModule === 'administration'
                            ? ADMIN_SUB_MODULES.find((m) => m.id === admin.activeTab)?.label || 'Overview & Health'
                            : activeModule === 'reports'
                              ? REPORTS_SUB_MODULES.find((m) => m.id === reports.activeTab)?.label || 'Catalog, Sales & Profit'
                              : activeModule === 'customers'
                                ? SUB_MODULES.find((m) => m.id === activeTab)?.label || 'Overview'
                                : activeModule === 'suppliers'
                                  ? SUPPLIER_SUB_MODULES.find((m) => m.id === sup.activeTab)?.label || 'Overview'
                                  : 'Module Blueprint';

  // Filter active module sub-modules strictly by RBAC capabilities
  const visibleSubModules = useMemo(
    () => activeSubModules.filter((item) => rbac.canViewSubModule(activeModule, item.id)),
    [activeModule, activeSubModules, rbac],
  );

  const handleSelectSubModule = useCallback(
    (id: string) => {
      if (activeModule === 'dashboard') setDashboardTab(id as DashboardSubModuleId);
      else if (activeModule === 'inventory') inv.setActiveTab(id as InventorySubModuleId);
      else if (activeModule === 'sales') sales.setActiveTab(id as SalesSubModuleId);
      else if (activeModule === 'orders') orders.setActiveTab(id as OrdersSubModuleId);
      else if (activeModule === 'purchase') purchase.setActiveTab(id as PurchaseSubModuleId);
      else if (activeModule === 'returns') returns.setActiveTab(id as ReturnsSubModuleId);
      else if (activeModule === 'cash') cash.setActiveTab(id as CashSubModuleId);
      else if (activeModule === 'expenses') expenses.setActiveTab(id as ExpensesSubModuleId);
      else if (activeModule === 'employees') employees.setActiveTab(id as EmployeesSubModuleId);
      else if (activeModule === 'branches') branches.setActiveTab(id as BranchesSubModuleId);
      else if (activeModule === 'assets') assets.setActiveTab(id as AssetsSubModuleId);
      else if (activeModule === 'administration') admin.setActiveTab(id as AdministrationSubModuleId);
      else if (activeModule === 'reports') reports.setActiveTab(id as ReportsSubModuleId);
      else if (activeModule === 'customers') setActiveTab(id as SubModuleId);
      else if (activeModule === 'suppliers') sup.setActiveTab(id as SupplierSubModuleId);
    },
    [
      activeModule,
      admin,
      assets,
      branches,
      cash,
      employees,
      expenses,
      inv,
      orders,
      purchase,
      reports,
      returns,
      sales,
      sup,
    ],
  );

  // Auto-fallback to first permitted sub-module if the current sub-module becomes hidden
  useEffect(() => {
    if (
      visibleSubModules.length > 0 &&
      !visibleSubModules.some((item) => item.id === activeSubModuleId)
    ) {
      handleSelectSubModule(visibleSubModules[0].id);
    }
  }, [activeSubModuleId, handleSelectSubModule, visibleSubModules]);

  const quickJumpModules = useMemo(() => {
    const q = quickJumpQuery.trim().toLowerCase();
    return KALLAH_MODULES.filter(
      (m) =>
        rbac.canViewModule(m.id) &&
        (!q || `${m.title} ${m.group} ${m.description}`.toLowerCase().includes(q)),
    ).slice(0, 6);
  }, [quickJumpQuery, rbac]);

  const quickJumpProducts = useMemo(() => {
    if (!rbac.canViewModule('inventory')) return [];
    const q = quickJumpQuery.trim().toLowerCase();
    return inv.state.products
      .filter((p) => !q || `${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(q))
      .slice(0, 4);
  }, [inv.state.products, quickJumpQuery, rbac]);

  const quickJumpCustomers = useMemo(() => {
    if (!rbac.canViewModule('customers')) return [];
    const q = quickJumpQuery.trim().toLowerCase();
    return activeCustomers
      .filter(
        (c) =>
          !q ||
          `${c.name} ${c.phone} ${c.taxNumber}`.toLowerCase().includes(q),
      )
      .slice(0, 4);
  }, [activeCustomers, quickJumpQuery, rbac]);

  const quickJumpSuppliers = useMemo(() => {
    if (!rbac.canViewModule('suppliers')) return [];
    const q = quickJumpQuery.trim().toLowerCase();
    return sup.state.suppliers
      .filter(
        (s) =>
          !q ||
          `${s.name} ${s.phone} ${s.taxNumber} ${s.category}`.toLowerCase().includes(q),
      )
      .slice(0, 4);
  }, [sup.state.suppliers, quickJumpQuery, rbac]);

  const liveSummaryByModule: Partial<Record<PosModuleId, string>> = useMemo(
    () => ({
      dashboard: `${sales.metrics.todayPostedBillCount} today bills · ${dashboardLiveMetrics.attentionItems.length} alerts`,
      inventory: `${inv.state.products.length} SKUs · ${inv.lowStockProducts.length} low stock · ${inv.pendingAdjustmentsCount} rev`,
      sales: `${sales.state.invoices.length} bills · ${sales.metrics.pendingVerifyPayments.length} UPI verify · ${sales.metrics.heldCount} held`,
      orders: `${orders.metrics.openOrdersCount} open · ${orders.metrics.occupiedCount}/${orders.metrics.activeTablesCount} tables · ${orders.metrics.delayedOrders.length} late`,
      purchase: `${purchase.metrics.openOrdersCount} open POs · ${purchase.metrics.pendingGrnCount} GRN rev · ${purchase.metrics.invoiceExceptionsCount} exc`,
      returns: `${returns.state.cases.length} cases · ${returns.metrics.pendingApprovalsCount} pending · ${returns.metrics.outstandingRefundCount} refunds`,
      cash: `${cash.metrics.openSessions.length} open drawer · ${cash.metrics.pendingVarianceSessions.length} var · ${cash.metrics.pendingTransfers.length} xfr`,
      expenses: `${expenses.state.expenses.length} vouchers · ${expenses.metrics.overdueBillsCount} overdue · ${expenses.metrics.totalPendingApprovals} rev`,
      employees: `${employees.metrics.onDutyNowCount}/${employees.metrics.activeStaffCount} on duty · ${employees.metrics.pendingLeavesCount} leaves · ${employees.metrics.draftPayrollCount} draft pay`,
      branches: `BR-CHN-01 · ${branches.metrics.activeDevicesCount}/6 devices · ${branches.metrics.pendingInboundCount} inbound`,
      assets: `${assets.state.assets.length} equip · ${assets.metrics.outOfServiceCount} down · ${assets.metrics.openWorkOrdersCount} WO`,
      administration: `${admin.metrics.backupsCount} backups · ${admin.metrics.totalSyncAttention} sync · ${admin.metrics.licenseDaysRemaining}d plan`,
      reports: `Live P&L · GST · ${reports.state.savedCustomReports.length} custom · ${reports.state.runHistory.length} runs`,
      customers: `${activeCustomers.length} profiles · ${totalLoyaltyPoints} pts · ${openComplaintsCount} open`,
      suppliers: `${sup.state.suppliers.length} vendors · ${sup.openPosCount} open POs · ${sup.pendingInboundCount} reviews`,
    }),
    [
      activeCustomers.length,
      totalLoyaltyPoints,
      openComplaintsCount,
      sup.state.suppliers.length,
      sup.openPosCount,
      sup.pendingInboundCount,
      inv.state.products.length,
      inv.lowStockProducts.length,
      inv.pendingAdjustmentsCount,
      sales.state.invoices.length,
      sales.metrics,
      orders.metrics,
      purchase.metrics,
      returns.state.cases.length,
      returns.metrics,
      cash.metrics,
      expenses.state.expenses.length,
      expenses.metrics,
      employees.metrics,
      branches.metrics,
      assets.state.assets.length,
      assets.metrics,
      admin.metrics,
      reports.state.savedCustomReports.length,
      reports.state.runHistory.length,
      dashboardLiveMetrics.attentionItems.length,
    ],
  );

  const isSimulatedDevice = deviceViewport === 'mobile' || deviceViewport === 'tablet';
  const canWrite = rbac.canUseFeature('createEditRecords');

  return (
    <DeviceViewportContext.Provider value={effectiveDevice}>
    <div
      className={`h-screen w-screen overflow-hidden flex flex-col ${
        isSimulatedDevice
          ? 'bg-slate-200 dark:bg-[#050810]'
          : 'bg-[#F5F7FA] dark:bg-[#0B1120]'
      } text-slate-900 dark:text-slate-100`}
    >
      {/* Top Flutter Device Preview Bar (shown only when testing Tablet/Mobile frame on Desktop) */}
      {isSimulatedDevice && (
        <div className="h-11 shrink-0 bg-[#0F172A] text-slate-100 border-b border-slate-800 px-4 flex items-center justify-between gap-3 text-xs select-none">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-display font-bold text-white whitespace-nowrap">
              Flutter Responsive Preview
            </span>
            <span className="text-slate-500 hidden sm:inline">·</span>
            <span className="text-slate-400 font-mono text-[11px] hidden sm:inline">
              {deviceViewport === 'mobile' ? 'Mobile 402px (BottomBar + Drawer)' : 'Tablet 834px (NavigationRail + Strip)'}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Quick 4-User Role Switcher during device preview */}
            <div className="hidden md:flex items-center gap-1 p-0.5 rounded-md bg-slate-800">
              {USER_ROLE_PROFILES.map((prof) => (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => rbac.switchUserRole(prof.id)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                    rbac.userRole === prof.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {prof.shortLabel}
                </button>
              ))}
            </div>

            {rbac.canUseFeature('manageRbacPolicy') && (
              <button
                type="button"
                onClick={handleOpenRbacControl}
                className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-blue-300"
              >
                <SlidersHorizontal className="w-3 h-3" />
                RBAC Matrix
              </button>
            )}

            <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-800">
              <button
                type="button"
                onClick={() => setDeviceViewport('auto')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium text-slate-300 hover:text-white hover:bg-slate-700"
              >
                <Monitor className="w-3.5 h-3.5" />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setDeviceViewport('tablet')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium ${
                  deviceViewport === 'tablet'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
              >
                <Tablet className="w-3.5 h-3.5" />
                Tablet
              </button>
              <button
                type="button"
                onClick={() => setDeviceViewport('mobile')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium ${
                  deviceViewport === 'mobile'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Mobile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Adaptive App Container (Fullscreen on Desktop / Framed Viewport on Tablet & Mobile Preview) */}
      <div
        className={`flex-1 min-h-0 flex justify-center overflow-hidden ${
          isSimulatedDevice ? 'py-3 px-3' : ''
        }`}
      >
        <div
          className={`relative flex overflow-hidden bg-[#F5F7FA] dark:bg-[#0B1120] kallah-device-${effectiveDevice} ${
            deviceViewport === 'mobile'
              ? 'w-[402px] max-w-full h-full rounded-[24px] border-[3px] border-slate-800 dark:border-slate-700 shadow-2xl'
              : deviceViewport === 'tablet'
                ? 'w-[834px] max-w-full h-full rounded-[20px] border-[3px] border-slate-800 dark:border-slate-700 shadow-2xl'
                : 'w-full h-full'
          }`}
        >
          {/* Scalable 15+ Module Navigation: Activity Rail + Collapsible Contextual Sidebar (auto-adapts to Desktop/Tablet/Mobile) */}
          <DesktopSidebarRail
            activeModule={activeModule}
            pinnedModules={pinnedModules}
            allowedModuleIds={rbac.allowedModuleIds}
            canCustomizeRail={rbac.canUseFeature('customizeQuickAccess')}
            canManageRbac={rbac.canUseFeature('manageRbacPolicy')}
            isEditingRail={railEditMode}
            effectiveDevice={effectiveDevice}
            sidebarCollapsed={sidebarCollapsed}
            subModules={visibleSubModules}
            activeSubModuleId={activeSubModuleId}
            moduleAlertDots={{
              dashboard:
                inv.negativeProducts.length > 0 ||
                orders.metrics.delayedOrders.length > 0 ||
                cash.metrics.overLimitSessions.length > 0 ||
                assets.metrics.outOfServiceCount > 0,
              inventory: inv.negativeProducts.length > 0 || inv.pendingAdjustmentsCount > 0,
              sales: sales.metrics.pendingVerifyPayments.length > 0,
              orders: orders.metrics.delayedOrders.length > 0,
              purchase:
                purchase.metrics.invoiceExceptionsCount > 0 || purchase.metrics.pendingGrnCount > 0,
              returns:
                returns.metrics.pendingApprovalsCount > 0 ||
                returns.metrics.pendingRefundConfirmCount > 0,
              cash:
                cash.metrics.overLimitSessions.length > 0 ||
                cash.metrics.pendingVarianceSessions.length > 0 ||
                cash.metrics.pendingTransfers.length > 0,
              expenses:
                expenses.metrics.overdueBillsCount > 0 ||
                expenses.metrics.totalPendingApprovals > 0,
              employees:
                employees.metrics.pendingLeavesCount > 0 ||
                employees.metrics.pendingAttributionCount > 0 ||
                employees.metrics.pendingOffboardingCount > 0,
              branches:
                branches.metrics.pendingInboundCount > 0 || branches.metrics.discrepancyCount > 0,
              assets: assets.metrics.outOfServiceCount > 0 || assets.metrics.activeAlertsCount > 0,
              administration: admin.metrics.totalSyncAttention > 0,
              customers: openComplaintsCount > 0,
              suppliers: sup.pendingInboundCount > 0 || sup.overduePayablesCount > 0,
            }}
            userRole={rbac.userRole}
            isDark={isDark}
            onSelectModule={openModule}
            onSelectSubModule={handleSelectSubModule}
            onOpenLauncher={handleOpenLauncherNormal}
            onToggleRailEdit={handleToggleRailEdit}
            onRemovePinned={togglePinModule}
            onReorderPinned={reorderPinnedModules}
            onSelectUserRole={rbac.switchUserRole}
            onOpenRbacControl={handleOpenRbacControl}
            onToggleDark={() => setIsDark((d) => !d)}
            onResetDemo={handleResetDemoData}
          />

          {/* Main Application Surface */}
          <div className="flex-1 min-w-0 flex flex-col min-h-0">
            {/* Layer 1: Multi-Module Workspace Tabs (Desktop & Tablet) */}
            <WorkspaceTabBar
              openTabs={openTabs}
              allowedModuleIds={rbac.allowedModuleIds}
              activeModule={activeModule}
              userRole={rbac.userRole}
              deviceViewport={deviceViewport}
              effectiveDevice={effectiveDevice}
              onSelectTab={openModule}
              onCloseTab={closeModuleTab}
              onOpenLauncher={handleOpenLauncherNormal}
              onChangeDeviceViewport={setDeviceViewport}
            />

            {/* Layer 2: Responsive Top Command / App Bar */}
            <header
              className={`shrink-0 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 ${
                effectiveDevice === 'mobile' ? 'h-[52px] px-3' : 'h-12 px-4 gap-6'
              }`}
            >
              {/* Zone 1: Menu/Collapse + Breadcrumb */}
              <div className="flex items-center gap-2 text-xs min-w-0 whitespace-nowrap">
                {effectiveDevice === 'desktop' ? (
                  <button
                    type="button"
                    onClick={() => setSidebarCollapsed((c) => !c)}
                    title={sidebarCollapsed ? 'Expand Module Sidebar (Ctrl+B)' : 'Collapse Module Sidebar (Ctrl+B)'}
                    className="h-7 w-7 rounded-md flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                  >
                    {sidebarCollapsed ? (
                      <PanelLeftOpen className="w-4 h-4" />
                    ) : (
                      <PanelLeftClose className="w-4 h-4" />
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(true)}
                    aria-label="Open navigation menu"
                    className="min-h-[40px] min-w-[40px] -ml-1 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                  >
                    <Menu className="w-5 h-5" />
                  </button>
                )}

                {effectiveDevice === 'desktop' && (
                  <>
                    <button
                      type="button"
                      onClick={handleOpenLauncherNormal}
                      className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors hidden xl:inline"
                    >
                      {currentModuleDef.group}
                    </button>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0 hidden xl:inline" />
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (visibleSubModules[0]) handleSelectSubModule(visibleSubModules[0].id);
                  }}
                  className={`truncate transition-colors ${
                    effectiveDevice === 'mobile'
                      ? 'font-display text-sm font-bold text-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 font-medium'
                  }`}
                >
                  {effectiveDevice === 'mobile' ? currentModuleDef.shortTitle : currentModuleDef.title}
                </button>

                {effectiveDevice !== 'mobile' && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {currentTabLabel}
                    </span>
                  </>
                )}
              </div>

              {/* Zone 2: Global Command Search (Desktop bar; icon button on Mobile/Tablet) */}
              {effectiveDevice === 'desktop' && (
                <button
                  type="button"
                  onClick={() => {
                    setQuickJumpOpen(true);
                    setQuickJumpQuery('');
                  }}
                  className="hidden md:flex items-center justify-between gap-4 w-full max-w-md px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Search className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      Search {rbac.allowedModuleIds.length} permitted modules &amp; records...
                    </span>
                  </span>
                  <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 shrink-0">
                    Ctrl K
                  </kbd>
                </button>
              )}

              {/* Zone 3: Search icon (Mobile/Tablet) + Modules Hub + RBAC-Gated Primary CTA */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {effectiveDevice !== 'desktop' && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuickJumpOpen(true);
                      setQuickJumpQuery('');
                    }}
                    aria-label="Search modules and records"
                    className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                )}

                {effectiveDevice === 'desktop' && (
                  <button
                    type="button"
                    onClick={handleOpenLauncherNormal}
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 text-slate-500" />
                    Modules ({rbac.allowedModuleIds.length})
                  </button>
                )}

                {effectiveDevice === 'mobile' && (
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(true)}
                    title={`Active Role: ${rbac.activeProfile.label} (${rbac.activeProfile.userName})`}
                    className="h-8 px-2 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 whitespace-nowrap"
                  >
                    {rbac.activeProfile.shortLabel}
                  </button>
                )}

                {canWrite &&
                  (activeModule === 'dashboard' || activeModule === 'sales') &&
                  rbac.canViewModule('sales') && (
                    <button
                      type="button"
                      onClick={() => {
                        openModule('sales');
                        sales.setActiveTab('billing');
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      {effectiveDevice === 'mobile' ? 'Bill' : 'New POS Bill'}
                    </button>
                  )}
                {canWrite && activeModule === 'inventory' && (
                  <button
                    type="button"
                    onClick={() => inv.setProductModal({ open: true, existing: null })}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'SKU' : 'Add Product'}
                  </button>
                )}
                {canWrite && activeModule === 'customers' && (
                  <button
                    type="button"
                    onClick={() => setCustomerModal({ open: true, existing: null })}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'Add' : 'Add Customer'}
                  </button>
                )}
                {canWrite && activeModule === 'orders' && (
                  <button
                    type="button"
                    onClick={() => {
                      orders.setNewLiveSection('new_order');
                      orders.setActiveTab('new_live');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <UtensilsCrossed className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'Order' : 'New Order'}
                  </button>
                )}
                {canWrite && activeModule === 'purchase' && (
                  <button
                    type="button"
                    onClick={() => {
                      purchase.setPlanningSection('orders');
                      purchase.setActiveTab('planning_orders');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'POs' : 'Purchase Orders'}
                  </button>
                )}
                {canWrite && activeModule === 'returns' && (
                  <button
                    type="button"
                    onClick={() => {
                      returns.setReturnsSection('intake');
                      returns.setActiveTab('returns_refunds');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'Return' : 'New Return'}
                  </button>
                )}
                {canWrite && activeModule === 'cash' && (
                  <button
                    type="button"
                    onClick={() => {
                      cash.setPaymentsSection('payments');
                      cash.setActiveTab('payments_transfers');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'Cash' : 'Cash Ops & Transfers'}
                  </button>
                )}
                {canWrite && activeModule === 'expenses' && (
                  <button
                    type="button"
                    onClick={() => {
                      expenses.setEntrySection('expenses');
                      expenses.setActiveTab('entry_claims');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'Entry' : 'Entry & Claims'}
                  </button>
                )}
                {activeModule === 'employees' && (
                  <button
                    type="button"
                    onClick={() => {
                      employees.setDirSection('attendance');
                      employees.setActiveTab('directory_attendance');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'Punch' : 'Attendance & Staff'}
                  </button>
                )}
                {canWrite && activeModule === 'branches' && (
                  <button
                    type="button"
                    onClick={() => {
                      branches.setConfigSection('transfers');
                      branches.setActiveTab('config_transfers');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'Transfers' : 'Stock Transfers'}
                  </button>
                )}
                {canWrite && activeModule === 'assets' && (
                  <button
                    type="button"
                    onClick={() => {
                      assets.setMaintSection('work_orders');
                      assets.setActiveTab('maintenance_amc');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'Work Orders' : 'Work Orders'}
                  </button>
                )}
                {activeModule === 'administration' && rbac.canUseFeature('manageRbacPolicy') && (
                  <button
                    type="button"
                    onClick={handleOpenRbacControl}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'RBAC' : 'Access Control'}
                  </button>
                )}
                {activeModule === 'reports' && rbac.canUseFeature('exportAndReports') && (
                  <button
                    type="button"
                    onClick={() => {
                      reports.setPeopleSection('custom_studio');
                      reports.setActiveTab('people_trends_studio');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'Studio' : 'Custom Studio'}
                  </button>
                )}
                {canWrite && activeModule === 'suppliers' && (
                  <button
                    type="button"
                    onClick={() =>
                      sup.modals.setSupplierFormModal({ open: true, existing: null })
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {effectiveDevice === 'mobile' ? 'Add' : 'Add Supplier'}
                  </button>
                )}
              </div>
            </header>

            {/* Tablet & Mobile Horizontal Sub-Module Navigation Strip (1-tap workspace switching) */}
            {effectiveDevice !== 'desktop' && visibleSubModules.length > 1 && (
              <div className="shrink-0 bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800 px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto">
                {visibleSubModules.map((sub) => {
                  const SubIcon = sub.icon;
                  const isSubActive = sub.id === activeSubModuleId;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSelectSubModule(sub.id)}
                      className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        isSubActive
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold border border-blue-200 dark:border-blue-800'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
                      }`}
                    >
                      <SubIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{sub.label}</span>
                      {sub.badge && (
                        <span
                          className={`text-[10px] font-mono tabular-nums ${
                            sub.isAlert ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'opacity-70'
                          }`}
                        >
                          {sub.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Active Sub-Module Viewport */}
            <main
              className={`flex-1 min-h-0 ${
                effectiveDevice === 'desktop' &&
                ((activeModule === 'customers' && activeTab === 'customers_groups') ||
                  (activeModule === 'suppliers' &&
                    sup.activeTab === 'directory_catalog' &&
                    sup.directorySection === 'directory') ||
                  (activeModule === 'inventory' &&
                    inv.activeTab === 'products_categories' &&
                    inv.productsSection === 'products') ||
                  (activeModule === 'sales' && sales.activeTab === 'billing'))
                  ? 'overflow-hidden'
                  : 'overflow-y-auto'
              }`}
            >
              {!currentModuleDef.isBuilt && (
                <PlannedModuleView
                  moduleDef={currentModuleDef}
                  onOpenModule={openModule}
                  onOpenLauncher={handleOpenLauncherNormal}
                />
              )}

              {activeModule === 'dashboard' && rbac.canViewModule('dashboard') && (
                <DashboardModuleHost
                  activeTab={dashboardTab}
                  onChangeTab={setDashboardTab}
                  liveMetrics={dashboardLiveMetrics}
                  role={role}
                  allowedModuleIds={rbac.allowedModuleIds}
                  canViewProfit={rbac.canUseFeature('viewProfitAndMargins')}
                  canCreateEdit={canWrite}
                  isDark={isDark}
                  onNavigateModule={openModule}
                  onQuickAction={handleDashboardQuickAction}
                />
              )}

          {activeModule === 'inventory' && (
            <InventoryModuleHost
              inv={inv}
              role={role}
              onReplenishmentHandoff={handleReplenishmentHandoff}
            />
          )}

          {activeModule === 'sales' && (
            <SalesModuleHost
              sales={sales}
              customers={state.customers}
              products={inv.state.products}
              categories={inv.state.categories}
              role={role}
              onOpenReturnsModule={(billNo) => {
                returns.setPrefillBillNo(billNo);
                returns.setReturnsSection('intake');
                returns.setActiveTab('returns_refunds');
                openModule('returns');
                pushToast(`Loaded ${billNo} into Returns & Refunds intake workspace.`, 'info');
              }}
            />
          )}

          {activeModule === 'orders' && (
            <OrdersModuleHost
              orders={orders}
              customers={state.customers}
              products={inv.state.products}
              role={role}
              onOpenReturnsForBill={(billNo) => {
                returns.setPrefillBillNo(billNo);
                returns.setReturnsSection('intake');
                returns.setActiveTab('returns_refunds');
                openModule('returns');
                pushToast(`Loaded ${billNo} into Returns & Refunds intake workspace.`, 'info');
              }}
              onOpenReports={() => openModule('reports')}
            />
          )}

          {activeModule === 'purchase' && (
            <PurchaseModuleHost
              purchase={purchase}
              suppliers={sup.state.suppliers}
              products={inv.state.products}
              role={role}
            />
          )}

          {activeModule === 'returns' && (
            <ReturnsModuleHost
              returns={returns}
              invoices={sales.state.invoices}
              customers={state.customers}
              products={inv.state.products}
              suppliers={sup.state.suppliers}
              role={role}
              onOpenReports={() => openModule('reports')}
            />
          )}

          {activeModule === 'cash' && (
            <CashModuleHost
              cash={cash}
              role={role}
              onNavigateModule={openModule}
            />
          )}

          {activeModule === 'expenses' && (
            <ExpensesModuleHost
              expenses={expenses}
              role={role}
              onOpenReports={() => openModule('reports')}
            />
          )}

          {activeModule === 'employees' && (
            <EmployeesModuleHost
              employees={employees}
              role={role}
              onOpenReports={() => openModule('reports')}
            />
          )}

          {activeModule === 'branches' && (
            <BranchesModuleHost
              branches={branches}
              products={inv.state.products}
              staff={employees.state.staff}
              liveSnapshot={{
                todaySalesPaise: sales.metrics.todayPostedSalesPaise,
                todayBillCount: sales.metrics.todayPostedBillCount,
                openOrdersCount: orders.metrics.openOrdersCount,
                delayedOrdersCount: orders.metrics.delayedOrders.length,
                lowStockCount: inv.lowStockProducts.length,
                negativeStockCount: inv.negativeProducts.length,
                onDutyStaffCount: employees.metrics.onDutyNowCount,
                activeStaffCount: employees.metrics.activeStaffCount,
                openCashDrawersCount: cash.metrics.openSessions.length,
                openCashBalancePaise: cash.metrics.totalExpectedInOpenDrawersPaise,
                recognizedExpensesPaise: expenses.metrics.totalRecognizedPaise,
              }}
              role={role}
              onNavigateModule={openModule}
              onInspectEmployee={(uid) => {
                employees.setSelectedStaffUid(uid);
                employees.setDirSection('directory');
                employees.setActiveTab('directory_attendance');
                openModule('employees');
              }}
            />
          )}

          {activeModule === 'assets' && (
            <AssetsModuleHost
              assets={assets}
              staff={employees.state.staff}
              role={role}
              onNavigateModule={openModule}
            />
          )}

          {activeModule === 'administration' && (
            <AdministrationModuleHost
              admin={admin}
              rbac={rbac}
              devices={branches.state.devices}
              role={role}
              onNavigateModule={openModule}
              pushToast={pushToast}
            />
          )}

          {activeModule === 'reports' && (
            <ReportsModuleHost
              reports={reports}
              role={role}
              isDark={isDark}
              invoices={sales.state.invoices}
              products={inv.state.products}
              returnCases={returns.state.cases}
              expenses={expenses.state.expenses}
              expenseBudgets={expenses.state.budgets}
              cashEntries={cash.state.entries}
              cashSessions={cash.state.sessions}
              purchaseOrders={purchase.state.orders}
              purchaseInvoices={purchase.state.invoices}
              suppliers={sup.state.suppliers}
              supplierPayables={sup.state.payables}
              customers={state.customers}
              customerObligations={state.obligations}
              orders={orders.state.orders}
              staff={employees.state.staff}
              payLines={employees.state.payLines}
              onNavigateModule={openModule}
            />
          )}

          {activeModule === 'suppliers' && (
            <SuppliersModuleHost sup={sup} role={role} isDark={isDark} />
          )}

          {activeModule === 'customers' && activeTab === 'overview' && (
            <OverviewView
              customers={state.customers}
              groups={state.groups}
              groupMembers={state.groupMembers}
              rewards={state.rewards}
              loyaltyRule={state.loyaltyRule}
              obligations={state.obligations}
              complaints={state.complaints}
              pointsByParty={pointsByParty}
              weeklyTrend={WEEKLY_TREND}
              role={role}
              isDark={isDark}
              onNavigate={navigateToModule}
              onInspectCustomer={inspectCustomer}
              onOpenAddCustomer={() => setCustomerModal({ open: true, existing: null })}
              onOpenCreateGroup={() => setCreateGroupOpen(true)}
              onOpenAwardPoints={() => setAwardPointsModal({ open: true })}
              onOpenFeedback={() => setInteractionModal({ open: true, mode: 'FEEDBACK' })}
              onOpenComplaint={() => setComplaintOpen(true)}
              onOpenMerge={() => setMergeOpen(true)}
              onResolveComplaint={(cmp) => setResolvingComplaint(cmp)}
            />
          )}

          {activeModule === 'customers' && activeTab === 'customers_groups' && (
            <CustomersGroupsView
              customers={state.customers}
              groups={state.groups}
              groupMembers={state.groupMembers}
              rewards={state.rewards}
              loyaltyRule={state.loyaltyRule}
              obligations={state.obligations}
              consents={state.consents}
              engagements={state.engagements}
              feedbacks={state.feedbacks}
              complaints={state.complaints}
              pointsByParty={pointsByParty}
              selectedPartyUid={selectedPartyUid}
              role={role}
              onSelectParty={setSelectedPartyUid}
              onOpenAddCustomer={() => setCustomerModal({ open: true, existing: null })}
              onOpenEditCustomer={(c) => setCustomerModal({ open: true, existing: c })}
              onOpenPreferences={(c) => setPreferencesCustomer(c)}
              onOpenMerge={() => setMergeOpen(true)}
              onOpenCreateGroup={() => setCreateGroupOpen(true)}
              onOpenAssignGroup={(uid, grpUid) =>
                setAssignGroupModal({ open: true, partyUid: uid, groupUid: grpUid })
              }
              onRemoveGroupMember={handleRemoveGroupMember}
              onOpenAwardPoints={(uid) => setAwardPointsModal({ open: true, partyUid: uid })}
              onOpenConsent={(uid) => setConsentModal({ open: true, partyUid: uid })}
              onOpenFeedback={(uid) =>
                setInteractionModal({ open: true, mode: 'FEEDBACK', partyUid: uid })
              }
            />
          )}

          {activeModule === 'customers' && activeTab === 'loyalty_credit' && (
            <LoyaltyCreditView
              section={loyaltyCreditSection}
              onChangeSection={setLoyaltyCreditSection}
              customers={state.customers}
              groups={state.groups}
              groupMembers={state.groupMembers}
              rewards={state.rewards}
              loyaltyRule={state.loyaltyRule}
              obligations={state.obligations}
              pointsByParty={pointsByParty}
              role={role}
              onOpenEditRule={() => setLoyaltyRuleOpen(true)}
              onOpenAwardPoints={() => setAwardPointsModal({ open: true })}
              onOpenRedeemAdjust={() => setRedeemAdjustOpen(true)}
              onOpenReverseReward={(entry) => setReverseEntry(entry)}
              onInspectCustomer={inspectCustomer}
              onLogReminder={handleLogCreditReminder}
            />
          )}

          {activeModule === 'customers' && activeTab === 'engagement_feedback' && (
            <EngagementFeedbackView
              section={engagementFeedbackSection}
              onChangeSection={setEngagementFeedbackSection}
              customers={state.customers}
              templates={state.templates}
              consents={state.consents}
              engagements={state.engagements}
              feedbacks={state.feedbacks}
              complaints={state.complaints}
              obligations={state.obligations}
              pointsByParty={pointsByParty}
              onOpenRecordConsent={() => setConsentModal({ open: true })}
              onOpenAddTemplate={() => setTemplateOpen(true)}
              onOpenLogEngagement={() =>
                setInteractionModal({ open: true, mode: 'ENGAGEMENT' })
              }
              onShareTemplateWhatsapp={handleShareTemplateWhatsapp}
              onOpenRecordFeedback={() =>
                setInteractionModal({ open: true, mode: 'FEEDBACK' })
              }
              onOpenLogComplaint={() => setComplaintOpen(true)}
              onOpenResolveComplaint={(cmp) => setResolvingComplaint(cmp)}
              onInspectCustomer={inspectCustomer}
            />
          )}
        </main>

            {/* Mobile Fixed Bottom Navigation Bar (Top 4 Permitted Quick Access + All Hub) */}
            {effectiveDevice === 'mobile' && (
              <MobileBottomNav
                activeModule={activeModule}
                pinnedModules={pinnedModules}
                allowedModuleIds={rbac.allowedModuleIds}
                moduleAlertDots={{
                  dashboard:
                    inv.negativeProducts.length > 0 ||
                    orders.metrics.delayedOrders.length > 0 ||
                    cash.metrics.overLimitSessions.length > 0 ||
                    assets.metrics.outOfServiceCount > 0,
                  inventory: inv.negativeProducts.length > 0 || inv.pendingAdjustmentsCount > 0,
                  sales: sales.metrics.pendingVerifyPayments.length > 0,
                  orders: orders.metrics.delayedOrders.length > 0,
                  purchase:
                    purchase.metrics.invoiceExceptionsCount > 0 || purchase.metrics.pendingGrnCount > 0,
                  returns:
                    returns.metrics.pendingApprovalsCount > 0 ||
                    returns.metrics.pendingRefundConfirmCount > 0,
                  cash:
                    cash.metrics.overLimitSessions.length > 0 ||
                    cash.metrics.pendingVarianceSessions.length > 0 ||
                    cash.metrics.pendingTransfers.length > 0,
                  expenses:
                    expenses.metrics.overdueBillsCount > 0 ||
                    expenses.metrics.totalPendingApprovals > 0,
                  employees:
                    employees.metrics.pendingLeavesCount > 0 ||
                    employees.metrics.pendingAttributionCount > 0 ||
                    employees.metrics.pendingOffboardingCount > 0,
                  branches:
                    branches.metrics.pendingInboundCount > 0 || branches.metrics.discrepancyCount > 0,
                  assets: assets.metrics.outOfServiceCount > 0 || assets.metrics.activeAlertsCount > 0,
                  administration: admin.metrics.totalSyncAttention > 0,
                  customers: openComplaintsCount > 0,
                  suppliers: sup.pendingInboundCount > 0 || sup.overduePayablesCount > 0,
                }}
                onSelectModule={openModule}
                onOpenLauncher={handleOpenLauncherNormal}
              />
            )}
          </div>

          {/* Mobile & Tablet Slide-Over Drawer (Workspaces + 4-User Switcher + RBAC) */}
          <MobileDrawer
            open={mobileDrawerOpen && effectiveDevice !== 'desktop'}
            activeModule={activeModule}
            subModules={visibleSubModules}
            activeSubModuleId={activeSubModuleId}
            userRole={rbac.userRole}
            allowedModulesCount={rbac.allowedModuleIds.length}
            canCustomizeRail={rbac.canUseFeature('customizeQuickAccess')}
            canManageRbac={rbac.canUseFeature('manageRbacPolicy')}
            isDark={isDark}
            onClose={() => setMobileDrawerOpen(false)}
            onSelectSubModule={handleSelectSubModule}
            onSelectUserRole={rbac.switchUserRole}
            onOpenCustomizeRail={() => {
              setRailEditMode(true);
              setLauncherOpen(true);
            }}
            onOpenRbacControl={handleOpenRbacControl}
            onToggleDark={() => setIsDark((d) => !d)}
            onResetDemo={handleResetDemoData}
          />

          {/* Permitted Modules Hub / Quick Access Customizer (Modal on Desktop/Tablet · Bottom Sheet on Mobile) */}
          <ModuleLauncherModal
            open={launcherOpen}
            isEditingRail={railEditMode}
            effectiveDevice={effectiveDevice}
            activeModule={activeModule}
            pinnedModules={pinnedModules}
            allowedModuleIds={rbac.allowedModuleIds}
            canCustomizeRail={rbac.canUseFeature('customizeQuickAccess')}
            liveSummaryByModule={liveSummaryByModule}
            onClose={handleCloseLauncher}
            onOpenModule={openModule}
            onTogglePin={togglePinModule}
            onReorderPinned={reorderPinnedModules}
            onResetPinned={resetPinnedModules}
            onToggleEditMode={() => setRailEditMode((prev) => !prev)}
          />
        </div>
      </div>

      {/* Global Command Palette (Ctrl+K) */}
      {quickJumpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] bg-slate-950/45 backdrop-blur-[2px] p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setQuickJumpOpen(false);
          }}
        >
          <div className="w-full max-w-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden">
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={quickJumpQuery}
                onChange={(e) => setQuickJumpQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setQuickJumpOpen(false);
                  if (e.key === 'Enter') {
                    if (quickJumpQuery.trim() && quickJumpModules[0]) {
                      openModule(quickJumpModules[0].id);
                      setQuickJumpOpen(false);
                    } else if (activeModule === 'suppliers' && quickJumpSuppliers[0]) {
                      openModule('suppliers');
                      sup.inspectSupplier(quickJumpSuppliers[0].partyUid);
                      setQuickJumpOpen(false);
                    } else if (quickJumpCustomers[0]) {
                      openModule('customers');
                      inspectCustomer(quickJumpCustomers[0].partyUid);
                    }
                  }
                }}
                placeholder="Jump to any of 15 modules, customer, or supplier..."
                className="flex-1 text-sm bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setQuickJumpOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {/* Modules Section */}
              <div className="p-2">
                <div className="px-2.5 py-1 flex items-center justify-between text-[11px] font-semibold text-slate-400">
                  <span>Kallah POS Modules ({quickJumpModules.length})</span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickJumpOpen(false);
                      setLauncherOpen(true);
                    }}
                    className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                  >
                    View all 15 →
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {quickJumpModules.map((mod) => {
                    const MIcon = mod.icon;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => {
                          openModule(mod.id);
                          setQuickJumpOpen(false);
                        }}
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <MIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                            {mod.title}
                          </span>
                        </span>
                        <span
                          className={`font-mono text-[10px] shrink-0 ${
                            mod.isBuilt
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {mod.isBuilt ? 'LIVE' : 'NEXT'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Inventory Products Section — strictly hidden if Inventory module is not allowed */}
              {rbac.canViewModule('inventory') && (
                <div className="p-2">
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                    Inventory Products ({quickJumpProducts.length})
                  </div>
                  {quickJumpProducts.length === 0 ? (
                    <div className="px-2.5 py-2 text-xs text-slate-500">
                      No matching products found.
                    </div>
                  ) : (
                    quickJumpProducts.map((p) => (
                      <button
                        key={p.uid}
                        type="button"
                        onClick={() => {
                          openModule('inventory');
                          inv.setSelectedProductUid(p.uid);
                          inv.navigate('products_categories', 'products');
                          setQuickJumpOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                            {p.name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {p.sku} · {p.barcode}
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-mono shrink-0 ${
                            p.onHandQty <= 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {p.onHandQty} {p.unitCode}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* Suppliers Section — strictly hidden if Suppliers module is not allowed */}
              {rbac.canViewModule('suppliers') && (
                <div className="p-2">
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                    Suppliers ({quickJumpSuppliers.length})
                  </div>
                  {quickJumpSuppliers.length === 0 ? (
                    <div className="px-2.5 py-2 text-xs text-slate-500">
                      No matching suppliers found.
                    </div>
                  ) : (
                    quickJumpSuppliers.map((s) => (
                      <button
                        key={s.partyUid}
                        type="button"
                        onClick={() => {
                          openModule('suppliers');
                          sup.inspectSupplier(s.partyUid);
                          setQuickJumpOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                            {s.name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {s.phone} · {s.category}
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-mono shrink-0 ${
                            s.isActive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {s.isActive ? 'ELIGIBLE' : 'PAUSED'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* Customers Section — strictly hidden if Customers module is not allowed */}
              {rbac.canViewModule('customers') && (
                <div className="p-2">
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                    Customers ({quickJumpCustomers.length})
                  </div>
                  {quickJumpCustomers.length === 0 ? (
                    <div className="px-2.5 py-2 text-xs text-slate-500">
                      No matching customers found.
                    </div>
                  ) : (
                    quickJumpCustomers.map((c) => (
                      <button
                        key={c.partyUid}
                        type="button"
                        onClick={() => {
                          openModule('customers');
                          inspectCustomer(c.partyUid);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CustomerAvatar name={c.name} avatarUrl={c.avatarUrl} size="xs" />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                              {c.name}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              {c.phone}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400 shrink-0">
                          {pointsByParty[c.partyUid] || 0} pts
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* All 14 Working Modals */}
      <CustomerFormModal
        open={customerModal.open}
        existing={customerModal.existing}
        onClose={() => setCustomerModal({ open: false, existing: null })}
        onSave={handleSaveCustomer}
      />
      <PreferencesModal
        open={Boolean(preferencesCustomer)}
        customer={preferencesCustomer}
        onClose={() => setPreferencesCustomer(null)}
        onSave={handleSavePreferences}
      />
      <MergeProfilesModal
        open={mergeOpen}
        customers={state.customers}
        onClose={() => setMergeOpen(false)}
        onConfirm={handleMergeProfiles}
      />
      <CreateGroupModal
        open={createGroupOpen}
        onClose={() => setCreateGroupOpen(false)}
        onSave={handleCreateGroup}
      />
      <AssignGroupModal
        open={assignGroupModal.open}
        groups={state.groups}
        customers={state.customers}
        defaultPartyUid={assignGroupModal.partyUid}
        defaultGroupUid={assignGroupModal.groupUid}
        onClose={() => setAssignGroupModal({ open: false })}
        onAssign={handleAssignGroup}
      />
      <LoyaltyRuleModal
        open={loyaltyRuleOpen}
        rule={state.loyaltyRule}
        onClose={() => setLoyaltyRuleOpen(false)}
        onSave={handleSaveLoyaltyRule}
      />
      <AwardPointsModal
        open={awardPointsModal.open}
        customers={state.customers}
        pointsPer100={state.loyaltyRule.pointsPerHundredRupees}
        defaultPartyUid={awardPointsModal.partyUid}
        onClose={() => setAwardPointsModal({ open: false })}
        onAward={handleAwardPoints}
      />
      <RedeemAdjustModal
        open={redeemAdjustOpen}
        customers={state.customers}
        pointsByParty={pointsByParty}
        onClose={() => setRedeemAdjustOpen(false)}
        onPost={handleRedeemAdjust}
      />
      <ReverseRewardModal
        open={Boolean(reverseEntry)}
        entry={reverseEntry}
        customerName={reverseEntry ? partyName(reverseEntry.partyUid) : ''}
        onClose={() => setReverseEntry(null)}
        onConfirm={handleReverseReward}
      />
      <ConsentModal
        open={consentModal.open}
        customers={state.customers}
        defaultPartyUid={consentModal.partyUid}
        onClose={() => setConsentModal({ open: false })}
        onSave={handleRecordConsent}
      />
      <TemplateModal
        open={templateOpen}
        onClose={() => setTemplateOpen(false)}
        onSave={handleSaveTemplate}
      />
      <InteractionModal
        open={interactionModal.open}
        mode={interactionModal.mode}
        customers={state.customers}
        defaultPartyUid={interactionModal.partyUid}
        onClose={() => setInteractionModal((prev) => ({ ...prev, open: false }))}
        onSaveFeedback={handleSaveFeedback}
        onSaveEngagement={handleSaveEngagement}
      />
      <ComplaintModal
        open={complaintOpen}
        customers={state.customers}
        onClose={() => setComplaintOpen(false)}
        onSave={handleCreateComplaint}
      />
      <ResolveComplaintModal
        open={Boolean(resolvingComplaint)}
        complaint={resolvingComplaint}
        customerName={resolvingComplaint ? partyName(resolvingComplaint.partyUid) : ''}
        onClose={() => setResolvingComplaint(null)}
        onConfirm={handleResolveComplaint}
      />

      {/* Windows Fluent Bottom-Right Toasts */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg border border-slate-800 dark:border-slate-200 max-w-md"
          >
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${
                t.tone === 'warning'
                  ? 'text-amber-400 dark:text-amber-600'
                  : t.tone === 'error'
                    ? 'text-red-400 dark:text-red-600'
                    : 'text-emerald-400 dark:text-emerald-600'
              }`}
            />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
    </DeviceViewportContext.Provider>
  );
}
