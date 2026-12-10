import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ClipboardCheck,
  Eye,
  EyeOff,
  IndianRupee,
  Package,
  PackagePlus,
  QrCode,
  Receipt,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  TrendingUp,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import {
  DashboardFeatureVisibility,
  DashboardLiveMetrics,
  DashboardPeriodId,
  DashboardSubModuleId,
} from '../../types/dashboard';
import { PosModuleId } from '../../data/moduleRegistry';
import { formatPaiseShort, formatRupeesFromPaise } from '../../utils/formatters';

const VISIBILITY_KEY = 'kallah_pos_dashboard_visibility_v1';

const DEFAULT_VISIBILITY: DashboardFeatureVisibility = {
  showKpiGrid: true,
  showAttentionStrip: true,
  showSalesTrend: true,
  showProfitPreview: true,
  showPaymentPie: true,
};

const PERIOD_MULTIPLIER: Record<
  DashboardPeriodId,
  { label: string; caption: string; salesFactor: number; billsFactor: number; expensePaise: number; purchasePaise: number }
> = {
  today: {
    label: 'Today',
    caption: '09 Dec 2026 · Active Shift',
    salesFactor: 1,
    billsFactor: 1,
    expensePaise: 345000,
    purchasePaise: 1850000,
  },
  last_7_days: {
    label: 'Last 7 Days',
    caption: '03 Dec – 09 Dec 2026',
    salesFactor: 6.4,
    billsFactor: 6.2,
    expensePaise: 2480000,
    purchasePaise: 14250000,
  },
  this_month: {
    label: 'This Month',
    caption: 'Dec 2026 MTD',
    salesFactor: 18.5,
    billsFactor: 17.8,
    expensePaise: 7850000,
    purchasePaise: 46800000,
  },
};

const TREND_BY_PERIOD: Record<
  DashboardPeriodId,
  { label: string; salesRupees: number; collectionsRupees: number }[]
> = {
  today: [
    { label: '08 AM', salesRupees: 4820, collectionsRupees: 4820 },
    { label: '10 AM', salesRupees: 9640, collectionsRupees: 8200 },
    { label: '12 PM', salesRupees: 14280, collectionsRupees: 11850 },
    { label: '02 PM', salesRupees: 11900, collectionsRupees: 10400 },
    { label: '04 PM', salesRupees: 18450, collectionsRupees: 15900 },
    { label: '06 PM', salesRupees: 24600, collectionsRupees: 21100 },
  ],
  last_7_days: [
    { label: '03 Dec', salesRupees: 46200, collectionsRupees: 41800 },
    { label: '04 Dec', salesRupees: 52400, collectionsRupees: 47900 },
    { label: '05 Dec', salesRupees: 61800, collectionsRupees: 55200 },
    { label: '06 Dec', salesRupees: 78500, collectionsRupees: 72100 },
    { label: '07 Dec', salesRupees: 84200, collectionsRupees: 76900 },
    { label: '08 Dec', salesRupees: 58900, collectionsRupees: 53400 },
    { label: '09 Dec', salesRupees: 66400, collectionsRupees: 59800 },
  ],
  this_month: [
    { label: 'Wk 1', salesRupees: 368000, collectionsRupees: 334000 },
    { label: 'Wk 2', salesRupees: 412000, collectionsRupees: 382000 },
    { label: 'Wk 3', salesRupees: 394500, collectionsRupees: 361000 },
    { label: 'Wk 4', salesRupees: 448200, collectionsRupees: 416500 },
  ],
};

interface DashboardModuleHostProps {
  activeTab: DashboardSubModuleId;
  onChangeTab: (tab: DashboardSubModuleId) => void;
  liveMetrics: DashboardLiveMetrics;
  role: ActorRole;
  allowedModuleIds: PosModuleId[];
  canViewProfit: boolean;
  canCreateEdit: boolean;
  isDark: boolean;
  onNavigateModule: (id: PosModuleId) => void;
  onQuickAction: (
    action:
      | 'new_bill'
      | 'add_product'
      | 'stock_adjust'
      | 'low_stock'
      | 'add_customer'
      | 'add_supplier'
      | 'prepare_rfq'
      | 'collect_payment',
  ) => void;
}

