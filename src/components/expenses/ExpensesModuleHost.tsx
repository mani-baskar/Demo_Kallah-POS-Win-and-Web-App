import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Paperclip,
  Plus,
  Receipt,
  Repeat,
  ShieldCheck,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import { ExpenseOwnershipKind, RecurringExpenseSchedule } from '../../types/expenses';
import { EXPENSE_CATEGORIES } from '../../data/mockExpenses';
import { CASH_STAFF_OPTIONS } from '../../data/mockCash';
import { useExpensesModule } from '../../hooks/useExpensesModule';
import {
  exportCsv,
  formatDateTime,
  formatRupeesFromPaise,
} from '../../utils/formatters';

interface ExpensesModuleHostProps {
  expenses: ReturnType<typeof useExpensesModule>;
  role: ActorRole;
  onOpenReports: () => void;
}

const OWNERSHIP_LABELS: Record<ExpenseOwnershipKind, string> = {
  BRANCH_OPERATING: 'Branch Operating',
  SHARED_OVERHEAD: 'Shared Overhead',
  CAPITAL_ASSET: 'Capital / Equipment',
  PAYROLL_OBLIGATION: 'Payroll Obligation',
};

const SAMPLE_CSV = `Category,Title,Vendor,AmountRupees
Packaging & Consumables,Butter Paper Roll (20 rolls),Sri Murugan Packagers,1450
Delivery & Logistics,Porter Mini-Truck Cake Transfer,Porter Logistics Chennai,680
Staff Welfare & Pantry,Filter Coffee Decoction Milk & Sugar,Aavin Milk Depot,520`;

