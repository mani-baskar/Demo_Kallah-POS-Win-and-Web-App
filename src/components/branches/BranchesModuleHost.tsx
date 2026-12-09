import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Laptop,
  MapPin,
  Package,
  Plus,
  Printer,
  ShieldCheck,
  Smartphone,
  Store,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import { InventoryProduct } from '../../types/inventory';
import { StaffProfile } from '../../types/employees';
import { BranchStockTransfer } from '../../types/branches';
import { ACTIVE_BRANCH_PROFILE } from '../../data/mockBranches';
import { useBranchesModule } from '../../hooks/useBranchesModule';
import { PosModuleId } from '../../data/moduleRegistry';
import { formatDateTime, formatRupeesFromPaise } from '../../utils/formatters';

interface BranchesLiveSnapshot {
  todaySalesPaise: number;
  todayBillCount: number;
  openOrdersCount: number;
  delayedOrdersCount: number;
  lowStockCount: number;
  negativeStockCount: number;
  onDutyStaffCount: number;
  activeStaffCount: number;
  openCashDrawersCount: number;
  openCashBalancePaise: number;
  recognizedExpensesPaise: number;
}

interface BranchesModuleHostProps {
  branches: ReturnType<typeof useBranchesModule>;
  products: InventoryProduct[];
  staff: StaffProfile[];
  liveSnapshot: BranchesLiveSnapshot;
  role: ActorRole;
  onNavigateModule: (id: PosModuleId) => void;
  onInspectEmployee: (uid: string) => void;
}

const PEER_BRANCHES = [
  { code: 'BR-CHN-02', label: 'T. Nagar Express Outlet' },
  { code: 'BR-CHN-03', label: 'Velachery Central Kitchen' },
  { code: 'BR-CHN-04', label: 'Adyar Bakery Boutique' },
];

