import { useMemo, useState } from 'react';
import {
  Award,
  Edit3,
  ExternalLink,
  Gift,
  Info,
  Plus,
  RotateCcw,
  Search,
  Wallet,
} from 'lucide-react';
import {
  ActorRole,
  CreditObligation,
  CustomerGroup,
  CustomerProfile,
  GroupMember,
  LoyaltyCreditSection,
  LoyaltyRule,
  ObligationState,
  RewardEntry,
  RewardEntryKind,
} from '../types/customers';
import {
  computeOfferEligibility,
  formatDateShort,
  formatDateTime,
  formatRupees,
  formatRupeesFromPaise,
} from '../utils/formatters';
import { CustomerAvatar } from './CustomerAvatar';

interface LoyaltyCreditViewProps {
  section: LoyaltyCreditSection;
  onChangeSection: (section: LoyaltyCreditSection) => void;
  customers: CustomerProfile[];
  groups: CustomerGroup[];
  groupMembers: GroupMember[];
  rewards: RewardEntry[];
  loyaltyRule: LoyaltyRule;
  obligations: CreditObligation[];
  pointsByParty: Record<string, number>;
  role: ActorRole;
  onOpenEditRule: () => void;
  onOpenAwardPoints: () => void;
  onOpenRedeemAdjust: () => void;
  onOpenReverseReward: (entry: RewardEntry) => void;
  onInspectCustomer: (partyUid: string) => void;
  onLogReminder: (partyUid: string, documentNo: string, amountText: string) => void;
}