export function ExpensesModuleHost({
  expenses,
  role,
  onOpenReports,
}: ExpensesModuleHostProps) {
  const {
    state,
    activeTab,
    setActiveTab,
    entrySection,
    setEntrySection,
    recurringSection,
    setRecurringSection,
    approvalsSection,
    setApprovalsSection,
    metrics,
    handlers,
  } = expenses;

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [billFilter, setBillFilter] = useState<'ALL' | 'UNPAID' | 'OVERDUE' | 'PAID'>('ALL');
  const [csvText, setCsvText] = useState(SAMPLE_CSV);

  // Modals
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expCategory, setExpCategory] = useState(EXPENSE_CATEGORIES[2]);
  const [expTitle, setExpTitle] = useState('');
  const [expVendor, setExpVendor] = useState('');
  const [expOwnership, setExpOwnership] = useState<ExpenseOwnershipKind>('BRANCH_OPERATING');
  const [expAmount, setExpAmount] = useState('1200');
  const [expTax, setExpTax] = useState('0');
  const [expPayMode, setExpPayMode] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CREDIT_BILL'>('UPI');
  const [expReceipt, setExpReceipt] = useState('');
  const [expSourceLink, setExpSourceLink] = useState('');
  const [expNote, setExpNote] = useState('');

  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [claimStaffUid, setClaimStaffUid] = useState(CASH_STAFF_OPTIONS[0].uid);
  const [claimCategory, setClaimCategory] = useState('Delivery & Logistics');
  const [claimPurpose, setClaimPurpose] = useState('');
  const [claimAmount, setClaimAmount] = useState('450');
  const [claimReceipt, setClaimReceipt] = useState('receipt_scan.jpg');

  const [schedModalOpen, setSchedModalOpen] = useState(false);
  const [schedTitle, setSchedTitle] = useState('');
  const [schedCategory, setSchedCategory] = useState(EXPENSE_CATEGORIES[1]);
  const [schedVendor, setSchedVendor] = useState('');
  const [schedAmount, setSchedAmount] = useState('2500');
  const [schedCadence, setSchedCadence] = useState<RecurringExpenseSchedule['cadence']>('MONTHLY');
  const [schedDueDay, setSchedDueDay] = useState('10');

  const [billModalOpen, setBillModalOpen] = useState(false);
  const [billNo, setBillNo] = useState('');
  const [billCategory, setBillCategory] = useState(EXPENSE_CATEGORIES[1]);
  const [billVendor, setBillVendor] = useState('');
  const [billDue, setBillDue] = useState('22 Dec 2026');
  const [billCharge, setBillCharge] = useState('3800');
  const [billNote, setBillNote] = useState('');

  const [settleBillUid, setSettleBillUid] = useState<string | null>(null);
  const [settleMode, setSettleMode] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('UPI');
  const [settleRef, setSettleRef] = useState('');

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetCategory, setBudgetCategory] = useState(EXPENSE_CATEGORIES[2]);
  const [budgetLimit, setBudgetLimit] = useState('8000');
  const [budgetAlertPct, setBudgetAlertPct] = useState('85');

  const [attachTargetUid, setAttachTargetUid] = useState<string | null>(null);
  const [attachFileName, setAttachFileName] = useState('');

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.expenses.filter((e) => {
      if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
      if (stateFilter !== 'ALL' && e.state !== stateFilter) return false;
      if (
        q &&
        !`${e.voucherNo} ${e.title} ${e.vendorName} ${e.category} ${e.sourceCostLink || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, searchQuery, state.expenses, stateFilter]);

  const filteredBills = useMemo(() => {
    return state.bills.filter((b) => {
      if (billFilter === 'ALL') return true;
      if (billFilter === 'UNPAID') return b.state === 'UNPAID' || b.state === 'PAYMENT_REQUESTED';
      return b.state === billFilter;
    });
  }, [billFilter, state.bills]);

  const categoryBreakdown = useMemo(() => {
    return EXPENSE_CATEGORIES.map((cat) => {
      const spentPaise = metrics.categoryTotalsPaise[cat] || 0;
      const budget = state.budgets.find((b) => b.category === cat);
      const limitPaise = budget?.monthlyLimitPaise || 0;
      const pct = limitPaise > 0 ? Math.round((spentPaise / limitPaise) * 100) : 0;
      return { category: cat, spentPaise, limitPaise, pct, alertPct: budget?.alertThresholdPct || 85 };
    }).filter((row) => row.spentPaise > 0 || row.limitPaise > 0);
  }, [metrics.categoryTotalsPaise, state.budgets]);

  const handleExportExpensesCsv = () => {
    exportCsv(
      'kallah_branch_expenses.csv',
      ['Voucher', 'Date', 'Category', 'Title', 'Vendor', 'Ownership', 'Amount (INR)', 'Mode', 'State', 'Source Link', 'Receipt'],
      state.expenses.map((e) => [
        e.voucherNo,
        formatDateTime(e.incurredAtMs),
        e.category,
        e.title,
        e.vendorName,
        OWNERSHIP_LABELS[e.ownership],
        (e.amountPaise / 100).toFixed(2),
        e.paymentMode,
        e.state,
        e.sourceCostLink || '',
        e.receiptFileName || '',
      ]),
    );
  };

  const handleExpenseSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim()) return;
    handlers.saveExpense({
      category: expCategory,
      title: expTitle,
      vendorName: expVendor,
      ownership: expOwnership,
      amountRupees: Number(expAmount) || 0,
      taxRupees: Number(expTax) || 0,
      paymentMode: expPayMode,
      receiptFileName: expReceipt,
      sourceCostLink: expSourceLink,
      note: expNote,
    });
    setExpenseModalOpen(false);
    setExpTitle('');
    setExpVendor('');
    setExpReceipt('');
    setExpSourceLink('');
    setExpNote('');
  };

  const handleClaimSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!claimPurpose.trim()) return;
    const st = CASH_STAFF_OPTIONS.find((s) => s.uid === claimStaffUid) || CASH_STAFF_OPTIONS[0];
    handlers.submitReimbursementClaim({
      staffUid: st.uid,
      staffName: `${st.name} (${st.role})`,
      category: claimCategory,
      purpose: claimPurpose,
      amountRupees: Number(claimAmount) || 0,
      receiptRef: claimReceipt,
    });
    setClaimModalOpen(false);
    setClaimPurpose('');
  };

  const handleScheduleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!schedTitle.trim()) return;
    handlers.createRecurringSchedule({
      title: schedTitle,
      category: schedCategory,
      vendorName: schedVendor,
      ownership: 'BRANCH_OPERATING',
      amountRupees: Number(schedAmount) || 0,
      cadence: schedCadence,
      dueDayOfMonth: Number(schedDueDay) || 10,
    });
    setSchedModalOpen(false);
    setSchedTitle('');
    setSchedVendor('');
  };

  const handleBillSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!billVendor.trim()) return;
    handlers.registerBill({
      billNo,
      category: billCategory,
      vendorName: billVendor,
      dueDateLabel: billDue,
      chargeRupees: Number(billCharge) || 0,
      note: billNote,
    });
    setBillModalOpen(false);
    setBillNo('');
    setBillVendor('');
    setBillNote('');
  };

  const handleBudgetSubmit = (e: FormEvent) => {
    e.preventDefault();
    handlers.saveBudget(
      budgetCategory,
      Number(budgetLimit) || 5000,
      Number(budgetAlertPct) || 85,
    );
    setBudgetModalOpen(false);
  };

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      {/* ═══════════════════ SUB-MODULE 1: OVERVIEW ═══════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                Branch Operating Expenses Overview
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Current Branch Scope · Anna Nagar East — Cost recognition, utility bills, staff claims & budget tracking
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setExpenseModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> Log Expense
              </button>
              <button
                type="button"
                onClick={() => setBillModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Receipt className="w-3.5 h-3.5" /> Register Utility Bill
              </button>
              <button
                type="button"
                onClick={() => setClaimModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Wallet className="w-3.5 h-3.5" /> Submit Staff Claim
              </button>
            </div>
          </div>

          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Month Recognized Expenses</div>
              <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                {formatRupeesFromPaise(metrics.totalRecognizedPaise)}
              </div>
              <div className="mt-2 text-xs text-slate-500">
                Today: <span className="font-mono tabular-nums font-semibold">{formatRupeesFromPaise(metrics.todayRecognizedPaise)}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Outstanding Bills Due</div>
              <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
                {formatRupeesFromPaise(metrics.outstandingBillsPaise)}
              </div>
              <div className="mt-2 text-xs text-slate-500">
                {metrics.unpaidBillsCount} open bills · {metrics.overdueBillsCount} overdue
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Pending Approvals & Claims</div>
              <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                {metrics.totalPendingApprovals}
              </div>
              <div className="mt-2 text-xs text-slate-500">
                {metrics.pendingExpenses.length} expenses · {metrics.pendingClaims.length} staff claims
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Awaiting Cost Recognition</div>
              <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-blue-700 dark:text-blue-400">
                {metrics.approvedAwaitingRecognize.length + metrics.approvedClaimsAwaitingRecognize.length}
              </div>
              <div className="mt-2 text-xs text-slate-500">
                {metrics.overBudgetCount} category over monthly cap
              </div>
            </div>
          </div>

          {/* 2-Column Split: Category Preview vs Budget + Upcoming Bills & Approvals */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Category Spend vs Monthly Budget</h2>
                <button
                  type="button"
                  onClick={() => {
                    setApprovalsSection('budgets');
                    setActiveTab('approvals_budgets');
                  }}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  Manage Budgets <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="p-4 space-y-4">
                {categoryBreakdown.map((row) => {
                  const isOver = row.limitPaise > 0 && row.spentPaise > row.limitPaise;
                  const isNear = !isOver && row.pct >= row.alertPct;
                  return (
                    <div key={row.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {row.category}
                        </span>
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatRupeesFromPaise(row.spentPaise)}{' '}
                          {row.limitPaise > 0 && (
                            <span className="text-slate-400">
                              / {formatRupeesFromPaise(row.limitPaise)} ({row.pct}%)
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isOver
                              ? 'bg-rose-600'
                              : isNear
                                ? 'bg-amber-500'
                                : 'bg-blue-600'
                          }`}
                          style={{ width: `${Math.min(100, row.limitPaise > 0 ? row.pct : 25)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold">Bills Due & Approval Watch</h2>
                <button
                  type="button"
                  onClick={() => {
                    setRecurringSection('bills');
                    setActiveTab('recurring_bills');
                  }}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  View Bills <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.bills
                  .filter((b) => b.state !== 'PAID')
                  .map((b) => (
                    <div key={b.uid} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {b.vendorName} · <span className="font-mono font-normal">{b.billNo}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Due {b.dueDateLabel} ·{' '}
                          <span
                            className={
                              b.state === 'OVERDUE'
                                ? 'text-rose-600 font-semibold'
                                : 'text-amber-700 dark:text-amber-400 font-medium'
                            }
                          >
                            {b.state.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono tabular-nums text-xs font-semibold">
                          {formatRupeesFromPaise(b.chargePaise)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSettleBillUid(b.uid);
                            setSettleRef('');
                          }}
                          className="px-2.5 py-1 rounded text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                        >
                          Settle
                        </button>
                      </div>
                    </div>
                  ))}
                {metrics.pendingExpenses.map((e) => (
                  <div key={e.uid} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        Approval: {e.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {e.voucherNo} · {e.createdBy}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setApprovalsSection('approvals');
                        setActiveTab('approvals_budgets');
                      }}
                      className="px-2.5 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                    >
                      Review
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════ SUB-MODULE 2: EXPENSE ENTRY & REIMBURSEMENTS ═══════════════════ */}
      {activeTab === 'entry_claims' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              {(
                [
                  { id: 'expenses', label: `Operating Expenses (${state.expenses.length})` },
                  { id: 'claims', label: `Staff Reimbursements (${state.claims.length})` },
                  { id: 'import', label: 'Bulk CSV Import' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setEntrySection(t.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    entrySection === t.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {entrySection === 'expenses' && (
                <button
                  type="button"
                  onClick={() => setExpenseModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <Plus className="w-3.5 h-3.5" /> New Expense Voucher
                </button>
              )}
              {entrySection === 'claims' && (
                <button
                  type="button"
                  onClick={() => setClaimModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <Plus className="w-3.5 h-3.5" /> Submit Staff Claim
                </button>
              )}
            </div>
          </div>

          {entrySection === 'expenses' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search voucher, title, vendor, source link..."
                  className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="ALL">All Categories</option>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="ALL">All States</option>
                  <option value="PENDING_APPROVAL">Pending Approval</option>
                  <option value="APPROVED">Approved (Unrecognized)</option>
                  <option value="RECOGNIZED">Recognized</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Voucher</th>
                      <th className="py-2.5 px-4 font-medium">Expense & Ownership</th>
                      <th className="py-2.5 px-4 font-medium">Vendor / Source Link</th>
                      <th className="py-2.5 px-4 font-medium">Receipt</th>
                      <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                      <th className="py-2.5 px-4 font-medium">State</th>
                      <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredExpenses.map((e) => (
                      <tr key={e.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono whitespace-nowrap">
                          {e.voucherNo}
                          <div className="text-[11px] font-sans text-slate-400">
                            {formatDateTime(e.incurredAtMs)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{e.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {e.category} · {OWNERSHIP_LABELS[e.ownership]}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-slate-800 dark:text-slate-200">{e.vendorName}</div>
                          {e.sourceCostLink && (
                            <div className="text-[11px] font-mono text-blue-700 dark:text-blue-400">
                              Link: {e.sourceCostLink}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {e.receiptFileName ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                              <Paperclip className="w-3 h-3" /> {e.receiptFileName}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setAttachTargetUid(e.uid);
                                setAttachFileName(`${e.voucherNo.toLowerCase()}_bill.pdf`);
                              }}
                              className="text-[11px] text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                            >
                              <Paperclip className="w-3 h-3" /> Attach
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-right font-semibold whitespace-nowrap">
                          {formatRupeesFromPaise(e.amountPaise)}
                          <div className="text-[11px] font-normal text-slate-400">{e.paymentMode}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-medium ${
                              e.state === 'RECOGNIZED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : e.state === 'APPROVED'
                                  ? 'text-blue-700 dark:text-blue-400'
                                  : e.state === 'PENDING_APPROVAL'
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-rose-600'
                            }`}
                          >
                            {e.state.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                          {e.state === 'PENDING_APPROVAL' && (
                            <button
                              type="button"
                              onClick={() => handlers.reviewExpense(e.uid, 'APPROVED', 'Verified voucher')}
                              className="px-2 py-1 rounded text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                            >
                              Approve
                            </button>
                          )}
                          {e.state === 'APPROVED' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handlers.recognizeExpense(e.uid, false)}
                                className="px-2 py-1 rounded text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                              >
                                Recognize Cost
                              </button>
                              {e.paymentMode === 'CASH' && (
                                <button
                                  type="button"
                                  onClick={() => handlers.recognizeExpense(e.uid, true)}
                                  className="px-2 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                                >
                                  Pay Cash Till
                                </button>
                              )}
                            </>
                          )}
                          {e.state === 'RECOGNIZED' && (
                            <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                              Recognized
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

          {entrySection === 'claims' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Claim Ref</th>
                      <th className="py-2.5 px-4 font-medium">Staff Member</th>
                      <th className="py-2.5 px-4 font-medium">Category & Purpose</th>
                      <th className="py-2.5 px-4 font-medium">Receipt</th>
                      <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                      <th className="py-2.5 px-4 font-medium">State</th>
                      <th className="py-2.5 px-4 font-medium text-right">Workflow</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.claims.map((c) => (
                      <tr key={c.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono">
                          {c.claimNo}
                          <div className="text-[11px] font-sans text-slate-400">
                            {formatDateTime(c.submittedAtMs)}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                          {c.staffName}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium">{c.category}</div>
                          <div className="text-[11px] text-slate-500">{c.purpose}</div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{c.receiptRef}</td>
                        <td className="py-3 px-4 font-mono tabular-nums font-semibold text-right">
                          {formatRupeesFromPaise(c.amountPaise)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-medium ${
                              c.state === 'RECOGNIZED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : c.state === 'APPROVED'
                                  ? 'text-blue-700 dark:text-blue-400'
                                  : c.state === 'SUBMITTED'
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-rose-600'
                            }`}
                          >
                            {c.state}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                          {c.state === 'SUBMITTED' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handlers.reviewReimbursementClaim(c.uid, 'APPROVED')}
                                className="px-2 py-1 rounded text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handlers.reviewReimbursementClaim(c.uid, 'REJECTED')}
                                className="px-2 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {c.state === 'APPROVED' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handlers.recognizeReimbursementClaim(c.uid, false)}
                                className="px-2 py-1 rounded text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                              >
                                Recognize Cost
                              </button>
                              <button
                                type="button"
                                onClick={() => handlers.recognizeReimbursementClaim(c.uid, true)}
                                className="px-2 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                              >
                                Pay Cash + Recognize
                              </button>
                            </>
                          )}
                          {c.state === 'RECOGNIZED' && (
                            <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                              {c.recognizedExpenseVoucher}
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

          {entrySection === 'import' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Bulk Import Operating Expenses (CSV)</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Format: <span className="font-mono">Category,Title,Vendor,AmountRupees</span> — staged into Supervisor approval queue
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const count = handlers.bulkImportExpensesCsv(csvText);
                    if (count > 0) setEntrySection('expenses');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <Upload className="w-3.5 h-3.5" /> Validate & Import Rows
                </button>
              </div>
              <textarea
                rows={7}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs"
              />
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════ SUB-MODULE 3: RECURRING & BILLS DUE ═══════════════════ */}
      {activeTab === 'recurring_bills' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setRecurringSection('recurring')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  recurringSection === 'recurring'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Recurring Schedules & Due Calendar ({state.schedules.length})
              </button>
              <button
                type="button"
                onClick={() => setRecurringSection('bills')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  recurringSection === 'bills'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Utility & Vendor Bills Due ({metrics.unpaidBillsCount} unpaid)
              </button>
            </div>
            <div>
              {recurringSection === 'recurring' ? (
                <button
                  type="button"
                  onClick={() => setSchedModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <Repeat className="w-3.5 h-3.5" /> New Recurring Schedule
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setBillModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <Plus className="w-3.5 h-3.5" /> Register Bill
                </button>
              )}
            </div>
          </div>

          {recurringSection === 'recurring' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Schedule</th>
                      <th className="py-2.5 px-4 font-medium">Expense & Vendor</th>
                      <th className="py-2.5 px-4 font-medium">Cadence & Due Calendar</th>
                      <th className="py-2.5 px-4 font-medium text-right">Cycle Amount</th>
                      <th className="py-2.5 px-4 font-medium">Last Cycle</th>
                      <th className="py-2.5 px-4 font-medium text-right">Generate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.schedules.map((s) => (
                      <tr key={s.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono">{s.scheduleCode}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{s.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {s.category} · {s.vendorName}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                            <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                            {s.cadence} · Due {s.nextDueLabel}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums font-semibold text-right">
                          {formatRupeesFromPaise(s.amountPaise)}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-500">
                          {s.lastGeneratedCycle || 'Not run'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handlers.generateCycleDraft(s.uid)}
                            className="px-2.5 py-1 rounded text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                          >
                            Generate Cycle Draft
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {recurringSection === 'bills' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5">
                {(['ALL', 'UNPAID', 'OVERDUE', 'PAID'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setBillFilter(f)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                      billFilter === f
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Bill No</th>
                      <th className="py-2.5 px-4 font-medium">Vendor & Utility</th>
                      <th className="py-2.5 px-4 font-medium">Due Date</th>
                      <th className="py-2.5 px-4 font-medium text-right">Bill Charge</th>
                      <th className="py-2.5 px-4 font-medium">Status</th>
                      <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredBills.map((b) => (
                      <tr key={b.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono">{b.billNo}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{b.vendorName}</div>
                          <div className="text-[11px] text-slate-500">
                            {b.category} · {b.note}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{b.dueDateLabel}</td>
                        <td className="py-3 px-4 font-mono tabular-nums font-semibold text-right">
                          {formatRupeesFromPaise(b.chargePaise)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-medium ${
                              b.state === 'PAID'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : b.state === 'OVERDUE'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {b.state.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                          {b.state !== 'PAID' ? (
                            <>
                              {b.state !== 'PAYMENT_REQUESTED' && (
                                <button
                                  type="button"
                                  onClick={() => handlers.requestBillPayment(b.uid)}
                                  className="px-2 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700"
                                >
                                  Request Pay
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setSettleBillUid(b.uid);
                                  setSettleRef('');
                                }}
                                className="px-2.5 py-1 rounded text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                              >
                                Mark Settled
                              </button>
                            </>
                          ) : (
                            <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                              {b.paymentMode} · {b.settlementRef}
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

      {/* ═══════════════════ SUB-MODULE 4: APPROVALS, BUDGETS & AUDIT ═══════════════════ */}
      {activeTab === 'approvals_budgets' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              {(
                [
                  { id: 'approvals', label: `Approvals & Controls (${metrics.totalPendingApprovals})` },
                  { id: 'budgets', label: `Category Budgets (${state.budgets.length})` },
                  { id: 'audit', label: `Audit History (${state.audits.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setApprovalsSection(t.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    approvalsSection === t.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {approvalsSection === 'budgets' && (
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <Plus className="w-3.5 h-3.5" /> Set Category Budget
                </button>
              )}
              <button
                type="button"
                onClick={onOpenReports}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                Expense Reports <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleExportExpensesCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
          </div>

          {approvalsSection === 'approvals' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-semibold">Supervisor Expense & Reimbursement Approval Queue</span>
                <span className="text-slate-500">
                  Policy: {role === 'SUPERVISOR' ? 'Supervisor Authority Unlocked' : 'Cashier Read-Only (Switch role to approve)'}
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {metrics.pendingExpenses.map((e) => (
                  <div key={e.uid} className="p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {e.voucherNo} · {e.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {e.category} · {e.vendorName} · {OWNERSHIP_LABELS[e.ownership]} · Logged by {e.createdBy}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono tabular-nums text-sm font-bold">
                        {formatRupeesFromPaise(e.amountPaise)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlers.reviewExpense(e.uid, 'APPROVED', 'Supervisor approved')}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handlers.reviewExpense(e.uid, 'REJECTED', 'Insufficient receipt')}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
                {metrics.pendingClaims.map((c) => (
                  <div key={c.uid} className="p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Staff Claim {c.claimNo} · {c.staffName}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {c.category} · {c.purpose} · Receipt: {c.receiptRef}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono tabular-nums text-sm font-bold">
                        {formatRupeesFromPaise(c.amountPaise)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlers.reviewReimbursementClaim(c.uid, 'APPROVED')}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                      >
                        Approve Claim
                      </button>
                      <button
                        type="button"
                        onClick={() => handlers.reviewReimbursementClaim(c.uid, 'REJECTED')}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
                {metrics.totalPendingApprovals === 0 && (
                  <div className="p-10 text-center text-xs text-slate-500">
                    Zero expenses or staff claims awaiting approval.
                  </div>
                )}
              </div>
            </div>
          )}

          {approvalsSection === 'budgets' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Expense Category</th>
                      <th className="py-2.5 px-4 font-medium text-right">Monthly Budget</th>
                      <th className="py-2.5 px-4 font-medium text-right">Recognized Actual</th>
                      <th className="py-2.5 px-4 font-medium text-right">Remaining / Variance</th>
                      <th className="py-2.5 px-4 font-medium text-right">Utilization</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.budgets.map((b) => {
                      const actual = metrics.categoryTotalsPaise[b.category] || 0;
                      const remaining = b.monthlyLimitPaise - actual;
                      const pct = Math.round((actual / Math.max(1, b.monthlyLimitPaise)) * 100);
                      return (
                        <tr key={b.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                            {b.category}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-right">
                            {formatRupeesFromPaise(b.monthlyLimitPaise)}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-right font-semibold">
                            {formatRupeesFromPaise(actual)}
                          </td>
                          <td
                            className={`py-3 px-4 font-mono tabular-nums text-right font-semibold ${
                              remaining < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {remaining < 0 ? 'Over by ' : ''}
                            {formatRupeesFromPaise(Math.abs(remaining))}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-right">
                            <span
                              className={
                                pct > 100
                                  ? 'text-rose-600 font-bold'
                                  : pct >= b.alertThresholdPct
                                    ? 'text-amber-600 font-semibold'
                                    : 'text-slate-600 dark:text-slate-300'
                              }
                            >
                              {pct}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {approvalsSection === 'audit' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {state.audits.map((a) => (
                <div key={a.uid} className="px-4 py-3 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {a.refCode}
                    </span>{' '}
                    · <span className="font-medium text-slate-700 dark:text-slate-300">{a.action}</span> —{' '}
                    <span className="text-slate-600 dark:text-slate-400">{a.detail}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">
                    {a.actorName} · {formatDateTime(a.eventMs)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════ MODALS ═══════════════════ */}

      {/* Create Expense Modal */}
      {expenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleExpenseSubmit}
            className="w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Create Operating Expense Voucher</h3>
              <button type="button" onClick={() => setExpenseModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Category</label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Ownership Classification</label>
                  <select
                    value={expOwnership}
                    onChange={(e) => setExpOwnership(e.target.value as ExpenseOwnershipKind)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {(Object.keys(OWNERSHIP_LABELS) as ExpenseOwnershipKind[]).map((k) => (
                      <option key={k} value={k}>
                        {OWNERSHIP_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Expense Title</label>
                <input
                  type="text"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="e.g. Deck Oven Gas Burner Nozzle Replacement"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Vendor / Payee</label>
                  <input
                    type="text"
                    value={expVendor}
                    onChange={(e) => setExpVendor(e.target.value)}
                    placeholder="Vendor or shop name"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Payment Mode</label>
                  <select
                    value={expPayMode}
                    onChange={(e) => setExpPayMode(e.target.value as any)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="CASH">Cash Drawer</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank NEFT / IMPS</option>
                    <option value="CREDIT_BILL">Vendor Credit Bill</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">GST / Tax (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={expTax}
                    onChange={(e) => setExpTax(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Receipt Filename / Ref</label>
                  <input
                    type="text"
                    value={expReceipt}
                    onChange={(e) => setExpReceipt(e.target.value)}
                    placeholder="e.g. bill_dec09.pdf"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Source Cost Link (Optional)</label>
                  <input
                    type="text"
                    value={expSourceLink}
                    onChange={(e) => setExpSourceLink(e.target.value)}
                    placeholder="PO / Asset / Ticket ref"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Notes</label>
                <input
                  type="text"
                  value={expNote}
                  onChange={(e) => setExpNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setExpenseModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Save Expense
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Submit Staff Claim Modal */}
      {claimModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleClaimSubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Submit Staff Reimbursement Claim</h3>
              <button type="button" onClick={() => setClaimModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Staff Member</label>
                <select
                  value={claimStaffUid}
                  onChange={(e) => setClaimStaffUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {CASH_STAFF_OPTIONS.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Category</label>
                  <select
                    value={claimCategory}
                    onChange={(e) => setClaimCategory(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={claimAmount}
                    onChange={(e) => setClaimAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Purpose / Details</label>
                <input
                  type="text"
                  value={claimPurpose}
                  onChange={(e) => setClaimPurpose(e.target.value)}
                  placeholder="Fuel, urgent raw material pickup, etc."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Receipt Reference</label>
                <input
                  type="text"
                  value={claimReceipt}
                  onChange={(e) => setClaimReceipt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setClaimModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Submit Claim
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Recurring Schedule Modal */}
      {schedModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleScheduleSubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Create Recurring Expense Schedule</h3>
              <button type="button" onClick={() => setSchedModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Schedule Title</label>
                <input
                  type="text"
                  value={schedTitle}
                  onChange={(e) => setSchedTitle(e.target.value)}
                  placeholder="e.g. Weekly Waste Disposal & Grease Trap Service"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Category</label>
                  <select
                    value={schedCategory}
                    onChange={(e) => setSchedCategory(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Cadence</label>
                  <select
                    value={schedCadence}
                    onChange={(e) => setSchedCadence(e.target.value as any)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                    <option value="QUARTERLY">Quarterly</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Vendor</label>
                <input
                  type="text"
                  value={schedVendor}
                  onChange={(e) => setSchedVendor(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Expected Amount (₹)</label>
                  <input
                    type="number"
                    min={10}
                    value={schedAmount}
                    onChange={(e) => setSchedAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Due Day (1-28)</label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={schedDueDay}
                    onChange={(e) => setSchedDueDay(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSchedModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Save Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Register Bill Modal */}
      {billModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleBillSubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Register Utility / Vendor Bill Due</h3>
              <button type="button" onClick={() => setBillModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Bill Number</label>
                  <input
                    type="text"
                    value={billNo}
                    onChange={(e) => setBillNo(e.target.value)}
                    placeholder="e.g. CMWSSB-2026-88"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Category</label>
                  <select
                    value={billCategory}
                    onChange={(e) => setBillCategory(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Utility / Service Vendor</label>
                <input
                  type="text"
                  value={billVendor}
                  onChange={(e) => setBillVendor(e.target.value)}
                  placeholder="e.g. Metro Water / TANGEDCO"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Amount Due (₹)</label>
                  <input
                    type="number"
                    min={10}
                    value={billCharge}
                    onChange={(e) => setBillCharge(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Due Date</label>
                  <input
                    type="text"
                    value={billDue}
                    onChange={(e) => setBillDue(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Bill Description</label>
                <input
                  type="text"
                  value={billNote}
                  onChange={(e) => setBillNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBillModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Register Bill
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Settle Bill Modal */}
      {settleBillUid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Settle Utility / Vendor Bill</h3>
              <button type="button" onClick={() => setSettleBillUid(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Settlement Method</label>
                <select
                  value={settleMode}
                  onChange={(e) => setSettleMode(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="UPI">UPI Payment</option>
                  <option value="BANK_TRANSFER">Bank NEFT / IMPS</option>
                  <option value="CASH">Cash Drawer (Posts Live Cash Out)</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">UTR / Payment Reference</label>
                <input
                  type="text"
                  value={settleRef}
                  onChange={(e) => setSettleRef(e.target.value)}
                  placeholder="UTR / Receipt No"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSettleBillUid(null)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handlers.markBillSettled(settleBillUid, settleMode, settleRef);
                  setSettleBillUid(null);
                }}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white"
              >
                Confirm Settlement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Set Category Budget Modal */}
      {budgetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleBudgetSubmit}
            className="w-full max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Set Category Monthly Budget</h3>
              <button type="button" onClick={() => setBudgetModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Category</label>
                <select
                  value={budgetCategory}
                  onChange={(e) => setBudgetCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Monthly Cap (₹)</label>
                <input
                  type="number"
                  min={500}
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Warning Threshold (%)</label>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={budgetAlertPct}
                  onChange={(e) => setBudgetAlertPct(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBudgetModalOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Save Budget
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Attach Receipt Modal */}
      {attachTargetUid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Attach Expense Receipt Evidence</h3>
              <button type="button" onClick={() => setAttachTargetUid(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <label className="block font-medium">Scanned Bill / PDF Filename</label>
              <input
                type="text"
                value={attachFileName}
                onChange={(e) => setAttachFileName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAttachTargetUid(null)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handlers.attachReceipt(attachTargetUid, attachFileName);
                  setAttachTargetUid(null);
                }}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Attach File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
