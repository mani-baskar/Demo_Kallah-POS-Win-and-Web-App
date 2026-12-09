import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Landmark,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  Unlock,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import {
  CashEntryType,
  CashTransferKind,
  DenominationCount,
  RegisterSession,
} from '../../types/cash';
import { CASH_STAFF_OPTIONS } from '../../data/mockCash';
import { calcDenominationTotalPaise, useCashModule } from '../../hooks/useCashModule';
import { PosModuleId } from '../../data/moduleRegistry';
import {
  exportCsv,
  formatDateTime,
  formatRupeesFromPaise,
} from '../../utils/formatters';

interface CashModuleHostProps {
  cash: ReturnType<typeof useCashModule>;
  role: ActorRole;
  onNavigateModule: (id: PosModuleId) => void;
}

const ENTRY_TYPE_META: Record<
  CashEntryType,
  { label: string; direction: 'IN' | 'OUT'; moduleHint: PosModuleId }
> = {
  OPENING_FLOAT: { label: 'Opening Float', direction: 'IN', moduleHint: 'cash' },
  MANUAL_CASH_IN: { label: 'Manual Cash In', direction: 'IN', moduleHint: 'cash' },
  PETTY_CASH_OUT: { label: 'Petty Cash Payout', direction: 'OUT', moduleHint: 'expenses' },
  SALE_COLLECTION: { label: 'Sale Collection', direction: 'IN', moduleHint: 'sales' },
  SUPPLIER_PAYMENT: { label: 'Supplier Cash Payment', direction: 'OUT', moduleHint: 'suppliers' },
  EXPENSE_PAYMENT: { label: 'Expense Cash Payment', direction: 'OUT', moduleHint: 'expenses' },
  SALARY_PAYMENT: { label: 'Salary Cash Payment', direction: 'OUT', moduleHint: 'employees' },
  REFUND_PAYOUT: { label: 'Refund Cash Payout', direction: 'OUT', moduleHint: 'returns' },
  CUSTOMER_ADVANCE: { label: 'Customer Advance', direction: 'IN', moduleHint: 'customers' },
  SAFE_DROP: { label: 'Safe Drop', direction: 'OUT', moduleHint: 'cash' },
  BANK_DEPOSIT: { label: 'Bank Deposit', direction: 'OUT', moduleHint: 'cash' },
  INTERBRANCH_HANDOFF: { label: 'Inter-Branch Handoff', direction: 'OUT', moduleHint: 'branches' },
};

const OPERATIONAL_TYPES: CashEntryType[] = [
  'MANUAL_CASH_IN',
  'PETTY_CASH_OUT',
  'SALE_COLLECTION',
  'SUPPLIER_PAYMENT',
  'EXPENSE_PAYMENT',
  'SALARY_PAYMENT',
  'REFUND_PAYOUT',
  'CUSTOMER_ADVANCE',
];

const EMPTY_DENOM: DenominationCount = {
  n500: 0,
  n200: 0,
  n100: 0,
  n50: 0,
  n20: 0,
  n10: 0,
  coinsRupees: 0,
};