export function BranchesModuleHost({
  branches,
  products,
  staff,
  liveSnapshot,
  role,
  onNavigateModule,
  onInspectEmployee,
}: BranchesModuleHostProps) {
  const { state, activeTab, setActiveTab, profileSection, setProfileSection, configSection, setConfigSection, metrics, handlers } =
    branches;

  const [newTransferOpen, setNewTransferOpen] = useState(false);
  const [peerBranchCode, setPeerBranchCode] = useState(PEER_BRANCHES[0].code);
  const [transferProductUid, setTransferProductUid] = useState(products[0]?.uid || '');
  const [transferQty, setTransferQty] = useState('10');

  const [receiveModalTransfer, setReceiveModalTransfer] = useState<BranchStockTransfer | null>(null);
  const [receivedQtys, setReceivedQtys] = useState<Record<string, string>>({});
  const [discrepancyNote, setDiscrepancyNote] = useState('');

  const [auditFilter, setAuditFilter] = useState<'ALL' | 'DEVICE' | 'TRANSFER' | 'POLICY'>('ALL');

  const maskedMoney = (paise: number) =>
    state.privacyLocked ? '₹ •••••' : formatRupeesFromPaise(paise);

  const openReceiveModal = (tr: BranchStockTransfer) => {
    const initial: Record<string, string> = {};
    tr.lines.forEach((l) => {
      initial[l.productUid] = String(l.dispatchedQty);
    });
    setReceivedQtys(initial);
    setDiscrepancyNote('');
    setReceiveModalTransfer(tr);
  };

  const handleCreateTransfer = (e: FormEvent) => {
    e.preventDefault();
    const peer = PEER_BRANCHES.find((p) => p.code === peerBranchCode) || PEER_BRANCHES[0];
    const prod = products.find((p) => p.uid === transferProductUid) || products[0];
    if (!prod) return;
    handlers.createOutboundTransferDraft({
      peerBranchCode: peer.code,
      peerBranchLabel: peer.label,
      productUid: prod.uid,
      sku: prod.sku,
      productName: prod.name,
      qty: Math.max(1, Number(transferQty) || 1),
      unit: prod.unitCode,
    });
    setNewTransferOpen(false);
    setTransferQty('10');
  };

  const handleConfirmReceive = (e: FormEvent) => {
    e.preventDefault();
    if (!receiveModalTransfer) return;
    const numericMap: Record<string, number> = {};
    receiveModalTransfer.lines.forEach((l) => {
      numericMap[l.productUid] = Math.max(0, Number(receivedQtys[l.productUid] ?? l.dispatchedQty) || 0);
    });
    handlers.confirmTransferReceipt(receiveModalTransfer.uid, numericMap, discrepancyNote);
    setReceiveModalTransfer(null);
  };

  const readinessItems = useMemo(
    () => [
      {
        label: 'Cash Register Shift Open',
        ok: liveSnapshot.openCashDrawersCount > 0,
        detail: `${liveSnapshot.openCashDrawersCount} open drawer(s) · ${maskedMoney(liveSnapshot.openCashBalancePaise)}`,
        target: 'cash' as PosModuleId,
      },
      {
        label: 'Inventory Negative Stock Check',
        ok: liveSnapshot.negativeStockCount === 0,
        detail:
          liveSnapshot.negativeStockCount > 0
            ? `${liveSnapshot.negativeStockCount} negative SKU · ${liveSnapshot.lowStockCount} low stock`
            : `${liveSnapshot.lowStockCount} low-stock watch item(s)`,
        target: 'inventory' as PosModuleId,
      },
      {
        label: 'Active Floor & Kitchen KOT',
        ok: liveSnapshot.delayedOrdersCount === 0,
        detail: `${liveSnapshot.openOrdersCount} active orders · ${liveSnapshot.delayedOrdersCount} delayed`,
        target: 'orders' as PosModuleId,
      },
      {
        label: 'Shift Staff On-Duty Coverage',
        ok: liveSnapshot.onDutyStaffCount > 0,
        detail: `${liveSnapshot.onDutyStaffCount} of ${liveSnapshot.activeStaffCount} active staff clocked in`,
        target: 'employees' as PosModuleId,
      },
      {
        label: 'Terminal Activation & Device Quota',
        ok: metrics.activeDevicesCount <= ACTIVE_BRANCH_PROFILE.planDeviceCap,
        detail: `${metrics.activeDevicesCount} / ${ACTIVE_BRANCH_PROFILE.planDeviceCap} authorized branch devices active`,
        target: 'administration' as PosModuleId,
      },
    ],
    [liveSnapshot, metrics.activeDevicesCount, state.privacyLocked],
  );

  const filteredAudits = useMemo(
    () => state.audits.filter((a) => auditFilter === 'ALL' || a.category === auditFilter),
    [auditFilter, state.audits],
  );

  const readinessPct = Math.round(
    (readinessItems.filter((r) => r.ok).length / readinessItems.length) * 100,
  );

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      {/* ── SUB-MODULE 1: OVERVIEW ─────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Activated Branch Scope · {ACTIVE_BRANCH_PROFILE.branchCode} · Single-Branch Guard Active
              </p>
              <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {ACTIVE_BRANCH_PROFILE.branchName}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                GSTIN {ACTIVE_BRANCH_PROFILE.gstin} · FSSAI {ACTIVE_BRANCH_PROFILE.fssaiNo} · {ACTIVE_BRANCH_PROFILE.regionZone}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlers.togglePrivacyLock}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                {state.privacyLocked ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {state.privacyLocked ? 'Reveal Financials' : 'Mask Sensitive KPIs'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfigSection('transfers');
                  setActiveTab('config_transfers');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
              >
                <Truck className="w-3.5 h-3.5" />
                Stock Transfers ({metrics.pendingInboundCount} Inbound)
              </button>
            </div>
          </div>

          {/* 4-Column Live Current-Branch KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Current Branch Sales (Live)</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {maskedMoney(liveSnapshot.todaySalesPaise)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {liveSnapshot.todayBillCount} posted bills · Reused from Sales
              </p>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Operational Readiness</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
                {readinessPct}% Ready
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {liveSnapshot.openOrdersCount} open orders · {liveSnapshot.onDutyStaffCount} staff on duty
              </p>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Authorized Devices</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {metrics.activeDevicesCount} / {ACTIVE_BRANCH_PROFILE.planDeviceCap}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Windows PCs, Android POS & KDS tablets
              </p>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Inter-Branch Stock Transfers</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-amber-700 dark:text-amber-400 mt-1">
                {metrics.pendingInboundCount} Inbound · {metrics.draftOutboundCount} Draft
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {metrics.discrepancyCount} variance case(s) logged
              </p>
            </div>
          </div>

          {/* 2-Column Split: Readiness Checklist & Addressed Transfer Notices */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Branch Operational Readiness Checklist
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Read-only aggregation from active branch owner modules
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('performance_audit')}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  Full Performance <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {readinessItems.map((item) => (
                  <div key={item.label} className="px-4 py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.detail}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-xs font-medium ${
                          item.ok
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {item.ok ? 'Nominal' : 'Attention'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigateModule(item.target)}
                        className="text-xs text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 inline-flex items-center gap-1"
                      >
                        Open <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Addressed Branch & Transfer Notices
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {metrics.unreadNoticesCount} unread notice(s) for {ACTIVE_BRANCH_PROFILE.branchCode}
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
                {state.notices.map((n) => (
                  <div key={n.uid} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{n.noticeCode}</span>
                      <span>{n.fromBranchLabel}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{n.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{n.detail}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-400">{formatDateTime(n.createdAtMs)}</span>
                      {!n.acknowledged ? (
                        <button
                          type="button"
                          onClick={() => handlers.acknowledgeNotice(n.uid)}
                          className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          Acknowledge Notice
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-700 dark:text-emerald-400">Acknowledged</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => onNavigateModule('expenses')}
                  className="text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 font-medium"
                >
                  Branch Expenses ({maskedMoney(liveSnapshot.recognizedExpensesPaise)}) →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModule('reports')}
                  className="text-blue-700 dark:text-blue-400 font-medium hover:underline"
                >
                  Detailed Reports →
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── SUB-MODULE 2: BRANCH PROFILE, DEVICES & STAFF ALLOCATION ───── */}
      {activeTab === 'profile_devices_staff' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Branch Profile, Authorized Devices & Staff Allocation
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Read-only activation-bound identity · Device roster · Live synchronized branch staff allocation
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {(
                [
                  { id: 'profile', label: 'Branch Profile' },
                  { id: 'devices', label: `Devices (${metrics.activeDevicesCount}/${ACTIVE_BRANCH_PROFILE.planDeviceCap})` },
                  { id: 'staff', label: `Staff Allocation (${staff.length})` },
                ] as const
              ).map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setProfileSection(sec.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    profileSection === sec.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>
          </div>

          {profileSection === 'profile' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Store className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Activated Branch Master Identity (Read-Only)
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Bound to device license · Mutations governed centrally by HQ
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {ACTIVE_BRANCH_PROFILE.branchCode}
                  </span>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Branch Display Name</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {ACTIVE_BRANCH_PROFILE.branchName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Legal Entity / Trade Name</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {ACTIVE_BRANCH_PROFILE.tradeName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">GSTIN</dt>
                    <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {ACTIVE_BRANCH_PROFILE.gstin}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">FSSAI License No.</dt>
                    <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {ACTIVE_BRANCH_PROFILE.fssaiNo}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> Registered Branch Address
                    </dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {ACTIVE_BRANCH_PROFILE.address}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Branch Contact</dt>
                    <dd className="font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                      {ACTIVE_BRANCH_PROFILE.phone} · {ACTIVE_BRANCH_PROFILE.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Cluster / Region</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {ACTIVE_BRANCH_PROFILE.regionZone}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Subscription Scope & Activation Binding
                </h2>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Active Plan</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {ACTIVE_BRANCH_PROFILE.planName}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Activation Key</span>
                    <span className="font-mono text-slate-900 dark:text-slate-100">
                      {ACTIVE_BRANCH_PROFILE.activationKeyMask}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Device Slot Quota</span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {metrics.activeDevicesCount} / {ACTIVE_BRANCH_PROFILE.planDeviceCap} used
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500 dark:text-slate-400">Staff Allocation Cap</span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {staff.length} / {ACTIVE_BRANCH_PROFILE.planStaffCap} staff
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateModule('administration')}
                  className="w-full py-2 px-3 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5"
                >
                  Open Administration & License Controls <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {profileSection === 'devices' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    Branch Plan Device Quota: {metrics.activeDevicesCount} of {ACTIVE_BRANCH_PROFILE.planDeviceCap} active slots used
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Device activation, revocation, and reassignment requests are governed via Administration → License & Devices.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateModule('administration')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Manage in Administration <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
                        <th className="py-2.5 px-4 font-medium">Device & Code</th>
                        <th className="py-2.5 px-4 font-medium">Platform</th>
                        <th className="py-2.5 px-4 font-medium">Assigned User & Role</th>
                        <th className="py-2.5 px-4 font-medium">Activation Health</th>
                        <th className="py-2.5 px-4 font-medium">Reassignment Status</th>
                        <th className="py-2.5 px-4 font-medium text-right">Status / Last Seen</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {state.devices.map((dev) => (
                        <tr key={dev.uid} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                          <td className="py-3 px-4">
                            <p className="font-medium text-slate-900 dark:text-slate-100">{dev.deviceName}</p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {dev.deviceCode} · {dev.appVersion}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                            <span className="inline-flex items-center gap-1.5">
                              {dev.platform === 'WINDOWS_DESKTOP' ? (
                                <Laptop className="w-3.5 h-3.5 text-slate-400" />
                              ) : (
                                <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                              )}
                              {dev.platform.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-slate-900 dark:text-slate-100">{dev.assignedUser}</p>
                            <p className="text-[11px] text-slate-500">{dev.assignedRole}</p>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={
                                dev.activationHealth === 'VERIFIED'
                                  ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                  : dev.activationHealth === 'SYNC_DUE'
                                    ? 'text-amber-700 dark:text-amber-400 font-medium'
                                    : 'text-rose-700 dark:text-rose-400 font-medium'
                              }
                            >
                              {dev.activationHealth.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                            {dev.reassignmentStatus === 'NONE'
                              ? '—'
                              : dev.reassignmentStatus === 'REQUESTED'
                                ? 'Pending HQ Review'
                                : 'Approved'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <p
                              className={`font-medium ${
                                dev.status === 'ACTIVE'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-500'
                              }`}
                            >
                              {dev.status}
                            </p>
                            <p className="text-[11px] text-slate-500">{dev.lastSeenLabel}</p>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {profileSection === 'staff' && (
            <div className="space-y-5">
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Current Branch Staff Roster ({staff.length} / {ACTIVE_BRANCH_PROFILE.planStaffCap} Cap)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Read-only allocation view synced from Employees module — click any staff member to open canonical HR profile
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateModule('employees')}
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    Open Employees Module <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
                        <th className="py-2.5 px-4 font-medium">Employee</th>
                        <th className="py-2.5 px-4 font-medium">Role & Effective Access</th>
                        <th className="py-2.5 px-4 font-medium">Shift Assignment</th>
                        <th className="py-2.5 px-4 font-medium">Allocation State</th>
                        <th className="py-2.5 px-4 font-medium text-right">Canonical Profile</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {staff.map((st) => (
                        <tr key={st.uid} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                          <td className="py-3 px-4">
                            <p className="font-medium text-slate-900 dark:text-slate-100">{st.fullName}</p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {st.empCode} · {st.phone}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-slate-900 dark:text-slate-100">{st.roleTitle}</p>
                            <p className="text-[11px] text-slate-500">{st.roleBadge} Policy</p>
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{st.shiftSlot}</td>
                          <td className="py-3 px-4">
                            <span
                              className={
                                st.employmentState === 'ACTIVE'
                                  ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                  : st.employmentState === 'ON_NOTICE'
                                    ? 'text-amber-700 dark:text-amber-400 font-medium'
                                    : 'text-slate-500'
                              }
                            >
                              {st.employmentState.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => onInspectEmployee(st.uid)}
                              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                            >
                              Inspect HR <ExternalLink className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Temporary Inter-Branch Staff Deputation Notices (Read-Only)
                  </h2>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.staffTransfers.map((tr) => (
                    <div key={tr.uid} className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {tr.staffName} ({tr.empCode}) · {tr.direction === 'OUTBOUND' ? 'Deputed To' : 'Incoming Cover From'} {tr.peerBranchLabel}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                          {tr.dateRange} — {tr.note}
                        </p>
                      </div>
                      <span
                        className={`font-medium ${
                          tr.status === 'APPROVED'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {tr.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── SUB-MODULE 3: BRANCH CONFIG & INTER-BRANCH STOCK TRANSFERS ── */}
      {activeTab === 'config_transfers' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Branch Configuration & Inter-Branch Stock Transfers
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Effective operating settings · Live outbound dispatch & inbound receipt confirmation synced with Inventory
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setConfigSection('config')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                    configSection === 'config'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Effective Configuration
                </button>
                <button
                  type="button"
                  onClick={() => setConfigSection('transfers')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                    configSection === 'transfers'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Stock Transfers ({state.stockTransfers.length})
                </button>
              </div>
              {configSection === 'transfers' && (
                <button
                  type="button"
                  onClick={() => setNewTransferOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Outbound Draft
                </button>
              )}
            </div>
          </div>

          {configSection === 'config' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Effective Billing, Tax & Hardware Policies (View-Only)
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigateModule('administration')}
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    Edit in Admin <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
                <dl className="space-y-3 text-xs">
                  <div className="flex justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <dt className="text-slate-500 dark:text-slate-400">Invoice Prefix Policy</dt>
                    <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                      {ACTIVE_BRANCH_PROFILE.effectiveConfig.invoicePrefix}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <dt className="text-slate-500 dark:text-slate-400">Tax Default Summary</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                      {ACTIVE_BRANCH_PROFILE.effectiveConfig.taxDefault}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <dt className="text-slate-500 dark:text-slate-400">Locale & Timezone</dt>
                    <dd className="font-mono text-slate-900 dark:text-slate-100">
                      {ACTIVE_BRANCH_PROFILE.effectiveConfig.currencyLocale}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <dt className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Printer className="w-3.5 h-3.5" /> Receipt Printer Binding
                    </dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 text-right">
                      {ACTIVE_BRANCH_PROFILE.effectiveConfig.printerBinding}
                    </dd>
                  </div>
                  <div className="py-2 border-b border-slate-100 dark:border-slate-800">
                    <dt className="text-slate-500 dark:text-slate-400">Permitted Payment Methods</dt>
                    <dd className="text-slate-900 dark:text-slate-100 mt-1">
                      {ACTIVE_BRANCH_PROFILE.effectiveConfig.permittedPayments.join(' · ')}
                    </dd>
                  </div>
                  <div className="py-2">
                    <dt className="text-slate-500 dark:text-slate-400">Enabled Order Service Modes</dt>
                    <dd className="text-slate-900 dark:text-slate-100 mt-1">
                      {ACTIVE_BRANCH_PROFILE.effectiveConfig.serviceModes.join(' · ')}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-slate-400" /> Approved Operating Hours
                  </h2>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {ACTIVE_BRANCH_PROFILE.operatingHours.map((oh) => (
                      <div key={oh.day} className="py-2.5 flex items-center justify-between">
                        <span className="font-medium text-slate-900 dark:text-slate-100">{oh.day}</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300">{oh.hours}</span>
                        <span className="text-slate-500">{oh.status}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2 text-xs">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Receipt Branding & Footer Preview
                  </h2>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-[11px] space-y-1 text-center text-slate-700 dark:text-slate-300">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {ACTIVE_BRANCH_PROFILE.effectiveConfig.receiptHeader}
                    </p>
                    <p>GSTIN: {ACTIVE_BRANCH_PROFILE.gstin} · FSSAI: {ACTIVE_BRANCH_PROFILE.fssaiNo}</p>
                    <p className="pt-1 border-t border-dashed border-slate-300 dark:border-slate-700">
                      {ACTIVE_BRANCH_PROFILE.effectiveConfig.receiptFooter}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {configSection === 'transfers' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-8 space-y-4">
                {state.stockTransfers.map((tr) => (
                  <div
                    key={tr.uid}
                    className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 text-xs">
                        {tr.direction === 'INBOUND' ? (
                          <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4 text-blue-600" />
                        )}
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            <span className="font-mono">{tr.transferNo}</span> ·{' '}
                            {tr.direction === 'INBOUND' ? 'Inbound From' : 'Outbound To'}{' '}
                            {tr.peerBranchLabel} ({tr.peerBranchCode})
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Created {formatDateTime(tr.createdAtMs)} by {tr.createdBy}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-xs font-semibold ${
                            tr.state === 'RECEIVED'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : tr.state === 'DISCREPANCY'
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {tr.state.replace(/_/g, ' ')}
                        </span>
                        {tr.direction === 'OUTBOUND' && tr.state === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={() => handlers.confirmTransferDispatch(tr.uid)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                          >
                            Confirm Dispatch
                          </button>
                        )}
                        {tr.direction === 'INBOUND' &&
                          (tr.state === 'IN_TRANSIT' || tr.state === 'DISPATCHED') && (
                            <button
                              type="button"
                              onClick={() => openReceiveModal(tr)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                            >
                              Verify & Receive
                            </button>
                          )}
                      </div>
                    </div>

                    <div className="p-4 space-y-2">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                            <th className="pb-1.5 font-medium">SKU & Product</th>
                            <th className="pb-1.5 font-medium text-right">Requested</th>
                            <th className="pb-1.5 font-medium text-right">Dispatched</th>
                            <th className="pb-1.5 font-medium text-right">Received</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {tr.lines.map((line) => (
                            <tr key={line.productUid}>
                              <td className="py-2">
                                <span className="font-medium text-slate-900 dark:text-slate-100">
                                  {line.productName}
                                </span>{' '}
                                <span className="font-mono text-[11px] text-slate-400">{line.sku}</span>
                              </td>
                              <td className="py-2 text-right font-mono tabular-nums">
                                {line.requestedQty} {line.unit}
                              </td>
                              <td className="py-2 text-right font-mono tabular-nums">
                                {line.dispatchedQty} {line.unit}
                              </td>
                              <td className="py-2 text-right font-mono tabular-nums">
                                {line.receivedQty} {line.unit}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {tr.discrepancyNote && (
                        <div className="pt-2 text-xs text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Discrepancy: {tr.discrepancyNote}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden h-fit">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Local Stock Availability Preview
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Read-only from Inventory</p>
                  </div>
                  <Package className="w-4 h-4 text-slate-400" />
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[420px] overflow-y-auto text-xs">
                  {products.slice(0, 8).map((p) => (
                    <div key={p.uid} className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{p.name}</p>
                        <p className="font-mono text-[11px] text-slate-400">{p.sku}</p>
                      </div>
                      <span
                        className={`font-mono tabular-nums font-medium shrink-0 ${
                          p.onHandQty <= p.reorderThreshold
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {p.onHandQty} {p.unitCode}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── SUB-MODULE 4: BRANCH PERFORMANCE & AUDIT TRAIL ─────────────── */}
      {activeTab === 'performance_audit' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Current-Branch Performance Snapshot & Audit Trail
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Single-branch operational scorecard with privacy lock and governed audit chronology
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlers.togglePrivacyLock}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                {state.privacyLocked ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {state.privacyLocked ? 'Unlock KPIs' : 'Privacy Lock'}
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('reports')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                Open Reports & Analytics <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <p className="text-slate-500 dark:text-slate-400">Sales & Cash Shift Snapshot</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100">
                Sales: {maskedMoney(liveSnapshot.todaySalesPaise)}
              </p>
              <p className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                Open Register Cash: {maskedMoney(liveSnapshot.openCashBalancePaise)}
              </p>
              <button
                type="button"
                onClick={() => onNavigateModule('cash')}
                className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
              >
                Open Cash Handling →
              </button>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <p className="text-slate-500 dark:text-slate-400">Operating Expenses & Stock Health</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100">
                OPEX Recognized: {maskedMoney(liveSnapshot.recognizedExpensesPaise)}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {liveSnapshot.lowStockCount} low-stock SKU · {liveSnapshot.negativeStockCount} negative balance
              </p>
              <button
                type="button"
                onClick={() => onNavigateModule('expenses')}
                className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
              >
                Open Expenses →
              </button>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
              <p className="text-slate-500 dark:text-slate-400">Workforce & Floor Throughput</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100">
                {liveSnapshot.onDutyStaffCount} / {liveSnapshot.activeStaffCount} Staff On Duty
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {liveSnapshot.openOrdersCount} open orders · {liveSnapshot.delayedOrdersCount} delayed KOT
              </p>
              <button
                type="button"
                onClick={() => onNavigateModule('orders')}
                className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
              >
                Open Orders & Tables →
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Branch Governance & Transfer Audit Trail
              </h2>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
                {(['ALL', 'DEVICE', 'TRANSFER', 'POLICY'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAuditFilter(cat)}
                    className={`px-2.5 py-1 rounded text-xs font-medium ${
                      auditFilter === cat
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredAudits.map((a) => (
                <div key={a.uid} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      <span className="font-mono text-blue-700 dark:text-blue-400">{a.refCode}</span> ·{' '}
                      {a.action.replace(/_/g, ' ')}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">{a.detail}</p>
                  </div>
                  <div className="text-right text-[11px] text-slate-500">
                    <p>{a.actorName}</p>
                    <p>{formatDateTime(a.eventMs)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ── MODAL: NEW OUTBOUND TRANSFER DRAFT ─────────────────────────── */}
      {newTransferOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTransfer}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Create Outbound Branch Stock Transfer
              </h3>
              <button
                type="button"
                onClick={() => setNewTransferOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Destination Branch
                </label>
                <select
                  value={peerBranchCode}
                  onChange={(e) => setPeerBranchCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  {PEER_BRANCHES.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.code} · {b.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Product SKU
                </label>
                <select
                  value={transferProductUid}
                  onChange={(e) => setTransferProductUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  {products.map((p) => (
                    <option key={p.uid} value={p.uid}>
                      {p.name} ({p.onHandQty} {p.unitCode} on hand)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Transfer Quantity
                </label>
                <input
                  type="number"
                  min={1}
                  value={transferQty}
                  onChange={(e) => setTransferQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono"
                  required
                />
              </div>
              {role !== 'SUPERVISOR' && (
                <p className="text-amber-700 dark:text-amber-400">
                  Switch to Supervisor policy to authorize dispatch after creating draft.
                </p>
              )}
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewTransferOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                Create Draft
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL: VERIFY & RECEIVE INBOUND TRANSFER ───────────────────── */}
      {receiveModalTransfer && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReceive}
            className="w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Confirm Inbound Receipt · {receiveModalTransfer.transferNo}
                </h3>
                <p className="text-xs text-slate-500">
                  From {receiveModalTransfer.peerBranchLabel} — posts live TRANSFER_IN to Inventory
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiveModalTransfer(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              {receiveModalTransfer.lines.map((line) => (
                <div
                  key={line.productUid}
                  className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800"
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">{line.productName}</p>
                    <p className="text-slate-500">
                      Dispatched: <span className="font-mono">{line.dispatchedQty}</span> {line.unit}
                    </p>
                  </div>
                  <div className="w-28">
                    <label className="block text-[11px] text-slate-500 mb-0.5">Actual Received</label>
                    <input
                      type="number"
                      min={0}
                      value={receivedQtys[line.productUid] ?? String(line.dispatchedQty)}
                      onChange={(e) =>
                        setReceivedQtys((prev) => ({
                          ...prev,
                          [line.productUid]: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-right"
                    />
                  </div>
                </div>
              ))}
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Discrepancy / Transit Condition Note (if qty differs)
                </label>
                <input
                  type="text"
                  value={discrepancyNote}
                  onChange={(e) => setDiscrepancyNote(e.target.value)}
                  placeholder="Optional: e.g. 1 box crushed in transit..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReceiveModalTransfer(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
              >
                Post Inbound Receipt
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
