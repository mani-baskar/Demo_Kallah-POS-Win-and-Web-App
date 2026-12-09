import { useMemo } from 'react';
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
  ArrowRight,
  Building2,
  Check,
  ClipboardList,
  FileSpreadsheet,
  IndianRupee,
  PackageCheck,
  Plus,
  ShieldAlert,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import {
  DirectoryCatalogSection,
  InboundCatalogProposal,
  PayablesPerformanceSection,
  PurchaseCoordination,
  RawMaterialProduct,
  ShipmentProposal,
  SourcingOrdersSection,
  SupplierCatalogOffer,
  SupplierPayable,
  SupplierProfile,
  SupplierQualityScore,
  SupplierSubModuleId,
  SupplierTrendPoint,
} from '../../types/suppliers';
import {
  formatDate,
  formatRupeesFromPaise as formatRupees,
  formatPaiseShort as formatRupeesShort,
} from '../../utils/formatters';

interface SupplierOverviewViewProps {
  suppliers: SupplierProfile[];
  products: RawMaterialProduct[];
  offers: SupplierCatalogOffer[];
  inboundProposals: InboundCatalogProposal[];
  coordinations: PurchaseCoordination[];
  payables: SupplierPayable[];
  qualityScores: SupplierQualityScore[];
  shipmentProposals: ShipmentProposal[];
  weeklyTrend: SupplierTrendPoint[];
  role: ActorRole;
  isDark: boolean;
  onNavigate: (
    tab: SupplierSubModuleId,
    inner?: DirectoryCatalogSection | SourcingOrdersSection | PayablesPerformanceSection,
  ) => void;
  onInspectSupplier: (partyUid: string) => void;
  onOpenAddSupplier: () => void;
  onOpenAddOffer: () => void;
  onOpenPrepareRfq: () => void;
  onOpenRequestPo: () => void;
  onOpenRateQuality: () => void;
  onReviewInbound: (proposal: InboundCatalogProposal, approve: boolean) => void;
  onDecideShipment: (proposal: ShipmentProposal, accept: boolean) => void;
}

