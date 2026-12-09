import {
  AlertTriangle,
  ArrowRight,
  Gift,
  GitMerge,
  MessageSquarePlus,
  Repeat,
  UserPlus,
  Users,
  Wallet,
  Layers,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ActorRole,
  ComplaintRecord,
  CreditObligation,
  CustomerGroup,
  CustomerProfile,
  EngagementFeedbackSection,
  GroupMember,
  LoyaltyCreditSection,
  LoyaltyRule,
  RewardEntry,
  SubModuleId,
  WeeklyTrendPoint,
} from '../types/customers';
import {
  computeOfferEligibility,
  formatDateShort,
  formatRelativeDays,
  formatRupees,
  formatRupeesFromPaise,
} from '../utils/formatters';
import { BRANCH_INFO } from '../data/mockCustomers';
import { CustomerAvatar } from './CustomerAvatar';

interface OverviewViewProps {
  customers: CustomerProfile[];
  groups: CustomerGroup[];
  groupMembers: GroupMember[];
  rewards: RewardEntry[];
  loyaltyRule: LoyaltyRule;
  obligations: CreditObligation[];
  complaints: ComplaintRecord[];
  pointsByParty: Record<string, number>;
  weeklyTrend: WeeklyTrendPoint[];
  role: ActorRole;
  isDark: boolean;
  onNavigate: (
    tab: SubModuleId,
    inner?: LoyaltyCreditSection | EngagementFeedbackSection,
  ) => void;
  onInspectCustomer: (partyUid: string) => void;
  onOpenAddCustomer: () => void;
  onOpenCreateGroup: () => void;
  onOpenAwardPoints: () => void;
  onOpenFeedback: () => void;
  onOpenComplaint: () => void;
  onOpenMerge: () => void;
  onResolveComplaint: (complaint: ComplaintRecord) => void;
}