export function DashboardModuleHost({
  activeTab,
  onChangeTab,
  liveMetrics,
  role,
  allowedModuleIds,
  canViewProfit,
  canCreateEdit,
  isDark,
  onNavigateModule,
  onQuickAction,
}: DashboardModuleHostProps) {
  const allowedSet = useMemo(() => new Set(allowedModuleIds), [allowedModuleIds]);
  const visibleAttentionItems = useMemo(
    () => liveMetrics.attentionItems.filter((item) => allowedSet.has(item.targetModule)),
    [allowedSet, liveMetrics.attentionItems],
  );
  const [period, setPeriod] = useState<DashboardPeriodId>('last_7_days');
  const [privacyMasked, setPrivacyMasked] = useState<boolean>(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [visibility, setVisibility] = useState<DashboardFeatureVisibility>(() => {
    try {
      const raw = localStorage.getItem(VISIBILITY_KEY);
      if (raw) return { ...DEFAULT_VISIBILITY, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return DEFAULT_VISIBILITY;
  });

  useEffect(() => {
    try {
      localStorage.setItem(VISIBILITY_KEY, JSON.stringify(visibility));
    } catch {
      // ignore
    }
  }, [visibility]);

  const isSupervisor = role === 'SUPERVISOR';
  const periodMeta = PERIOD_MULTIPLIER[period];

  const masked = (formatted: string) =>
    privacyMasked ? '₹ •••••' : formatted;

  // Compute period-adjusted KPIs anchored to live branch state
  const kpis = useMemo(() => {
    const overallSalesPaise = Math.round(
      liveMetrics.todaySalesPaise * periodMeta.salesFactor,
    );
    const collectionsPaise = Math.round(
      liveMetrics.collectionsPaise * periodMeta.salesFactor,
    );
    const salesBillsCount = Math.max(
      liveMetrics.todayBillCount,
      Math.round(liveMetrics.todayBillCount * periodMeta.billsFactor),
    );
    const upiSavedPaise = liveMetrics.upiPendingPaise;
    const paidExpensesPaise = periodMeta.expensePaise;
    const purchasesPaise = periodMeta.purchasePaise;
    const cashDrawerPaise = liveMetrics.cashDrawerPaise;
    const cogsPaise = Math.round(overallSalesPaise * 0.56);
    const grossProfitPaise = overallSalesPaise - cogsPaise;
    const netPreviewPaise = grossProfitPaise - paidExpensesPaise;
    const grossMarginPct =
      overallSalesPaise > 0
        ? Math.round((grossProfitPaise / overallSalesPaise) * 1000) / 10
        : 0;

    return {
      overallSalesPaise,
      collectionsPaise,
      salesBillsCount,
      upiSavedPaise,
      paidExpensesPaise,
      purchasesPaise,
      cashDrawerPaise,
      cogsPaise,
      grossProfitPaise,
      netPreviewPaise,
      grossMarginPct,
    };
  }, [liveMetrics, periodMeta]);

  const trendData = TREND_BY_PERIOD[period];

  const kpiCards = [
    {
      title: 'Overall Sales',
      value: masked(formatPaiseShort(kpis.overallSalesPaise)),
      description: 'Posted + locally saved',
      icon: TrendingUp,
      highlight: true,
      target: 'sales' as PosModuleId,
      tone: 'text-blue-700 dark:text-blue-400',
    },
    {
      title: 'UPI Bills · Saved',
      value: masked(formatPaiseShort(kpis.upiSavedPaise)),
      description: 'Local UPI · payment unverified',
      icon: QrCode,
      highlight: false,
      target: 'sales' as PosModuleId,
      tone: 'text-amber-700 dark:text-amber-400',
    },
    {
      title: 'Bills Needing Review',
      value: String(liveMetrics.billsNeedingReview),
      description: 'Excluded from Overall Sales',
      icon: AlertTriangle,
      highlight: false,
      target: 'sales' as PosModuleId,
      tone:
        liveMetrics.billsNeedingReview > 0
          ? 'text-red-600 dark:text-red-400'
          : 'text-emerald-700 dark:text-emerald-400',
    },
    {
      title: 'Collections',
      value: masked(formatPaiseShort(kpis.collectionsPaise)),
      description: 'Confirmed · posted bills',
      icon: IndianRupee,
      highlight: false,
      target: 'sales' as PosModuleId,
      tone: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      title: 'Sales Bills',
      value: String(kpis.salesBillsCount),
      description: 'Posted + locally saved',
      icon: Receipt,
      highlight: false,
      target: 'sales' as PosModuleId,
      tone: 'text-slate-600 dark:text-slate-300',
    },
    {
      title: 'Paid Expenses',
      value: masked(formatPaiseShort(kpis.paidExpensesPaise)),
      description: 'Recorded references',
      icon: Wallet,
      highlight: false,
      target: 'expenses' as PosModuleId,
      tone: 'text-slate-600 dark:text-slate-300',
    },
    {
      title: 'Purchases',
      value: masked(formatPaiseShort(kpis.purchasesPaise)),
      description: 'Posted supplier bills',
      icon: ShoppingBag,
      highlight: false,
      target: 'suppliers' as PosModuleId,
      tone: 'text-slate-600 dark:text-slate-300',
    },
    {
      title: 'Cash Drawer',
      value: masked(formatPaiseShort(kpis.cashDrawerPaise)),
      description: 'Active counter session',
      icon: Wallet,
      highlight: false,
      target: 'cash' as PosModuleId,
      tone: 'text-emerald-700 dark:text-emerald-400',
    },
  ];
  const visibleKpiCards = kpiCards.filter((card) => allowedSet.has(card.target));

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      {/* Top Executive Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Branch Operations Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {periodMeta.caption} · Click any KPI to drill directly into the owner module
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Canonical Period Switcher (dashboard.overview.select_period) */}
          <div className="inline-flex p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {(['today', 'last_7_days', 'this_month'] as DashboardPeriodId[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  period === p
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {PERIOD_MULTIPLIER[p].label}
              </button>
            ))}
          </div>

          {/* Financial Privacy Guard (dashboard.overview.financial_privacy_guard) */}
          <button
            type="button"
            onClick={() => setPrivacyMasked((m) => !m)}
            title="Mask/reveal sensitive ₹ figures at counter terminal"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              privacyMasked
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {privacyMasked ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {privacyMasked ? 'Privacy Masked' : 'Privacy Guard'}
          </button>

          {/* Feature Visibility Customizer (dashboard.overview.apply_feature_visibility) */}
          <button
            type="button"
            onClick={() => setCustomizerOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Customize Cards
          </button>
        </div>
      </div>

      {/* Collapsible Card Visibility Customizer */}
      {customizerOpen && (
        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Dashboard Feature Visibility
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            {(
              [
                ['showKpiGrid', '8-KPI Strip'],
                ['showAttentionStrip', 'Attention Queue'],
                ['showSalesTrend', 'Sales Trend'],
                ['showProfitPreview', 'Profit Preview'],
                ['showPaymentPie', 'Payment Mix Pie'],
              ] as [keyof DashboardFeatureVisibility, string][]
            ).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={visibility[key]}
                  onChange={(e) =>
                    setVisibility((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                  className="rounded accent-blue-700"
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      )}

      {/* SUB-MODULE 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Canonical Attention Strip — strictly filtered to permitted modules */}
          {visibility.showAttentionStrip && visibleAttentionItems.length > 0 && (
            <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Branch Attention Strip ({visibleAttentionItems.length} items needing action)
                </div>
                <span className="text-[11px] text-slate-400">Live cross-module alerts</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800">
                {visibleAttentionItems.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigateModule(item.targetModule)}
                    className="p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div
                        className={`text-[11px] font-semibold ${
                          item.severity === 'critical'
                            ? 'text-red-600 dark:text-red-400'
                            : item.severity === 'warning'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {item.subtitle}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400">
                      {item.actionLabel}
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Branch KPIs — strictly filtered to permitted modules */}
          {visibility.showKpiGrid && visibleKpiCards.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {visibleKpiCards.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => onNavigateModule(card.target)}
                    className={`text-left p-4 rounded-xl border transition-colors ${
                      card.highlight
                        ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 hover:border-blue-400'
                        : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{card.title}</span>
                      <Icon className={`w-4 h-4 ${card.tone}`} />
                    </div>
                    <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {card.value}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {card.description}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Sales Trend + Payment Mix & Profit Split */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {visibility.showSalesTrend && (
              <section className="xl:col-span-7 p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      Sales &amp; Collections Trend ({periodMeta.label})
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Posted + locally saved sales vs confirmed collections
                    </p>
                  </div>
                  {canViewProfit && (
                    <button
                      type="button"
                      onClick={() => onChangeTab('profit_payments')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      Profit &amp; Payment Mix
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="dashSalesGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={isDark ? '#1E293B' : '#E2E8F0'}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(v) =>
                          privacyMasked ? '••' : `₹${Math.round(v / 1000)}k`
                        }
                        tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                        width={54}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                          borderColor: isDark ? '#334155' : '#E2E8F0',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                        formatter={(v) => [
                          privacyMasked
                            ? '₹ •••••'
                            : `₹${Number(v).toLocaleString('en-IN')}`,
                          '',
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="salesRupees"
                        name="Sales"
                        stroke="#1D4ED8"
                        strokeWidth={2}
                        fill="url(#dashSalesGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="collectionsRupees"
                        name="Collections"
                        stroke="#059669"
                        strokeWidth={1.8}
                        fillOpacity={0}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}

            {/* Compact Payment Pie + Profit Preview Card */}
            <div className="xl:col-span-5 space-y-6">
              {visibility.showPaymentPie && (
                <section className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      Payment Method Mix
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigateModule('sales')}
                      className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      Sales Payments
                    </button>
                  </div>
                  <div className="grid grid-cols-12 items-center gap-4">
                    <div className="col-span-5 h-[145px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={liveMetrics.paymentMix}
                            dataKey="valueRupees"
                            nameKey="name"
                            innerRadius={36}
                            outerRadius={62}
                            paddingAngle={2}
                          >
                            {liveMetrics.paymentMix.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(v) =>
                              privacyMasked
                                ? '₹ •••••'
                                : `₹${Number(v).toLocaleString('en-IN')}`
                            }
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="col-span-7 space-y-2 text-xs">
                      {liveMetrics.paymentMix.map((m) => (
                        <div key={m.name} className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300 truncate">
                            <span
                              className="h-2.5 w-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: m.color }}
                            />
                            {m.name}
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                            {masked(`₹${m.valueRupees.toLocaleString('en-IN')}`)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {canViewProfit && visibility.showProfitPreview && (
                <section className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      Profit Preview ({periodMeta.label})
                    </h2>
                    <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {privacyMasked ? '••%' : `${kpis.grossMarginPct}% GM`}
                    </span>
                  </div>
                  {!isSupervisor ? (
                    <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400 py-2">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      Profit &amp; margin preview is restricted to Supervisor policy.
                    </div>
                  ) : (
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <dt className="text-[11px] text-slate-400">Gross Profit</dt>
                        <dd className="font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                          {masked(formatPaiseShort(kpis.grossProfitPaise))}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-400">Net Operating Preview</dt>
                        <dd className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                          {masked(formatPaiseShort(kpis.netPreviewPaise))}
                        </dd>
                      </div>
                    </dl>
                  )}
                </section>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-MODULE 2: PROFIT & PAYMENT ANALYTICS */}
      {activeTab === 'profit_payments' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <section className="xl:col-span-6 p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Branch Profit &amp; Margin Breakdown
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Period: {periodMeta.label} ({periodMeta.caption})
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                {privacyMasked ? '••%' : `${kpis.grossMarginPct}% Gross Margin`}
              </span>
            </div>

            {!isSupervisor ? (
              <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                Switch to Supervisor policy in the sidebar footer to inspect COGS and Net Operating Profit.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <div className="py-3 flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Overall Sales Revenue</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {masked(formatRupeesFromPaise(kpis.overallSalesPaise))}
                  </span>
                </div>
                <div className="py-3 flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Estimated Cost of Goods Sold (COGS)</span>
                  <span className="font-mono tabular-nums text-red-600 dark:text-red-400">
                    - {masked(formatRupeesFromPaise(kpis.cogsPaise))}
                  </span>
                </div>
                <div className="py-3 flex justify-between font-semibold">
                  <span className="text-slate-900 dark:text-slate-100">Estimated Gross Profit</span>
                  <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {masked(formatRupeesFromPaise(kpis.grossProfitPaise))}
                  </span>
                </div>
                <div className="py-3 flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Recorded Paid Expenses</span>
                  <span className="font-mono tabular-nums text-red-600 dark:text-red-400">
                    - {masked(formatRupeesFromPaise(kpis.paidExpensesPaise))}
                  </span>
                </div>
                <div className="py-3 flex justify-between text-sm font-bold">
                  <span className="text-slate-900 dark:text-slate-100">Net Operating Preview</span>
                  <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400">
                    {masked(formatRupeesFromPaise(kpis.netPreviewPaise))}
                  </span>
                </div>
              </div>
            )}
          </section>

          <section className="xl:col-span-6 p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Payment Tender Distribution
            </h2>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={liveMetrics.paymentMix}
                    dataKey="valueRupees"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {liveMetrics.paymentMix.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v) =>
                      privacyMasked ? '₹ •••••' : `₹${Number(v).toLocaleString('en-IN')}`
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {liveMetrics.paymentMix.map((m) => (
                <div
                  key={m.name}
                  className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <span
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{ backgroundColor: m.color }}
                    />
                    {m.name}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {masked(`₹${m.valueRupees.toLocaleString('en-IN')}`)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUB-MODULE 3: QUICK ACCESS COMMAND PAD */}
      {activeTab === 'quick_access' && (
        <div className="space-y-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            High-frequency desktop counter &amp; back-office shortcuts across all live Kallah POS modules
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(
              [
                {
                  action: 'new_bill' as const,
                  target: 'sales' as PosModuleId,
                  requiresWrite: true,
                  title: 'New POS Bill',
                  caption: 'Open Sales Counter Register',
                  icon: ShoppingCart,
                },
                {
                  action: 'collect_payment' as const,
                  target: 'sales' as PosModuleId,
                  requiresWrite: false,
                  title: 'Collect & Verify Payment',
                  caption: 'Settle credit or confirm UPI',
                  icon: IndianRupee,
                },
                {
                  action: 'add_product' as const,
                  target: 'inventory' as PosModuleId,
                  requiresWrite: true,
                  title: 'Add Inventory Product',
                  caption: 'Create SKU, pricing & GST',
                  icon: PackagePlus,
                },
                {
                  action: 'stock_adjust' as const,
                  target: 'inventory' as PosModuleId,
                  requiresWrite: true,
                  title: 'Stock Count & Adjust',
                  caption: 'Log physical count or wastage',
                  icon: ClipboardCheck,
                },
                {
                  action: 'low_stock' as const,
                  target: 'inventory' as PosModuleId,
                  requiresWrite: false,
                  title: 'Low Stock & Reorder',
                  caption: 'Review deficit SKUs & handoff',
                  icon: Package,
                },
                {
                  action: 'add_customer' as const,
                  target: 'customers' as PosModuleId,
                  requiresWrite: true,
                  title: 'Add Customer Profile',
                  caption: 'Register retail or VIP customer',
                  icon: UserPlus,
                },
                {
                  action: 'add_supplier' as const,
                  target: 'suppliers' as PosModuleId,
                  requiresWrite: true,
                  title: 'Add Supplier Vendor',
                  caption: 'Onboard raw-material supplier',
                  icon: Building2,
                },
                {
                  action: 'prepare_rfq' as const,
                  target: 'suppliers' as PosModuleId,
                  requiresWrite: true,
                  title: 'Prepare Supplier RFQ',
                  caption: 'Request & compare landed quotes',
                  icon: ShoppingBag,
                },
              ]
            )
              .filter(
                (item) =>
                  allowedSet.has(item.target) && (!item.requiresWrite || canCreateEdit),
              )
              .map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.action}
                    type="button"
                    onClick={() => onQuickAction(item.action)}
                    className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-700 text-left transition-colors space-y-2.5"
                  >
                    <div className="h-9 w-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.caption}
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