export function SupplierOverviewView({
  suppliers,
  products,
  offers,
  inboundProposals,
  coordinations,
  payables,
  qualityScores,
  shipmentProposals,
  weeklyTrend,
  role,
  isDark,
  onNavigate,
  onInspectSupplier,
  onOpenAddSupplier,
  onOpenAddOffer,
  onOpenPrepareRfq,
  onOpenRequestPo,
  onOpenRateQuality,
  onReviewInbound,
  onDecideShipment,
}: SupplierOverviewViewProps) {
  const isSupervisor = role === 'SUPERVISOR';

  const supplierName = (uid: string) =>
    suppliers.find((s) => s.partyUid === uid)?.name || 'Supplier';
  const productName = (uid: string) =>
    products.find((p) => p.productUid === uid)?.name || 'Raw Material';

  const activeEligibleCount = useMemo(
    () => suppliers.filter((s) => s.isActive).length,
    [suppliers],
  );
  const activeOffersCount = useMemo(
    () => offers.filter((o) => o.state === 'ACTIVE').length,
    [offers],
  );
  const pendingInbound = useMemo(
    () => inboundProposals.filter((p) => p.state === 'PENDING'),
    [inboundProposals],
  );
  const openCoordinations = useMemo(
    () => coordinations.filter((c) => c.state !== 'DISPATCHED'),
    [coordinations],
  );
  const pendingShipments = useMemo(
    () => shipmentProposals.filter((s) => s.state === 'PROPOSED'),
    [shipmentProposals],
  );
  const deliveryAttentionCount = openCoordinations.length + pendingShipments.length;

  const avgQuality = useMemo(() => {
    if (qualityScores.length === 0) return 0;
    const sum = qualityScores.reduce((acc, q) => acc + q.rating, 0);
    return sum / qualityScores.length;
  }, [qualityScores]);

  const onTimePct = useMemo(() => {
    if (qualityScores.length === 0) return 0;
    const ok = qualityScores.filter((q) => q.onTimeDelivery).length;
    return Math.round((ok / qualityScores.length) * 100);
  }, [qualityScores]);

  const totalPayablesPaise = useMemo(
    () => payables.reduce((acc, p) => acc + p.outstandingPaise, 0),
    [payables],
  );
  const overduePayablesCount = useMemo(
    () => payables.filter((p) => p.state === 'OVERDUE').length,
    [payables],
  );

  const topSuppliers = useMemo(() => {
    return suppliers
      .filter((s) => s.isActive)
      .map((s) => {
        const scores = qualityScores.filter((q) => q.supplierUid === s.partyUid);
        const avg =
          scores.length > 0
            ? scores.reduce((sum, q) => sum + q.rating, 0) / scores.length
            : 4.5;
        return { supplier: s, avg, scoreCount: scores.length };
      })
      .sort((a, b) => b.supplier.ytdPurchasePaise - a.supplier.ytdPurchasePaise)
      .slice(0, 5);
  }, [suppliers, qualityScores]);

  const urgentPayables = useMemo(() => {
    return [...payables]
      .sort((a, b) => a.dueMs - b.dueMs)
      .slice(0, 4);
  }, [payables]);

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Suppliers Command Center
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Branch sourcing eligibility, landed-cost offers, PO coordination, and payables overview
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAddSupplier}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Supplier
          </button>
          <button
            type="button"
            onClick={onOpenAddOffer}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Add Catalog Offer
          </button>
          <button
            type="button"
            onClick={onOpenPrepareRfq}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Prepare RFQ
          </button>
          <button
            type="button"
            onClick={onOpenRequestPo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Truck className="w-3.5 h-3.5" />
            Request PO Confirm
          </button>
          <button
            type="button"
            onClick={onOpenRateQuality}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Star className="w-3.5 h-3.5" />
            Rate Quality
          </button>
        </div>
      </div>

      {/* 5 KPI Summary Strip (Canonical Overview Metrics) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('directory_catalog', 'directory')}
          className="text-left p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Suppliers</span>
            <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {suppliers.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {activeOffersCount} active catalog offers
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('directory_catalog', 'directory')}
          className="text-left p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Eligible</span>
            <PackageCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {activeEligibleCount}
          </div>
          <div className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
            Branch sourcing enabled · {suppliers.length - activeEligibleCount} paused
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('sourcing_orders', 'coordination')}
          className="text-left p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-700 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Delivery Attention</span>
            <Truck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {deliveryAttentionCount}
          </div>
          <div className="mt-1 text-[11px] text-amber-700 dark:text-amber-400 tabular-nums">
            {openCoordinations.length} open POs · {pendingShipments.length} shipment proposals
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('payables_performance', 'performance')}
          className="text-left p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Quality Score</span>
            <Star className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {avgQuality.toFixed(1)} <span className="text-sm font-normal text-slate-400">/ 5</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {qualityScores.length} ratings · {onTimePct}% on-time
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('payables_performance', 'payables')}
          className="text-left p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-red-300 dark:hover:border-red-700 transition-colors col-span-2 lg:col-span-1"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Payables</span>
            <IndianRupee className="w-4 h-4 text-red-600 dark:text-red-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatRupeesShort(totalPayablesPaise)}
          </div>
          <div className="mt-1 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
            {payables.length} bills ·{' '}
            <span className={overduePayablesCount > 0 ? 'text-red-600 dark:text-red-400 font-medium' : ''}>
              {overduePayablesCount} overdue
            </span>
          </div>
        </button>
      </div>

      {/* Main Split: Trend Chart + Actionable Approval & Delivery Queue */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 7 cols: Procurement Trend + Top Suppliers */}
        <div className="xl:col-span-7 space-y-6">
          <section className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  8-Week Procurement Spend &amp; Dispatch Volume
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Weekly raw-material purchase spend (₹) across Anna Nagar East bakery suppliers
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {weeklyTrend[weeklyTrend.length - 1]?.onTimePct}% latest on-time
              </span>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="supSpendGrad" x1="0" y1="0" x2="0" y2="1">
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
                    dataKey="week"
                    tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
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
                    formatter={(value) => [
                      `₹${Number(value).toLocaleString('en-IN')}`,
                      'Weekly Spend',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="spendRupees"
                    stroke="#1D4ED8"
                    strokeWidth={2}
                    fill="url(#supSpendGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Top Branch Suppliers Table */}
          <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Top Active Suppliers by YTD Volume
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('directory_catalog', 'directory')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                Open Directory
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-2.5">Supplier</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5 text-right">Orders</th>
                    <th className="px-4 py-2.5 text-right">Quality</th>
                    <th className="px-5 py-2.5 text-right">YTD Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {topSuppliers.map(({ supplier, avg }) => (
                    <tr
                      key={supplier.partyUid}
                      onClick={() => onInspectSupplier(supplier.partyUid)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-2.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {supplier.name}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {supplier.taxNumber}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                        {supplier.category}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {supplier.totalOrdersCount}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        {avg.toFixed(1)} ★
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                        {formatRupeesShort(supplier.ytdPurchasePaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right 5 cols: Pending Approvals, Shipment Proposals & Payables Watch */}
        <div className="xl:col-span-5 space-y-6">
          {/* Inbound Catalog & Shipment Action Queue */}
          <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Pending Review &amp; Dispatch Queue
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {pendingInbound.length} catalog proposals · {pendingShipments.length} shipments · {openCoordinations.length} open POs
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('directory_catalog', 'catalog')}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                Catalog Queue
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {pendingInbound.map((prop) => (
                <div key={prop.recordUid} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {productName(prop.productUid)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono text-blue-700 dark:text-blue-400">
                          {prop.documentNo}
                        </span>{' '}
                        · {supplierName(prop.supplierUid)} · Rate{' '}
                        <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                          {formatRupees(prop.proposedRatePaise)}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                      CATALOG REVIEW
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    {prop.proposalNote}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    {!isSupervisor ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Supervisor approval required
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        Approving activates catalog offer
                      </span>
                    )}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!isSupervisor}
                        onClick={() => onReviewInbound(prop, false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <X className="w-3 h-3" />
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={!isSupervisor}
                        onClick={() => onReviewInbound(prop, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Check className="w-3 h-3" />
                        Approve
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {pendingShipments.map((shp) => (
                <div key={shp.recordUid} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {supplierName(shp.supplierUid)}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {shp.documentNo} · {formatDate(shp.proposedAtMs)}
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-blue-700 dark:text-blue-400 shrink-0">
                      SHIPMENT PROPOSAL
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">{shp.details}</p>
                  <div className="flex items-center justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onDecideShipment(shp, false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecideShipment(shp, true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                    >
                      Accept Slot
                    </button>
                  </div>
                </div>
              ))}

              {pendingInbound.length === 0 && pendingShipments.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  All inbound catalog and shipment proposals have been reviewed.
                </div>
              )}
            </div>
          </section>

          {/* Payables Watch */}
          <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Linked Payables Watch
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('payables_performance', 'payables')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                Full Ledger
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {urgentPayables.map((pay) => (
                <div
                  key={pay.recordUid}
                  onClick={() => onInspectSupplier(pay.supplierUid)}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {supplierName(pay.supplierUid)}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{pay.documentNo}</span> · Due{' '}
                      {formatDate(pay.dueMs)} ·{' '}
                      <span
                        className={
                          pay.state === 'OVERDUE'
                            ? 'text-red-600 dark:text-red-400 font-semibold'
                            : pay.state === 'PARTIAL'
                              ? 'text-amber-700 dark:text-amber-400 font-medium'
                              : 'text-slate-600 dark:text-slate-300'
                        }
                      >
                        {pay.state}
                      </span>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums text-xs font-semibold text-slate-900 dark:text-slate-100 shrink-0">
                    {formatRupees(pay.outstandingPaise)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