export function OverviewView({
  customers,
  groups,
  groupMembers,
  rewards,
  loyaltyRule,
  obligations,
  complaints,
  pointsByParty,
  weeklyTrend,
  role,
  isDark,
  onNavigate,
  onInspectCustomer,
  onOpenAddCustomer,
  onOpenCreateGroup,
  onOpenAwardPoints,
  onOpenFeedback,
  onOpenComplaint,
  onOpenMerge,
  onResolveComplaint,
}: OverviewViewProps) {
  const activeCustomers = customers.filter((c) => !c.mergedIntoUid);
  const thirtyDaysAgo = Date.now() - 30 * 86_400_000;
  const newCustomersCount = activeCustomers.filter((c) => c.joinedAtMs >= thirtyDaysAgo).length;

  const billedCount = activeCustomers.filter((c) => c.visitCount > 0).length;
  const repeatCount = activeCustomers.filter((c) => c.visitCount >= 2).length;
  const repeatRatePct = billedCount > 0 ? Math.round((repeatCount / billedCount) * 100) : 0;

  const totalLoyaltyPoints = Object.values(pointsByParty).reduce((s, n) => s + n, 0);
  const totalReceivablePaise = obligations.reduce((s, o) => s + o.outstandingPaise, 0);
  const overdueObligations = obligations.filter((o) => o.state === 'OVERDUE');
  const openComplaints = complaints.filter((c) => c.state === 'OPEN');

  // Detect duplicate phone numbers for proactive merge cue
  const phoneCounts = new Map<string, CustomerProfile[]>();
  for (const c of activeCustomers) {
    const cleanPhone = c.phone.replace(/\s+/g, '');
    if (!cleanPhone) continue;
    const list = phoneCounts.get(cleanPhone) || [];
    list.push(c);
    phoneCounts.set(cleanPhone, list);
  }
  const duplicateClusters = Array.from(phoneCounts.values()).filter((list) => list.length > 1);

  // Offer eligibility breakdown
  const tierCounts = { VIP: 0, WHOLESALE: 0, LOYALTY: 0, STANDARD: 0 };
  for (const c of activeCustomers) {
    const res = computeOfferEligibility(
      c.partyUid,
      pointsByParty[c.partyUid] || 0,
      groups,
      groupMembers,
    );
    tierCounts[res.tier]++;
  }

  const partyName = (uid: string) =>
    customers.find((c) => c.partyUid === uid)?.name || 'Customer';

  const topCustomers = [...activeCustomers]
    .sort((a, b) => b.lifetimeSpendPaise - a.lifetimeSpendPaise)
    .slice(0, 5);

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      {/* Branch Context & Command Strip */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Customers &amp; Loyalty Command Center
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
            <span>{BRANCH_INFO.businessName}</span>
            <span aria-hidden="true">·</span>
            <span>{BRANCH_INFO.branchName}</span>
            <span aria-hidden="true">·</span>
            <span>{BRANCH_INFO.planName}</span>
            <span aria-hidden="true">·</span>
            <span>Single-branch POS ledger</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAddCustomer}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Customer
          </button>
          <button
            type="button"
            onClick={onOpenCreateGroup}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5" />
            Create Group
          </button>
          <button
            type="button"
            onClick={onOpenAwardPoints}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Gift className="w-3.5 h-3.5" />
            Award Points
          </button>
          <button
            type="button"
            onClick={onOpenFeedback}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            Feedback
          </button>
          <button
            type="button"
            onClick={onOpenComplaint}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Log Complaint
          </button>
        </div>
      </div>

      {/* 5-Column KPI Strip (All 5 Overview KPIs from Kallah POS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('customers_groups')}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 rounded-xl p-4 transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Customers</span>
            <Users className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          </div>
          <div className="mt-2.5 text-2xl font-display font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {activeCustomers.length}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{groups.length} active groups</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-blue-700 dark:text-blue-400" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('customers_groups')}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600 rounded-xl p-4 transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>New (30 Days)</span>
            <UserPlus className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="mt-2.5 text-2xl font-display font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            +{newCustomersCount}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Recently added profiles</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-emerald-700 dark:text-emerald-400" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('engagement_feedback', 'feedback')}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 rounded-xl p-4 transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Repeat Rate</span>
            <Repeat className="w-4 h-4 text-sky-700 dark:text-sky-400" />
          </div>
          <div className="mt-2.5 text-2xl font-display font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {repeatRatePct}%
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{repeatCount} returning billed buyers</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-sky-700 dark:text-sky-400" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('loyalty_credit', 'loyalty')}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-600 rounded-xl p-4 transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Loyalty Points</span>
            <Gift className="w-4 h-4 text-amber-700 dark:text-amber-400" />
          </div>
          <div className="mt-2.5 text-2xl font-display font-bold text-amber-700 dark:text-amber-400 tabular-nums">
            {totalLoyaltyPoints.toLocaleString('en-IN')} pts
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {rewards.length} entries · {formatRupees(totalLoyaltyPoints * loyaltyRule.pointValueRupees)} value
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-amber-700 dark:text-amber-400" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('loyalty_credit', 'credit')}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-red-400 dark:hover:border-red-600 rounded-xl p-4 transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Receivables</span>
            <Wallet
              className={`w-4 h-4 ${
                totalReceivablePaise > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            />
          </div>
          <div
            className={`mt-2.5 text-2xl font-display font-bold tabular-nums ${
              totalReceivablePaise > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {formatRupeesFromPaise(totalReceivablePaise)}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {obligations.length} open dues · {overdueObligations.length} overdue
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-red-600 dark:text-red-400" />
          </div>
        </button>
      </div>

      {/* Main Desktop 12-Column Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left 7 Columns: Trend Chart + Top Customers Table */}
        <div className="xl:col-span-7 space-y-5">
          {/* Weekly Visit & Repeat Buyer Velocity */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                  Branch Visit Velocity &amp; Repeat Retention
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Posted counter bills vs. returning customer visits across the last 8 weeks
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 bg-blue-600 inline-block" />
                  Total Visits
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 bg-emerald-600 inline-block" />
                  Repeat Buyers
                </span>
              </div>
            </div>

            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyTrend} margin={{ top: 6, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="visitGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="repeatGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#15803D" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#15803D" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? '#1E293B' : '#E2E8F0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                      borderColor: isDark ? '#334155' : '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: isDark ? '#F1F5F9' : '#0F172A',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="visits"
                    name="Total Visits"
                    stroke="#1D4ED8"
                    strokeWidth={2}
                    fill="url(#visitGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="repeatBuyers"
                    name="Repeat Buyers"
                    stroke="#15803D"
                    strokeWidth={2}
                    fill="url(#repeatGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Value Customers Quick Table */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                  High-Value Branch Customers
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click any row to open full Customer 360 Inspector in Directory
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('customers_groups')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                View all {activeCustomers.length}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pl-5 pr-3">Customer</th>
                    <th className="py-2.5 px-3">Offer Eligibility</th>
                    <th className="py-2.5 px-3 text-right">Visits</th>
                    <th className="py-2.5 px-3 text-right">Points</th>
                    <th className="py-2.5 pl-3 pr-5 text-right">Lifetime Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {topCustomers.map((c) => {
                    const pts = pointsByParty[c.partyUid] || 0;
                    const elig = computeOfferEligibility(c.partyUid, pts, groups, groupMembers);
                    return (
                      <tr
                        key={c.partyUid}
                        onClick={() => onInspectCustomer(c.partyUid)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 pl-5 pr-3">
                          <div className="flex items-center gap-2.5">
                            <CustomerAvatar name={c.name} avatarUrl={c.avatarUrl} size="xs" />
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                {c.name}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                {c.phone}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                          {elig.label}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {c.visitCount}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400 font-medium">
                          {pts}
                        </td>
                        <td className="py-2.5 pl-3 pr-5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                          {formatRupeesFromPaise(c.lifetimeSpendPaise)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Actionable Queue + Tier Distribution + Duplicate Alert */}
        <div className="xl:col-span-5 space-y-5">
          {/* Duplicate Profile Merge Cue */}
          {duplicateClusters.length > 0 && (
            <div className="bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 rounded-xl p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                    Duplicate Phone Detected ({duplicateClusters.length} pair)
                  </div>
                  <p className="text-xs text-amber-800/90 dark:text-amber-300/80 mt-1 leading-relaxed">
                    {duplicateClusters[0].map((c) => c.name).join(' and ')} share{' '}
                    <span className="font-mono">{duplicateClusters[0][0].phone}</span>. Review and
                    merge into one profile to consolidate visits and loyalty balance.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenMerge}
                  disabled={role !== 'SUPERVISOR'}
                  title={
                    role !== 'SUPERVISOR'
                      ? 'Switch to Supervisor role in the sidebar to review profile merges'
                      : 'Open Reviewed Profile Merge'
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-700 hover:bg-amber-800 disabled:opacity-45 disabled:cursor-not-allowed text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <GitMerge className="w-3.5 h-3.5" />
                  Review Merge
                </button>
              </div>
            </div>
          )}

          {/* Open Complaints Queue */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                Open Complaints ({openComplaints.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('engagement_feedback', 'feedback')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                Open Desk
              </button>
            </div>
            {openComplaints.length === 0 ? (
              <div className="px-5 py-6 text-xs text-slate-500 dark:text-slate-400 text-center">
                All branch customer complaints are resolved.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {openComplaints.map((cmp) => (
                  <div key={cmp.recordUid} className="px-5 py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {cmp.subject}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onInspectCustomer(cmp.partyUid)}
                          className="font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400"
                        >
                          {partyName(cmp.partyUid)}
                        </button>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            cmp.severity === 'HIGH'
                              ? 'text-red-600 dark:text-red-400 font-semibold'
                              : cmp.severity === 'MEDIUM'
                                ? 'text-amber-700 dark:text-amber-400 font-medium'
                                : 'text-slate-600 dark:text-slate-400'
                          }
                        >
                          {cmp.severity} severity
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeDays(cmp.eventMs)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onResolveComplaint(cmp)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
                    >
                      Resolve
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Overdue Credit Dues Watch */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                Linked Receivables Watch
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('loyalty_credit', 'credit')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                All {obligations.length} dues
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {obligations.slice(0, 3).map((ob) => (
                <div
                  key={ob.recordUid}
                  onClick={() => onInspectCustomer(ob.partyUid)}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {partyName(ob.partyUid)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      {ob.documentNo} · Due {formatDateShort(ob.dueAtMs)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatRupeesFromPaise(ob.outstandingPaise)}
                    </div>
                    <div
                      className={`text-[11px] font-medium ${
                        ob.state === 'OVERDUE'
                          ? 'text-red-600 dark:text-red-400'
                          : ob.state === 'PARTIAL'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {ob.state}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Offer Eligibility Mix */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
                Offer Eligibility Breakdown
              </h2>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {activeCustomers.length} profiles
              </span>
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                { label: 'VIP Tier Offer (10% Off)', count: tierCounts.VIP, bar: 'bg-blue-700 dark:bg-blue-500' },
                { label: 'Wholesale Slab Eligible', count: tierCounts.WHOLESALE, bar: 'bg-indigo-600 dark:bg-indigo-400' },
                { label: 'Loyalty Offer Unlocked (25+ pts)', count: tierCounts.LOYALTY, bar: 'bg-amber-600 dark:bg-amber-400' },
                { label: 'Standard Retail', count: tierCounts.STANDARD, bar: 'bg-slate-400 dark:bg-slate-600' },
              ].map((row) => {
                const pct =
                  activeCustomers.length > 0
                    ? Math.round((row.count / activeCustomers.length) * 100)
                    : 0;
                return (
                  <div key={row.label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-slate-700 dark:text-slate-300">{row.label}</span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