export function LoyaltyCreditView({
  section,
  onChangeSection,
  customers,
  groups,
  groupMembers,
  rewards,
  loyaltyRule,
  obligations,
  pointsByParty,
  role,
  onOpenEditRule,
  onOpenAwardPoints,
  onOpenRedeemAdjust,
  onOpenReverseReward,
  onInspectCustomer,
  onLogReminder,
}: LoyaltyCreditViewProps) {
  const [kindFilter, setKindFilter] = useState<'ALL' | RewardEntryKind>('ALL');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'VIP' | 'WHOLESALE' | 'LOYALTY'>('ALL');

  const [creditStateFilter, setCreditStateFilter] = useState<'ALL' | ObligationState>('ALL');
  const [creditSearch, setCreditSearch] = useState('');

  const activeCustomers = useMemo(
    () => customers.filter((c) => !c.mergedIntoUid),
    [customers],
  );

  const customerById = useMemo(
    () => new Map(customers.map((c) => [c.partyUid, c])),
    [customers],
  );

  const reversedIds = useMemo(
    () => new Set(rewards.filter((r) => r.reversalOf).map((r) => r.reversalOf!)),
    [rewards],
  );

  const partyName = (uid: string) => customerById.get(uid)?.name || 'Customer';

  // Loyalty totals
  const totalPoints = Object.values(pointsByParty).reduce((s, n) => s + n, 0);
  const totalEarned = rewards
    .filter((r) => r.pointsDelta > 0)
    .reduce((s, r) => s + r.pointsDelta, 0);
  const totalDeducted = rewards
    .filter((r) => r.pointsDelta < 0)
    .reduce((s, r) => s + Math.abs(r.pointsDelta), 0);

  // Credit totals
  const totalReceivablePaise = obligations.reduce((s, o) => s + o.outstandingPaise, 0);
  const overduePaise = obligations
    .filter((o) => o.state === 'OVERDUE')
    .reduce((s, o) => s + o.outstandingPaise, 0);
  const overdueCount = obligations.filter((o) => o.state === 'OVERDUE').length;

  const filteredRewards = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return rewards.filter((r) => {
      if (kindFilter !== 'ALL' && r.entryKind !== kindFilter) return false;
      if (q) {
        const hay = `${partyName(r.partyUid)} ${r.documentNo} ${r.note} ${r.entryKind}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rewards, kindFilter, ledgerSearch, customerById]);

  const eligibilityRows = useMemo(() => {
    return activeCustomers
      .map((c) => {
        const pts = pointsByParty[c.partyUid] || 0;
        const elig = computeOfferEligibility(c.partyUid, pts, groups, groupMembers);
        return { customer: c, points: pts, ...elig };
      })
      .filter((row) => (tierFilter === 'ALL' ? true : row.tier === tierFilter))
      .sort((a, b) => b.points - a.points);
  }, [activeCustomers, pointsByParty, groups, groupMembers, tierFilter]);

  const filteredObligations = useMemo(() => {
    const q = creditSearch.trim().toLowerCase();
    return obligations.filter((ob) => {
      if (creditStateFilter !== 'ALL' && ob.state !== creditStateFilter) return false;
      if (q) {
        const cust = customerById.get(ob.partyUid);
        const hay = `${ob.documentNo} ${cust?.name || ''} ${cust?.phone || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [obligations, creditStateFilter, creditSearch, customerById]);

  const agingText = (dueAtMs: number) => {
    const diff = Math.round((Date.now() - dueAtMs) / 86_400_000);
    if (diff > 0) return `${diff}d overdue`;
    if (diff === 0) return 'Due today';
    return `Due in ${Math.abs(diff)}d`;
  };

  return (
    <div className="p-6 space-y-5 max-w-[1600px] mx-auto">
      {/* Unified Loyalty Rule + Receivables Command Strip */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-5">
        <div className="flex flex-wrap items-center gap-6">
          {/* Loyalty Summary */}
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
              <Award className="w-4 h-4" />
              <span>Loyalty Pool</span>
            </div>
            <div className="text-xl font-display font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {totalPoints.toLocaleString('en-IN')} pts
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-2">
                ({formatRupees(totalPoints * loyaltyRule.pointValueRupees)})
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {loyaltyRule.pointsPerHundredRupees} pt / ₹100 · +{totalEarned} earned · -
              {totalDeducted} used
            </div>
          </div>

          <div className="h-10 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

          {/* Credit Receivables Summary */}
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
              <Wallet className="w-4 h-4" />
              <span>Linked Receivables</span>
            </div>
            <div className="text-xl font-display font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatRupeesFromPaise(totalReceivablePaise)}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-2">
                ({obligations.length} dues)
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {overdueCount} overdue ({formatRupeesFromPaise(overduePaise)}) · Read-only Credit link
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenEditRule}
            disabled={role !== 'SUPERVISOR'}
            title={
              role !== 'SUPERVISOR'
                ? 'Supervisor authority required to edit loyalty rules'
                : 'Configure loyalty earn ratio'
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Rule
          </button>
          <button
            type="button"
            onClick={onOpenRedeemAdjust}
            disabled={role !== 'SUPERVISOR'}
            title={
              role !== 'SUPERVISOR'
                ? 'Supervisor authority required to redeem or adjust points'
                : 'Post redemption or manual adjustment'
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Gift className="w-3.5 h-3.5" />
            Redeem / Adjust
          </button>
          <button
            type="button"
            onClick={onOpenAwardPoints}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Award Sale Points
          </button>
        </div>
      </div>

      {/* Inner View Switcher: Loyalty Ledger & Tiers vs Linked Credit & Dues */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => onChangeSection('loyalty')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              section === 'loyalty'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Loyalty Ledger &amp; Offer Tiers ({rewards.length})
          </button>
          <button
            type="button"
            onClick={() => onChangeSection('credit')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              section === 'credit'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            Credit &amp; Dues Receivables ({obligations.length})
          </button>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          {section === 'loyalty'
            ? loyaltyRule.summary
            : 'Linked read-only summary from Credit & Dues owner module'}
        </div>
      </div>

      {/* SECTION A: LOYALTY LEDGER & OFFER ELIGIBILITY */}
      {section === 'loyalty' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Points Ledger */}
          <div className="xl:col-span-8 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                Points Ledger ({filteredRewards.length})
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={ledgerSearch}
                    onChange={(e) => setLedgerSearch(e.target.value)}
                    placeholder="Filter bill or customer..."
                    className="pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 w-44"
                  />
                </div>

                <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/70 dark:border-slate-800">
                  {(['ALL', 'EARN', 'REDEEM', 'ADJUSTMENT', 'REVERSAL'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setKindFilter(k)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        kindFilter === k
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {k === 'ALL'
                        ? 'All'
                        : k === 'ADJUSTMENT'
                          ? 'Adj'
                          : k.charAt(0) + k.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pl-5 pr-3">Date &amp; Ref</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Type &amp; Reason</th>
                    <th className="py-2.5 px-3 text-right">Points</th>
                    <th className="py-2.5 pl-3 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {filteredRewards.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-10 text-center text-slate-500 dark:text-slate-400"
                      >
                        No loyalty entries match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRewards.map((r) => {
                      const isReversed = reversedIds.has(r.recordUid);
                      const canReverse = r.entryKind === 'EARN' && !isReversed;
                      return (
                        <tr
                          key={r.recordUid}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 pl-5 pr-3 whitespace-nowrap">
                            <div className="font-mono font-medium text-slate-800 dark:text-slate-200">
                              {r.documentNo}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {formatDateTime(r.eventMs)}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => onInspectCustomer(r.partyUid)}
                              className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 text-left"
                            >
                              {partyName(r.partyUid)}
                            </button>
                          </td>
                          <td className="py-3 px-3 max-w-[280px]">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`font-semibold text-[11px] ${
                                  r.entryKind === 'EARN'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : r.entryKind === 'REVERSAL'
                                      ? 'text-red-600 dark:text-red-400'
                                      : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {r.entryKind}
                              </span>
                              {isReversed && (
                                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                  · Reversed
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {r.note}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                            <span
                              className={
                                r.pointsDelta >= 0
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-red-600 dark:text-red-400'
                              }
                            >
                              {r.pointsDelta >= 0 ? `+${r.pointsDelta}` : r.pointsDelta} pts
                            </span>
                          </td>
                          <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                            {canReverse ? (
                              <button
                                type="button"
                                onClick={() => onOpenReverseReward(r)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-red-300 hover:text-red-600 dark:hover:border-red-800 dark:hover:text-red-400 transition-colors"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Reverse
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                {isReversed ? 'Voided' : 'Posted'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Offer Eligibility Matrix */}
          <div className="xl:col-span-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                  Customer Offer Eligibility
                </h2>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {eligibilityRows.length} profiles
                </span>
              </div>
              <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg w-full">
                {(
                  [
                    { id: 'ALL', label: 'All' },
                    { id: 'VIP', label: 'VIP' },
                    { id: 'WHOLESALE', label: 'Whls' },
                    { id: 'LOYALTY', label: '25+ Pts' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTierFilter(t.id)}
                    className={`flex-1 py-1 text-[11px] font-medium rounded-md transition-colors ${
                      tierFilter === t.id
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[520px] overflow-y-auto">
              {eligibilityRows.map((row) => (
                <div
                  key={row.customer.partyUid}
                  onClick={() => onInspectCustomer(row.customer.partyUid)}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CustomerAvatar
                      name={row.customer.name}
                      avatarUrl={row.customer.avatarUrl}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {row.customer.name}
                      </div>
                      <div
                        className={`text-[11px] truncate ${
                          row.tier === 'VIP'
                            ? 'text-blue-700 dark:text-blue-400 font-medium'
                            : row.tier === 'WHOLESALE'
                              ? 'text-indigo-700 dark:text-indigo-400 font-medium'
                              : row.tier === 'LOYALTY'
                                ? 'text-amber-700 dark:text-amber-400 font-medium'
                                : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {row.label}
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300 shrink-0">
                    {row.points} pts
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION B: LINKED CREDIT & DUES RECEIVABLES */}
      {section === 'credit' && (
        <div className="space-y-4">
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2.5">
              <Info className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
              <span>
                Permission-gated linked receivables surface (
                <span className="font-mono">customers.credit_dues</span>) — Balances are owned by
                the Credit &amp; Dues module; WhatsApp reminders log directly into Customer
                Engagement.
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              Read-only ledger
            </span>
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                Open Credit Obligations ({filteredObligations.length})
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={creditSearch}
                    onChange={(e) => setCreditSearch(e.target.value)}
                    placeholder="Search bill or customer..."
                    className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 w-52"
                  />
                </div>

                <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/70 dark:border-slate-800">
                  {(['ALL', 'OVERDUE', 'PARTIAL', 'OPEN'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCreditStateFilter(st)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        creditStateFilter === st
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredObligations.length === 0 ? (
              <div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400">
                No open customer credit dues match this filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 pl-5 pr-3">Invoice No</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Issued / Due</th>
                      <th className="py-2.5 px-3 text-right">Original Bill</th>
                      <th className="py-2.5 px-3 text-right">Outstanding</th>
                      <th className="py-2.5 px-3">State</th>
                      <th className="py-2.5 pl-3 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                    {filteredObligations.map((ob) => {
                      const cust = customerById.get(ob.partyUid);
                      return (
                        <tr
                          key={ob.recordUid}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 pl-5 pr-3 font-mono font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {ob.documentNo}
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => onInspectCustomer(ob.partyUid)}
                              className="flex items-center gap-2.5 text-left group"
                            >
                              <CustomerAvatar
                                name={cust?.name || 'Customer'}
                                avatarUrl={cust?.avatarUrl}
                                size="xs"
                              />
                              <div>
                                <div className="font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400">
                                  {cust?.name || ob.partyUid}
                                </div>
                                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                  {cust?.phone || '—'}
                                </div>
                              </div>
                            </button>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="text-slate-700 dark:text-slate-300 tabular-nums">
                              Issued {formatDateShort(ob.issuedAtMs)}
                            </div>
                            <div
                              className={`text-[11px] tabular-nums ${
                                ob.state === 'OVERDUE'
                                  ? 'text-red-600 dark:text-red-400 font-medium'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              Due {formatDateShort(ob.dueAtMs)} · {agingText(ob.dueAtMs)}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {formatRupeesFromPaise(ob.originalPaise)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatRupeesFromPaise(ob.outstandingPaise)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`text-[11px] font-semibold ${
                                ob.state === 'OVERDUE'
                                  ? 'text-red-600 dark:text-red-400'
                                  : ob.state === 'PARTIAL'
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-blue-700 dark:text-blue-400'
                              }`}
                            >
                              {ob.state}
                            </span>
                          </td>
                          <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() =>
                                onLogReminder(
                                  ob.partyUid,
                                  ob.documentNo,
                                  formatRupeesFromPaise(ob.outstandingPaise),
                                )
                              }
                              className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              WhatsApp Reminder
                            </button>
                            <button
                              type="button"
                              onClick={() => onInspectCustomer(ob.partyUid)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                            >
                              Profile
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