export function CashModuleHost({ cash, role, onNavigateModule }: CashModuleHostProps) {
  const {
    state,
    activeTab,
    setActiveTab,
    registerSection,
    setRegisterSection,
    paymentsSection,
    setPaymentsSection,
    metrics,
    handlers,
  } = cash;

  // Modals
  const [openRegModal, setOpenRegModal] = useState(false);
  const [openRegDrawerUid, setOpenRegDrawerUid] = useState(state.drawers[1]?.uid || state.drawers[0]?.uid || '');
  const [openRegFloat, setOpenRegFloat] = useState('3000');
  const [openRegNote, setOpenRegNote] = useState('Shift opening float verified');

  const [blindCloseSession, setBlindCloseSession] = useState<RegisterSession | null>(null);
  const [denom, setDenom] = useState<DenominationCount>(EMPTY_DENOM);
  const [closeNote, setCloseNote] = useState('');

  const [addDrawerOpen, setAddDrawerOpen] = useState(false);
  const [newDrawerName, setNewDrawerName] = useState('');
  const [newDrawerTerminal, setNewDrawerTerminal] = useState('POS-WIN-04 · Dispatch Counter');
  const [newDrawerCashierUid, setNewDrawerCashierUid] = useState(CASH_STAFF_OPTIONS[0].uid);
  const [newDrawerLimit, setNewDrawerLimit] = useState('8000');
  const [newDrawerNote, setNewDrawerNote] = useState('');

  const [handoverModalOpen, setHandoverModalOpen] = useState(false);
  const [handoverDrawerUid, setHandoverDrawerUid] = useState(
    metrics.primaryOpenSession?.drawerUid || state.drawers[0]?.uid || '',
  );
  const [handoverTo, setHandoverTo] = useState(CASH_STAFF_OPTIONS[1].name);
  const [handoverCounted, setHandoverCounted] = useState('11840');
  const [handoverNote, setHandoverNote] = useState('');

  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [emergencyDrawerUid, setEmergencyDrawerUid] = useState(
    metrics.primaryOpenSession?.drawerUid || state.drawers[0]?.uid || '',
  );
  const [emergencyTo, setEmergencyTo] = useState(CASH_STAFF_OPTIONS[2].name);
  const [emergencyReason, setEmergencyReason] = useState('');

  const [cashEntryModalOpen, setCashEntryModalOpen] = useState(false);
  const [entryDrawerUid, setEntryDrawerUid] = useState(
    metrics.primaryOpenSession?.drawerUid || state.drawers[0]?.uid || '',
  );
  const [entryType, setEntryType] = useState<CashEntryType>('PETTY_CASH_OUT');
  const [entryAmount, setEntryAmount] = useState('500');
  const [entryCounterparty, setEntryCounterparty] = useState('');
  const [entrySourceRef, setEntrySourceRef] = useState('');
  const [entryNote, setEntryNote] = useState('');

  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferKind, setTransferKind] = useState<CashTransferKind>('DRAWER_TO_MANAGER');
  const [transferDrawerUid, setTransferDrawerUid] = useState(
    metrics.primaryOpenSession?.drawerUid || state.drawers[0]?.uid || '',
  );
  const [transferAmount, setTransferAmount] = useState('4000');
  const [transferDest, setTransferDest] = useState('Branch Manager Safe (Anna Nagar)');
  const [transferRef, setTransferRef] = useState('');
  const [transferNote, setTransferNote] = useState('');

  const [verifyTargetUid, setVerifyTargetUid] = useState<string | null>(null);
  const [verifySlipRef, setVerifySlipRef] = useState('');

  // Cash Book Filters
  const [bookSearch, setBookSearch] = useState('');
  const [bookDrawerFilter, setBookDrawerFilter] = useState<string>('ALL');
  const [bookDirFilter, setBookDirFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL');
  const [bookTypeFilter, setBookTypeFilter] = useState<string>('ALL');

  const filteredBookEntries = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return state.entries.filter((e) => {
      if (bookDrawerFilter !== 'ALL' && e.drawerUid !== bookDrawerFilter) return false;
      if (bookDirFilter !== 'ALL' && e.direction !== bookDirFilter) return false;
      if (bookTypeFilter !== 'ALL' && e.type !== bookTypeFilter) return false;
      if (
        q &&
        !`${e.voucherNo} ${e.counterparty} ${e.sourceRef || ''} ${e.note} ${e.actorName}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bookDirFilter, bookDrawerFilter, bookSearch, bookTypeFilter, state.entries]);

  // Cashier Statement aggregation
  const cashierStatements = useMemo(() => {
    const map = new Map<
      string,
      { cashier: string; cashInPaise: number; cashOutPaise: number; sessions: number; variancePaise: number }
    >();
    state.entries.forEach((e) => {
      const cur = map.get(e.actorName) || {
        cashier: e.actorName,
        cashInPaise: 0,
        cashOutPaise: 0,
        sessions: 0,
        variancePaise: 0,
      };
      if (e.direction === 'IN') cur.cashInPaise += e.amountPaise;
      else cur.cashOutPaise += e.amountPaise;
      map.set(e.actorName, cur);
    });
    state.sessions.forEach((s) => {
      const cur = map.get(s.cashierName) || {
        cashier: s.cashierName,
        cashInPaise: 0,
        cashOutPaise: 0,
        sessions: 0,
        variancePaise: 0,
      };
      cur.sessions += 1;
      cur.variancePaise += s.variancePaise || 0;
      map.set(s.cashierName, cur);
    });
    return Array.from(map.values());
  }, [state.entries, state.sessions]);

  const handleExportCashBook = () => {
    exportCsv(
      'kallah_daily_cash_book.csv',
      ['Voucher', 'Time', 'Drawer', 'Type', 'Direction', 'Amount (INR)', 'Counterparty', 'Source Ref', 'Actor', 'Note'],
      filteredBookEntries.map((e) => [
        e.voucherNo,
        formatDateTime(e.eventMs),
        e.drawerName,
        ENTRY_TYPE_META[e.type].label,
        e.direction,
        (e.amountPaise / 100).toFixed(2),
        e.counterparty,
        e.sourceRef || '',
        e.actorName,
        e.note,
      ]),
    );
  };

  const handleOpenRegSubmit = (e: FormEvent) => {
    e.preventDefault();
    handlers.openRegister({
      drawerUid: openRegDrawerUid,
      openingFloatRupees: Number(openRegFloat) || 0,
      note: openRegNote,
    });
    setOpenRegModal(false);
  };

  const handleBlindCloseSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!blindCloseSession) return;
    handlers.closeRegister({
      sessionUid: blindCloseSession.uid,
      denominations: denom,
      closingNote: closeNote,
    });
    setBlindCloseSession(null);
    setDenom(EMPTY_DENOM);
    setCloseNote('');
  };

  const handleAddDrawerSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newDrawerName.trim()) return;
    const staff = CASH_STAFF_OPTIONS.find((s) => s.uid === newDrawerCashierUid) || CASH_STAFF_OPTIONS[0];
    handlers.addDrawer({
      name: newDrawerName,
      terminalLabel: newDrawerTerminal,
      assignedCashierUid: staff.uid,
      assignedCashierName: staff.name,
      cashLimitRupees: Number(newDrawerLimit) || 8000,
      note: newDrawerNote,
    });
    setAddDrawerOpen(false);
    setNewDrawerName('');
    setNewDrawerNote('');
  };

  const handleCashEntrySubmit = (e: FormEvent) => {
    e.preventDefault();
    const ok = handlers.postOperationalCash({
      drawerUid: entryDrawerUid,
      type: entryType,
      amountPaise: Math.round((Number(entryAmount) || 0) * 100),
      counterparty: entryCounterparty || ENTRY_TYPE_META[entryType].label,
      sourceModule: ENTRY_TYPE_META[entryType].moduleHint as any,
      sourceRef: entrySourceRef,
      note: entryNote,
    });
    if (ok) {
      setCashEntryModalOpen(false);
      setEntryCounterparty('');
      setEntrySourceRef('');
      setEntryNote('');
    }
  };

  const handleTransferSubmit = (e: FormEvent) => {
    e.preventDefault();
    handlers.requestTransfer({
      kind: transferKind,
      drawerUid: transferDrawerUid,
      amountRupees: Number(transferAmount) || 0,
      destination: transferDest,
      referenceNo: transferRef,
      note: transferNote,
    });
    setTransferModalOpen(false);
    setTransferRef('');
    setTransferNote('');
  };

  const handleHandoverSubmit = (e: FormEvent) => {
    e.preventDefault();
    handlers.requestShiftHandover({
      drawerUid: handoverDrawerUid,
      toCashierName: handoverTo,
      countedRupees: Number(handoverCounted) || 0,
      note: handoverNote,
    });
    setHandoverModalOpen(false);
    setHandoverNote('');
  };

  const handleEmergencySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!emergencyReason.trim()) return;
    handlers.emergencyReassignShift(emergencyDrawerUid, emergencyTo, emergencyReason);
    setEmergencyModalOpen(false);
    setEmergencyReason('');
  };

  const blindTotalPaise = calcDenominationTotalPaise(denom);

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      {/* Cash Limit Alert Banner */}
      {metrics.overLimitSessions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70">
          <div className="flex items-center gap-3 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <div className="text-xs">
              <span className="font-semibold text-amber-900 dark:text-amber-200">
                Drawer Cash Limit Alert:{' '}
              </span>
              <span className="text-amber-800 dark:text-amber-300">
                {metrics.overLimitSessions[0].drawerName} holds{' '}
                <span className="font-mono tabular-nums font-semibold">
                  {formatRupeesFromPaise(metrics.overLimitSessions[0].expectedClosePaise)}
                </span>{' '}
                (threshold{' '}
                {formatRupeesFromPaise(
                  state.drawers.find((d) => d.uid === metrics.overLimitSessions[0].drawerUid)
                    ?.cashLimitPaise || 1000000,
                )}
                ). Schedule a Manager Safe Drop or Bank Deposit.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setTransferKind('DRAWER_TO_MANAGER');
              setTransferDrawerUid(metrics.overLimitSessions[0].drawerUid);
              setTransferAmount('5000');
              setTransferDest('Branch Manager Safe (Anna Nagar)');
              setTransferModalOpen(true);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-700 hover:bg-amber-800 text-white whitespace-nowrap shrink-0"
          >
            Request Safe Drop
          </button>
        </div>
      )}

      {/* ═══════════════════ SUB-MODULE 1: OVERVIEW ═══════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                Cash Handling Overview
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live register balances, drawer limit watch, shift handovers, safe drops, and variance controls
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setCashEntryModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Post Cash In / Out
              </button>
              <button
                type="button"
                onClick={() => setTransferModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Landmark className="w-3.5 h-3.5" />
                Safe / Bank Transfer
              </button>
              <button
                type="button"
                onClick={handlers.toggleEodFreeze}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap ${
                  state.eodFrozen
                    ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {state.eodFrozen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                {state.eodFrozen ? 'Unfreeze EOD' : 'End-of-Day Freeze'}
              </button>
            </div>
          </div>

          {/* 4-Column Desktop KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Expected Drawer Balance</div>
              <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                {formatRupeesFromPaise(metrics.totalExpectedInOpenDrawersPaise)}
              </div>
              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {metrics.openSessions.length} open of {state.drawers.length} drawers ·{' '}
                {metrics.primaryOpenSession ? metrics.primaryOpenSession.cashierName : 'All closed'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Today Cash In vs Out</div>
              <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                +{formatRupeesFromPaise(metrics.totalCashInPaise)}
              </div>
              <div className="mt-2 text-xs font-mono tabular-nums text-rose-700 dark:text-rose-400">
                Outflow −{formatRupeesFromPaise(metrics.totalCashOutPaise)} · {state.entries.length} entries
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Cumulative Shift Variance</div>
              <div
                className={`mt-1.5 text-2xl font-mono tabular-nums font-bold ${
                  metrics.totalVariancePaise < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : metrics.totalVariancePaise > 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {metrics.totalVariancePaise >= 0 ? '+' : ''}
                {formatRupeesFromPaise(metrics.totalVariancePaise)}
              </div>
              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {metrics.pendingVarianceSessions.length} blind close awaiting review
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Pending Approvals & Actions</div>
              <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                {metrics.totalPendingApprovals}
              </div>
              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {metrics.pendingVarianceSessions.length} variance · {metrics.pendingTransfers.length} transfers ·{' '}
                {metrics.pendingHandovers.length} handovers
              </div>
            </div>
          </div>

          {/* 2-Column Split: Active Drawers + Pending Approvals Queue */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Branch Cash Drawers & Live Shift Status
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setRegisterSection('register');
                    setActiveTab('register_shifts');
                  }}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  Manage Registers <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.drawers.map((d) => {
                  const ses = state.sessions.find((s) => s.drawerUid === d.uid && s.state === 'OPEN');
                  const overLimit = ses && ses.expectedClosePaise >= d.cashLimitPaise;
                  return (
                    <div
                      key={d.uid}
                      className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {d.name}{' '}
                          <span className="font-mono text-xs font-normal text-slate-500 dark:text-slate-400">
                            · {d.code}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {d.terminalLabel} · Cashier: {ses ? ses.cashierName : d.assignedCashierName} · Limit{' '}
                          <span className="font-mono tabular-nums">{formatRupeesFromPaise(d.cashLimitPaise)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                            {ses ? formatRupeesFromPaise(ses.expectedClosePaise) : 'Closed'}
                          </div>
                          <div
                            className={`text-[11px] font-medium ${
                              overLimit
                                ? 'text-amber-700 dark:text-amber-400'
                                : ses
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-400'
                            }`}
                          >
                            {overLimit ? 'Limit Exceeded' : ses ? `OPEN · ${ses.sessionCode}` : 'Ready to Open'}
                          </div>
                        </div>
                        {ses ? (
                          <button
                            type="button"
                            onClick={() => {
                              setBlindCloseSession(ses);
                              setDenom(EMPTY_DENOM);
                              setCloseNote('');
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            Blind Close
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenRegDrawerUid(d.uid);
                              setOpenRegModal(true);
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
                          >
                            Open Till
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Supervisor Action Queue
                </h2>
                <span className="text-xs font-mono text-slate-500">
                  {metrics.totalPendingApprovals} open
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {metrics.pendingVarianceSessions.map((s) => (
                  <div key={s.uid} className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-rose-700 dark:text-rose-400">
                        Variance Review · {s.sessionCode}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-rose-700 dark:text-rose-400">
                        {formatRupeesFromPaise(s.variancePaise || 0)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {s.drawerName} ({s.cashierName}) — {s.closingNote}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          handlers.approveVariance(s.uid, 'APPROVE', 'Approved by branch supervisor')
                        }
                        className="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                      >
                        Approve Variance
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handlers.approveVariance(s.uid, 'RECOUNT', 'Recount physical denominations')
                        }
                        className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Order Recount
                      </button>
                    </div>
                  </div>
                ))}

                {metrics.pendingTransfers.map((t) => (
                  <div key={t.uid} className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-amber-700 dark:text-amber-400">
                        {t.kind.replace(/_/g, ' ')} · {t.transferCode}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {formatRupeesFromPaise(t.amountPaise)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {t.drawerName} → {t.destination} ({t.requestedBy})
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handlers.approveTransfer(t.uid, 'APPROVED')}
                        className="px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                      >
                        Approve Drop
                      </button>
                      <button
                        type="button"
                        onClick={() => handlers.approveTransfer(t.uid, 'REJECTED')}
                        className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}

                {metrics.pendingHandovers.map((h) => (
                  <div key={h.uid} className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-blue-700 dark:text-blue-400">
                        Shift Handover · {h.handoverCode}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {formatRupeesFromPaise(h.countedPaise)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {h.fromCashierName} → {h.toCashierName} ({h.drawerName})
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handlers.acceptShiftHandover(h.uid, 'ACCEPTED')}
                        className="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                      >
                        Accept Handover
                      </button>
                      <button
                        type="button"
                        onClick={() => handlers.acceptShiftHandover(h.uid, 'REJECTED')}
                        className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}

                {metrics.totalPendingApprovals === 0 && (
                  <div className="p-8 text-center text-xs text-slate-500">
                    All variance counts, shift handovers, and safe drops are cleared.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Recent Cash Book Preview */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Drawer Movements
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('cash_book')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                Full Daily Cash Book <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Voucher</th>
                    <th className="py-2.5 px-4 font-medium">Type & Drawer</th>
                    <th className="py-2.5 px-4 font-medium">Counterparty / Note</th>
                    <th className="py-2.5 px-4 font-medium">Source Link</th>
                    <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.entries.slice(0, 6).map((e) => (
                    <tr key={e.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-mono text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {e.voucherNo}
                        <div className="text-[11px] text-slate-400 font-sans">{formatDateTime(e.eventMs)}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {ENTRY_TYPE_META[e.type].label}
                        </div>
                        <div className="text-[11px] text-slate-500">{e.drawerName}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="text-slate-800 dark:text-slate-200">{e.counterparty}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-xs">{e.note}</div>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {e.sourceRef && e.sourceModule && e.sourceModule !== 'cash' ? (
                          <button
                            type="button"
                            onClick={() => onNavigateModule(e.sourceModule as PosModuleId)}
                            className="inline-flex items-center gap-1 font-mono text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            {e.sourceRef}
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="font-mono text-slate-400">{e.sourceRef || '—'}</span>
                        )}
                      </td>
                      <td
                        className={`py-2.5 px-4 font-mono tabular-nums font-semibold text-right whitespace-nowrap ${
                          e.direction === 'IN'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {e.direction === 'IN' ? '+' : '−'}
                        {formatRupeesFromPaise(e.amountPaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════ SUB-MODULE 2: REGISTER, SHIFTS & RECONCILIATION ═══════════════════ */}
      {activeTab === 'register_shifts' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              {(
                [
                  { id: 'register', label: 'Register & Multiple Drawers' },
                  { id: 'shifts', label: `Shifts & Handovers (${metrics.pendingHandovers.length})` },
                  { id: 'reconciliation', label: `Blind Close & Variance (${metrics.pendingVarianceSessions.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRegisterSection(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    registerSection === tab.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {registerSection === 'register' && (
                <>
                  <button
                    type="button"
                    onClick={() => setAddDrawerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Drawer
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenRegModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
                  >
                    <Wallet className="w-3.5 h-3.5" /> Open Register
                  </button>
                </>
              )}
              {registerSection === 'shifts' && (
                <>
                  <button
                    type="button"
                    onClick={() => setHandoverModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Request Shift Handover
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmergencyModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 whitespace-nowrap"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Emergency Reassign
                  </button>
                </>
              )}
              {registerSection === 'reconciliation' && (
                <button
                  type="button"
                  onClick={handlers.toggleEodFreeze}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 whitespace-nowrap"
                >
                  {state.eodFrozen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {state.eodFrozen ? 'Release EOD Lock' : 'Finalize EOD Close'}
                </button>
              )}
            </div>
          </div>

          {registerSection === 'register' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Drawer / Terminal</th>
                      <th className="py-2.5 px-4 font-medium">Assigned Cashier</th>
                      <th className="py-2.5 px-4 font-medium text-right">Cash Limit</th>
                      <th className="py-2.5 px-4 font-medium text-right">Expected Balance</th>
                      <th className="py-2.5 px-4 font-medium">Session Status</th>
                      <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.drawers.map((d) => {
                      const openSes = state.sessions.find(
                        (s) => s.drawerUid === d.uid && s.state === 'OPEN',
                      );
                      return (
                        <tr key={d.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              {d.name} · <span className="font-mono font-normal text-slate-500">{d.code}</span>
                            </div>
                            <div className="text-[11px] text-slate-500">{d.terminalLabel}</div>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={d.assignedCashierUid}
                              onChange={(e) => {
                                const found = CASH_STAFF_OPTIONS.find((s) => s.uid === e.target.value);
                                if (found) handlers.assignCashier(d.uid, found.uid, found.name);
                              }}
                              className="text-xs px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              {CASH_STAFF_OPTIONS.map((st) => (
                                <option key={st.uid} value={st.uid}>
                                  {st.name} ({st.role})
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-right text-slate-600 dark:text-slate-300">
                            {formatRupeesFromPaise(d.cashLimitPaise)}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-right font-semibold text-slate-900 dark:text-slate-100">
                            {openSes ? formatRupeesFromPaise(openSes.expectedClosePaise) : '—'}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`font-medium ${
                                openSes
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-400'
                              }`}
                            >
                              {openSes ? `OPEN (${openSes.sessionCode})` : 'CLOSED'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                            {openSes ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setBlindCloseSession(openSes);
                                  setDenom(EMPTY_DENOM);
                                  setCloseNote('');
                                }}
                                className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                              >
                                Blind Cash Close
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenRegDrawerUid(d.uid);
                                  setOpenRegModal(true);
                                }}
                                className="px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                              >
                                Open Register
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {registerSection === 'shifts' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Handover Ref</th>
                      <th className="py-2.5 px-4 font-medium">Drawer</th>
                      <th className="py-2.5 px-4 font-medium">Outgoing → Incoming</th>
                      <th className="py-2.5 px-4 font-medium text-right">Counted Cash</th>
                      <th className="py-2.5 px-4 font-medium">State</th>
                      <th className="py-2.5 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.handovers.map((h) => (
                      <tr key={h.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono text-slate-900 dark:text-slate-100">
                          {h.handoverCode}
                          <div className="text-[11px] font-sans text-slate-400">
                            {formatDateTime(h.createdAtMs)}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-200">{h.drawerName}</td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {h.fromCashierName} → {h.toCashierName}
                          </div>
                          <div className="text-[11px] text-slate-500">{h.note}</div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-right font-semibold">
                          {formatRupeesFromPaise(h.countedPaise)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-medium ${
                              h.state === 'ACCEPTED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : h.state === 'PENDING'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : h.state === 'EMERGENCY_REASSIGNED'
                                    ? 'text-rose-700 dark:text-rose-400'
                                    : 'text-slate-500'
                            }`}
                          >
                            {h.state.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                          {h.state === 'PENDING' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handlers.acceptShiftHandover(h.uid, 'ACCEPTED')}
                                className="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                              >
                                Receiver Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => handlers.acceptShiftHandover(h.uid, 'REJECTED')}
                                className="px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700"
                              >
                                Reject
                              </button>
                            </>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              {h.resolvedBy ? `By ${h.resolvedBy}` : 'Logged'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {registerSection === 'reconciliation' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Session</th>
                      <th className="py-2.5 px-4 font-medium">Drawer · Cashier</th>
                      <th className="py-2.5 px-4 font-medium text-right">Opening</th>
                      <th className="py-2.5 px-4 font-medium text-right">Expected</th>
                      <th className="py-2.5 px-4 font-medium text-right">Counted</th>
                      <th className="py-2.5 px-4 font-medium text-right">Variance</th>
                      <th className="py-2.5 px-4 font-medium">Status</th>
                      <th className="py-2.5 px-4 font-medium text-right">Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.sessions.map((s) => (
                      <tr key={s.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono text-slate-900 dark:text-slate-100">
                          {s.sessionCode}
                          <div className="text-[11px] font-sans text-slate-400">
                            {formatDateTime(s.openedAtMs)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100">{s.drawerName}</div>
                          <div className="text-[11px] text-slate-500">{s.cashierName}</div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-right">
                          {formatRupeesFromPaise(s.openingFloatPaise)}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-right font-medium">
                          {formatRupeesFromPaise(s.expectedClosePaise)}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-right">
                          {s.countedClosePaise !== null ? formatRupeesFromPaise(s.countedClosePaise) : '—'}
                        </td>
                        <td
                          className={`py-3 px-4 font-mono tabular-nums text-right font-semibold ${
                            (s.variancePaise || 0) < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : (s.variancePaise || 0) > 0
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {s.variancePaise !== null
                            ? `${s.variancePaise >= 0 ? '+' : ''}${formatRupeesFromPaise(s.variancePaise)}`
                            : '—'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-medium ${
                              s.state === 'PENDING_VARIANCE_APPROVAL'
                                ? 'text-rose-700 dark:text-rose-400'
                                : s.state === 'OPEN'
                                  ? 'text-blue-700 dark:text-blue-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {s.state.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                          {s.state === 'PENDING_VARIANCE_APPROVAL' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handlers.approveVariance(s.uid, 'APPROVE', 'Verified and posted to EOD')
                                }
                                className="px-2 py-1 rounded text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handlers.approveVariance(s.uid, 'RECOUNT', 'Recount drawer notes')
                                }
                                className="px-2 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                              >
                                Recount
                              </button>
                            </>
                          )}
                          {s.state === 'OPEN' && (
                            <button
                              type="button"
                              onClick={() => {
                                setBlindCloseSession(s);
                                setDenom(EMPTY_DENOM);
                              }}
                              className="px-2.5 py-1 rounded text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                            >
                              Blind Close
                            </button>
                          )}
                          {s.state === 'CLOSED' && (
                            <span className="text-[11px] text-slate-400">
                              {s.varianceApprovedBy ? `Signed · ${s.varianceApprovedBy}` : 'Closed'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════ SUB-MODULE 3: CASH OPERATIONS & TRANSFERS ═══════════════════ */}
      {activeTab === 'payments_transfers' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPaymentsSection('payments')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  paymentsSection === 'payments'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Operational Cash In / Out (8 Flows)
              </button>
              <button
                type="button"
                onClick={() => setPaymentsSection('transfers')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  paymentsSection === 'transfers'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Safe Drops, Bank Deposits & Branch Handoffs ({metrics.pendingTransfers.length + metrics.pendingBankSettlements.length})
              </button>
            </div>
            <div className="flex items-center gap-2">
              {paymentsSection === 'payments' ? (
                <button
                  type="button"
                  onClick={() => setCashEntryModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <Plus className="w-3.5 h-3.5" /> Record Cash Movement
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setTransferModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <Landmark className="w-3.5 h-3.5" /> Request Cash Transfer
                </button>
              )}
            </div>
          </div>

          {paymentsSection === 'payments' && (
            <div className="space-y-4">
              {/* Quick-launch grid for all 8 canonical operational cash actions */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {OPERATIONAL_TYPES.map((t) => {
                  const meta = ENTRY_TYPE_META[t];
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setEntryType(t);
                        setCashEntryModalOpen(true);
                      }}
                      className="p-3.5 rounded-xl text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 transition-colors"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={`font-semibold ${
                            meta.direction === 'IN'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {meta.direction === 'IN' ? 'CASH IN' : 'CASH OUT'}
                        </span>
                        {meta.direction === 'IN' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" />
                        )}
                      </div>
                      <div className="mt-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {meta.label}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Post directly to open till
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Posted Operational Cash Payments & Receipts ({state.entries.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Voucher</th>
                        <th className="py-2.5 px-4 font-medium">Flow</th>
                        <th className="py-2.5 px-4 font-medium">Drawer</th>
                        <th className="py-2.5 px-4 font-medium">Counterparty & Remarks</th>
                        <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {state.entries.map((e) => (
                        <tr key={e.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-2.5 px-4 font-mono">{e.voucherNo}</td>
                          <td className="py-2.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                            {ENTRY_TYPE_META[e.type].label}
                          </td>
                          <td className="py-2.5 px-4 text-slate-500">{e.drawerName}</td>
                          <td className="py-2.5 px-4">
                            <div>{e.counterparty}</div>
                            <div className="text-[11px] text-slate-500">{e.note}</div>
                          </td>
                          <td
                            className={`py-2.5 px-4 font-mono tabular-nums font-semibold text-right ${
                              e.direction === 'IN'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {e.direction === 'IN' ? '+' : '−'}
                            {formatRupeesFromPaise(e.amountPaise)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {paymentsSection === 'transfers' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Transfer Code</th>
                      <th className="py-2.5 px-4 font-medium">Channel & Drawer</th>
                      <th className="py-2.5 px-4 font-medium">Destination & Slip Ref</th>
                      <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                      <th className="py-2.5 px-4 font-medium">State</th>
                      <th className="py-2.5 px-4 font-medium text-right">Supervisor Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.transfers.map((t) => (
                      <tr key={t.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono">
                          {t.transferCode}
                          <div className="text-[11px] font-sans text-slate-400">
                            {formatDateTime(t.requestedAtMs)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {t.kind.replace(/_/g, ' ')}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            From {t.drawerName} · By {t.requestedBy}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-slate-800 dark:text-slate-200">{t.destination}</div>
                          <div className="text-[11px] font-mono text-slate-500">
                            Ref: {t.bankSettlementRef || t.referenceNo}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums font-semibold text-right">
                          {formatRupeesFromPaise(t.amountPaise)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-medium ${
                              t.state === 'SETTLED_VERIFIED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : t.state === 'APPROVED'
                                  ? 'text-blue-700 dark:text-blue-400'
                                  : t.state === 'REQUESTED'
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-slate-400'
                            }`}
                          >
                            {t.state.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                          {t.state === 'REQUESTED' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handlers.approveTransfer(t.uid, 'APPROVED')}
                                className="px-2.5 py-1 rounded text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handlers.approveTransfer(t.uid, 'REJECTED')}
                                className="px-2 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {t.state === 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setVerifyTargetUid(t.uid);
                                setVerifySlipRef(t.referenceNo);
                              }}
                              className="px-2.5 py-1 rounded text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                            >
                              Verify Bank Slip
                            </button>
                          )}
                          {t.state === 'SETTLED_VERIFIED' && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Settled
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════ SUB-MODULE 4: CASH BOOK & AUDIT ═══════════════════ */}
      {activeTab === 'cash_book' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Daily Cash Book, Cashier Statements & Audit Trail
              </h1>
              <p className="text-xs text-slate-500">
                Source-linked cash ledger with cashier-wise accountability and CSV export
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateModule('reports')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Open Cash Reports <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleExportCashBook}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
              >
                <Download className="w-3.5 h-3.5" /> Export Cash Book CSV
              </button>
            </div>
          </div>

          {/* Cashier Statement Summary Grid */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Cashier Statement Summary
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 px-4 font-medium">Cashier</th>
                    <th className="py-2 px-4 font-medium text-right">Shifts</th>
                    <th className="py-2 px-4 font-medium text-right">Total Cash In</th>
                    <th className="py-2 px-4 font-medium text-right">Total Cash Out</th>
                    <th className="py-2 px-4 font-medium text-right">Net Handled</th>
                    <th className="py-2 px-4 font-medium text-right">Cumulative Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cashierStatements.map((cs) => (
                    <tr key={cs.cashier}>
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                        {cs.cashier}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-right">{cs.sessions}</td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-right text-emerald-700 dark:text-emerald-400">
                        +{formatRupeesFromPaise(cs.cashInPaise)}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-right text-rose-700 dark:text-rose-400">
                        −{formatRupeesFromPaise(cs.cashOutPaise)}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-right font-semibold">
                        {formatRupeesFromPaise(cs.cashInPaise - cs.cashOutPaise)}
                      </td>
                      <td
                        className={`py-2.5 px-4 font-mono tabular-nums text-right font-semibold ${
                          cs.variancePaise < 0
                            ? 'text-rose-600'
                            : cs.variancePaise > 0
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                        }`}
                      >
                        {cs.variancePaise >= 0 ? '+' : ''}
                        {formatRupeesFromPaise(cs.variancePaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Filterable Daily Cash Book */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="Search voucher, counterparty, source ref..."
                className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
              <select
                value={bookDrawerFilter}
                onChange={(e) => setBookDrawerFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="ALL">All Drawers</option>
                {state.drawers.map((d) => (
                  <option key={d.uid} value={d.uid}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                value={bookDirFilter}
                onChange={(e) => setBookDirFilter(e.target.value as 'ALL' | 'IN' | 'OUT')}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="ALL">In & Out</option>
                <option value="IN">Cash In Only</option>
                <option value="OUT">Cash Out Only</option>
              </select>
              <select
                value={bookTypeFilter}
                onChange={(e) => setBookTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="ALL">All Entry Types</option>
                {(Object.keys(ENTRY_TYPE_META) as CashEntryType[]).map((k) => (
                  <option key={k} value={k}>
                    {ENTRY_TYPE_META[k].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Voucher & Time</th>
                    <th className="py-2.5 px-4 font-medium">Drawer</th>
                    <th className="py-2.5 px-4 font-medium">Entry Type</th>
                    <th className="py-2.5 px-4 font-medium">Counterparty & Note</th>
                    <th className="py-2.5 px-4 font-medium">Source Link</th>
                    <th className="py-2.5 px-4 font-medium">Actor</th>
                    <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredBookEntries.map((e) => (
                    <tr key={e.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                        {e.voucherNo}
                        <div className="text-[11px] font-sans text-slate-400">
                          {formatDateTime(e.eventMs)}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">{e.drawerName}</td>
                      <td className="py-2.5 px-4 font-medium">{ENTRY_TYPE_META[e.type].label}</td>
                      <td className="py-2.5 px-4">
                        <div>{e.counterparty}</div>
                        <div className="text-[11px] text-slate-500">{e.note}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        {e.sourceRef && e.sourceModule && e.sourceModule !== 'cash' ? (
                          <button
                            type="button"
                            onClick={() => onNavigateModule(e.sourceModule as PosModuleId)}
                            className="inline-flex items-center gap-1 font-mono text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            {e.sourceRef}
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="font-mono text-slate-400">{e.sourceRef || '—'}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-slate-500">{e.actorName}</td>
                      <td
                        className={`py-2.5 px-4 font-mono tabular-nums font-semibold text-right whitespace-nowrap ${
                          e.direction === 'IN'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {e.direction === 'IN' ? '+' : '−'}
                        {formatRupeesFromPaise(e.amountPaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Audit Log */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Cash Control Audit Trail ({state.audits.length})
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.audits.slice(0, 10).map((a) => (
                <div key={a.uid} className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {a.refCode}
                    </span>{' '}
                    · <span className="font-medium text-slate-700 dark:text-slate-300">{a.action}</span> —{' '}
                    <span className="text-slate-600 dark:text-slate-400">{a.detail}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 whitespace-nowrap">
                    {a.actorName} · {formatDateTime(a.eventMs)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════ MODALS ═══════════════════ */}

      {/* Open Register Modal */}
      {openRegModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleOpenRegSubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Open Cash Register Shift</h3>
              <button type="button" onClick={() => setOpenRegModal(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-medium mb-1">Select Drawer</label>
                <select
                  value={openRegDrawerUid}
                  onChange={(e) => setOpenRegDrawerUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.drawers.map((d) => (
                    <option key={d.uid} value={d.uid}>
                      {d.name} ({d.code}) · {d.assignedCashierName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Opening Float (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={openRegFloat}
                  onChange={(e) => setOpenRegFloat(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Opening Note</label>
                <input
                  type="text"
                  value={openRegNote}
                  onChange={(e) => setOpenRegNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpenRegModal(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Open Register
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Blind Cash Close Modal (INR Denomination Counter) */}
      {blindCloseSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleBlindCloseSubmit}
            className="w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">Blind Cash Closing · {blindCloseSession.sessionCode}</h3>
                <p className="text-[11px] text-slate-500">
                  {blindCloseSession.drawerName} — Expected balance is intentionally hidden until count submission
                </p>
              </div>
              <button type="button" onClick={() => setBlindCloseSession(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {(
                  [
                    { key: 'n500', label: '₹500 Notes', mult: 500 },
                    { key: 'n200', label: '₹200 Notes', mult: 200 },
                    { key: 'n100', label: '₹100 Notes', mult: 100 },
                    { key: 'n50', label: '₹50 Notes', mult: 50 },
                    { key: 'n20', label: '₹20 Notes', mult: 20 },
                    { key: 'n10', label: '₹10 Notes', mult: 10 },
                  ] as const
                ).map((d) => (
                  <div key={d.key}>
                    <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                      {d.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={denom[d.key]}
                      onChange={(e) =>
                        setDenom((prev) => ({
                          ...prev,
                          [d.key]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Loose Coins Total (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={denom.coinsRupees}
                  onChange={(e) =>
                    setDenom((prev) => ({
                      ...prev,
                      coinsRupees: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-300">Physical Counted Total</span>
                <span className="text-base font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                  {formatRupeesFromPaise(blindTotalPaise)}
                </span>
              </div>
              <div>
                <label className="block font-medium mb-1">Closing Remarks</label>
                <input
                  type="text"
                  value={closeNote}
                  onChange={(e) => setCloseNote(e.target.value)}
                  placeholder="Optional shortage/overage explanation"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlindCloseSession(null)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
              >
                Submit Blind Count
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Drawer Modal */}
      {addDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleAddDrawerSubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Add Cash Drawer</h3>
              <button type="button" onClick={() => setAddDrawerOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Drawer Name</label>
                <input
                  type="text"
                  value={newDrawerName}
                  onChange={(e) => setNewDrawerName(e.target.value)}
                  placeholder="e.g. Festival Sweets Counter"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-1">POS Terminal Label</label>
                <input
                  type="text"
                  value={newDrawerTerminal}
                  onChange={(e) => setNewDrawerTerminal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Default Cashier</label>
                  <select
                    value={newDrawerCashierUid}
                    onChange={(e) => setNewDrawerCashierUid(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {CASH_STAFF_OPTIONS.map((s) => (
                      <option key={s.uid} value={s.uid}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Alert Limit (₹)</label>
                  <input
                    type="number"
                    min={1000}
                    value={newDrawerLimit}
                    onChange={(e) => setNewDrawerLimit(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Purpose Note</label>
                <input
                  type="text"
                  value={newDrawerNote}
                  onChange={(e) => setNewDrawerNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddDrawerOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Save Drawer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Operational Cash In/Out Modal */}
      {cashEntryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleCashEntrySubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Post Operational Cash Entry</h3>
              <button type="button" onClick={() => setCashEntryModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Open Drawer</label>
                <select
                  value={entryDrawerUid}
                  onChange={(e) => setEntryDrawerUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.drawers.map((d) => (
                    <option key={d.uid} value={d.uid}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Cash Operation Type</label>
                <select
                  value={entryType}
                  onChange={(e) => setEntryType(e.target.value as CashEntryType)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {OPERATIONAL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      [{ENTRY_TYPE_META[t].direction}] {ENTRY_TYPE_META[t].label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={entryAmount}
                    onChange={(e) => setEntryAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Source Document Ref</label>
                  <input
                    type="text"
                    value={entrySourceRef}
                    onChange={(e) => setEntrySourceRef(e.target.value)}
                    placeholder="INV / EXP / PO ref"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Counterparty / Payee</label>
                <input
                  type="text"
                  value={entryCounterparty}
                  onChange={(e) => setEntryCounterparty(e.target.value)}
                  placeholder="Customer, supplier, staff, or vendor name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Narration / Purpose</label>
                <input
                  type="text"
                  value={entryNote}
                  onChange={(e) => setEntryNote(e.target.value)}
                  placeholder="Reason for cash receipt or payout"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCashEntryModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Post Cash Voucher
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Safe Drop / Bank Deposit / Inter-Branch Transfer Modal */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleTransferSubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Request Cash Transfer / Deposit</h3>
              <button type="button" onClick={() => setTransferModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Transfer Type</label>
                <select
                  value={transferKind}
                  onChange={(e) => {
                    const next = e.target.value as CashTransferKind;
                    setTransferKind(next);
                    if (next === 'DRAWER_TO_MANAGER') setTransferDest('Branch Manager Safe (Anna Nagar)');
                    else if (next === 'BANK_DEPOSIT') setTransferDest('HDFC Bank · Anna Nagar 2nd Ave CMS');
                    else setTransferDest('Adyar Central Kitchen Petty Float');
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="DRAWER_TO_MANAGER">Drawer to Manager Safe Drop</option>
                  <option value="BANK_DEPOSIT">Bank Cash Deposit Request</option>
                  <option value="INTERBRANCH_HANDOFF">Inter-Branch Cash Handoff</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Source Drawer</label>
                  <select
                    value={transferDrawerUid}
                    onChange={(e) => setTransferDrawerUid(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {state.drawers.map((d) => (
                      <option key={d.uid} value={d.uid}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min={100}
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Destination Safe / Bank / Branch</label>
                <input
                  type="text"
                  value={transferDest}
                  onChange={(e) => setTransferDest(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Reference / Deposit Slip</label>
                <input
                  type="text"
                  value={transferRef}
                  onChange={(e) => setTransferRef(e.target.value)}
                  placeholder="Optional CDM / Safe voucher number"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Remarks</label>
                <input
                  type="text"
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Submit Transfer Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Verify Bank Settlement Modal */}
      {verifyTargetUid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Verify Bank / Branch Settlement</h3>
              <button type="button" onClick={() => setVerifyTargetUid(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <label className="block font-medium">Bank Deposit Slip / Acknowledgement UTR</label>
              <input
                type="text"
                value={verifySlipRef}
                onChange={(e) => setVerifySlipRef(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVerifyTargetUid(null)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handlers.verifyBankSettlement(verifyTargetUid, verifySlipRef);
                  setVerifyTargetUid(null);
                }}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Mark Settled
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shift Handover Modal */}
      {handoverModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleHandoverSubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Request Shift Handover</h3>
              <button type="button" onClick={() => setHandoverModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Open Drawer</label>
                <select
                  value={handoverDrawerUid}
                  onChange={(e) => setHandoverDrawerUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.drawers.map((d) => (
                    <option key={d.uid} value={d.uid}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Incoming Cashier</label>
                <select
                  value={handoverTo}
                  onChange={(e) => setHandoverTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {CASH_STAFF_OPTIONS.map((s) => (
                    <option key={s.uid} value={s.name}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Physical Cash Counted (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={handoverCounted}
                  onChange={(e) => setHandoverCounted(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Handover Note</label>
                <input
                  type="text"
                  value={handoverNote}
                  onChange={(e) => setHandoverNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHandoverModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Send Handover
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Emergency Shift Reassignment Modal */}
      {emergencyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleEmergencySubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-rose-700 dark:text-rose-400">
                Emergency Shift Reassignment (Supervisor)
              </h3>
              <button type="button" onClick={() => setEmergencyModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Open Drawer</label>
                <select
                  value={emergencyDrawerUid}
                  onChange={(e) => setEmergencyDrawerUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.drawers.map((d) => (
                    <option key={d.uid} value={d.uid}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Takeover Cashier / Supervisor</label>
                <select
                  value={emergencyTo}
                  onChange={(e) => setEmergencyTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {CASH_STAFF_OPTIONS.map((s) => (
                    <option key={s.uid} value={s.name}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Mandatory Emergency Reason</label>
                <input
                  type="text"
                  value={emergencyReason}
                  onChange={(e) => setEmergencyReason(e.target.value)}
                  placeholder="e.g. Cashier stepped out for medical emergency"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEmergencyModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-rose-700 hover:bg-rose-800 text-white"
              >
                Confirm Override
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
