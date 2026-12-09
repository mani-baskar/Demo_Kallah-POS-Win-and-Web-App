import { useMemo } from 'react';
import {
  Check,
  Copy,
  IndianRupee,
  Link2,
  Lock,
  PackageCheck,
  ShieldAlert,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import {
  PayablesPerformanceSection,
  ShipmentProposal,
  SupplierConnection,
  SupplierPayable,
  SupplierProfile,
  SupplierQualityScore,
} from '../../types/suppliers';
import {
  formatDate,
  formatRupeesFromPaise as formatRupees,
  formatPaiseShort as formatRupeesShort,
} from '../../utils/formatters';

interface SupplierPayablesPerformanceViewProps {
  section: PayablesPerformanceSection;
  onChangeSection: (section: PayablesPerformanceSection) => void;
  suppliers: SupplierProfile[];
  payables: SupplierPayable[];
  qualityScores: SupplierQualityScore[];
  connections: SupplierConnection[];
  shipmentProposals: ShipmentProposal[];
  role: ActorRole;
  onInspectSupplier: (uid: string) => void;
  onCopyPaymentAdvice: (payable: SupplierPayable) => void;
  onOpenRateQuality: (supplierUid?: string) => void;
  onOpenConnectB2B: (supplierUid?: string) => void;
  onOpenShipmentProposal: (supplierUid?: string) => void;
  onDecideShipment: (proposal: ShipmentProposal, accept: boolean) => void;
}

export function SupplierPayablesPerformanceView({
  section,
  onChangeSection,
  suppliers,
  payables,
  qualityScores,
  connections,
  shipmentProposals,
  role,
  onInspectSupplier,
  onCopyPaymentAdvice,
  onOpenRateQuality,
  onOpenConnectB2B,
  onOpenShipmentProposal,
  onDecideShipment,
}: SupplierPayablesPerformanceViewProps) {
  const supplierName = (uid: string) =>
    suppliers.find((s) => s.partyUid === uid)?.name || 'Supplier';

  const totalPayablesPaise = useMemo(
    () => payables.reduce((sum, p) => sum + p.outstandingPaise, 0),
    [payables],
  );
  const overduePaise = useMemo(
    () =>
      payables
        .filter((p) => p.state === 'OVERDUE')
        .reduce((sum, p) => sum + p.outstandingPaise, 0),
    [payables],
  );
  const avgRating = useMemo(() => {
    if (qualityScores.length === 0) return 0;
    return qualityScores.reduce((s, q) => s + q.rating, 0) / qualityScores.length;
  }, [qualityScores]);
  const onTimePct = useMemo(() => {
    if (qualityScores.length === 0) return 0;
    return Math.round(
      (qualityScores.filter((q) => q.onTimeDelivery).length / qualityScores.length) * 100,
    );
  }, [qualityScores]);

  const pendingShipmentsCount = useMemo(
    () => shipmentProposals.filter((s) => s.state === 'PROPOSED').length,
    [shipmentProposals],
  );

  // Per-supplier aggregated scorecard
  const supplierScorecards = useMemo(() => {
    const map: Record<string, { sum: number; count: number; onTime: number }> = {};
    for (const q of qualityScores) {
      if (!map[q.supplierUid]) map[q.supplierUid] = { sum: 0, count: 0, onTime: 0 };
      map[q.supplierUid].sum += q.rating;
      map[q.supplierUid].count += 1;
      if (q.onTimeDelivery) map[q.supplierUid].onTime += 1;
    }
    return Object.entries(map)
      .map(([uid, stats]) => ({
        supplierUid: uid,
        avg: stats.sum / stats.count,
        onTimeRate: Math.round((stats.onTime / stats.count) * 100),
        count: stats.count,
      }))
      .sort((a, b) => b.avg - a.avg);
  }, [qualityScores]);

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      {/* Header + Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Payables &amp; Supplier Performance
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Linked Credit &amp; Dues supplier payables ledger, B2B network links, shipment slots, and quality scorecards
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenConnectB2B()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Link2 className="w-3.5 h-3.5" />
            B2B Connection
          </button>
          <button
            type="button"
            onClick={() => onOpenShipmentProposal()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Truck className="w-3.5 h-3.5" />
            Log Shipment Proposal
          </button>
          <button
            type="button"
            onClick={() => onOpenRateQuality()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
          >
            <Star className="w-3.5 h-3.5" />
            Rate Quality
          </button>
        </div>
      </div>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Outstanding Payables</div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatRupeesShort(totalPayablesPaise)}
          </div>
          <div className="text-[11px] text-red-600 dark:text-red-400 mt-0.5 tabular-nums">
            {formatRupeesShort(overduePaise)} overdue across{' '}
            {payables.filter((p) => p.state === 'OVERDUE').length} bills
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Avg Quality Score</div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {avgRating.toFixed(1)} ★
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {qualityScores.length} inspections · {onTimePct}% on-time
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">B2B Connected</div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-400">
            {connections.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            of {suppliers.length} branch suppliers linked
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Shipment Proposals</div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {pendingShipmentsCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            pending dock acceptance · {shipmentProposals.length} total
          </div>
        </div>
      </div>

      {/* Inner Switcher */}
      <div className="inline-flex p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <button
          type="button"
          onClick={() => onChangeSection('payables')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
            section === 'payables'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <IndianRupee className="w-3.5 h-3.5" />
          Linked Payables Ledger ({payables.length})
        </button>
        <button
          type="button"
          onClick={() => onChangeSection('performance')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
            section === 'performance'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <PackageCheck className="w-3.5 h-3.5" />
          Connect, Shipments &amp; Quality ({qualityScores.length})
        </button>
      </div>

      {/* SECTION 1: LINKED PAYABLES LEDGER (Credit & Dues Owner Module) */}
      {section === 'payables' && (
        <div className="space-y-4">
          <div className="px-4 py-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              Read-only linked payables view sourced from the <strong>Credit &amp; Dues</strong>{' '}
              owner module. Settlement vouchers are posted in Credit &amp; Dues.
            </span>
            {role === 'CASHIER' && (
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                <ShieldAlert className="w-3.5 h-3.5" />
                Counter view — limited to status inspection
              </span>
            )}
          </div>

          <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-3">Bill / Invoice No</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-3 py-3">Issued / Due</th>
                    <th className="px-3 py-3 text-right">Original</th>
                    <th className="px-3 py-3 text-right">Outstanding</th>
                    <th className="px-3 py-3">State</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {payables.map((pay) => {
                    const daysDelta = Math.ceil((pay.dueMs - Date.now()) / 86_400_000);
                    return (
                      <tr
                        key={pay.recordUid}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-5 py-3">
                          <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                            {pay.documentNo}
                          </div>
                          {pay.poRef && (
                            <div className="text-[11px] font-mono text-slate-400">
                              Ref {pay.poRef}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => onInspectSupplier(pay.supplierUid)}
                            className="font-medium text-blue-700 dark:text-blue-400 hover:underline text-left"
                          >
                            {supplierName(pay.supplierUid)}
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <div className="text-slate-700 dark:text-slate-300">
                            Due {formatDate(pay.dueMs)}
                          </div>
                          <div
                            className={`text-[11px] font-mono ${
                              daysDelta < 0
                                ? 'text-red-600 dark:text-red-400 font-semibold'
                                : daysDelta <= 5
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-slate-400'
                            }`}
                          >
                            {daysDelta < 0
                              ? `${Math.abs(daysDelta)}d overdue`
                              : `In ${daysDelta}d`}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatRupees(pay.originalPaise)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                          {formatRupees(pay.outstandingPaise)}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`font-semibold ${
                              pay.state === 'OVERDUE'
                                ? 'text-red-600 dark:text-red-400'
                                : pay.state === 'PARTIAL'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {pay.state}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onCopyPaymentAdvice(pay)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <Copy className="w-3 h-3" />
                            Payment Advice
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SECTION 2: CONNECT, SHIPMENTS & QUALITY */}
      {section === 'performance' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left 7 cols: Shipment Proposals + Quality Ratings Stream */}
          <div className="xl:col-span-7 space-y-6">
            {/* Shipment Proposals */}
            <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Shipment Proposals &amp; Dock Scheduling
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Accept or decline proposed supplier delivery slots with dock instructions
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenShipmentProposal()}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                  + Log Proposal
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {shipmentProposals.map((shp) => (
                  <div
                    key={shp.recordUid}
                    className="p-4 flex flex-wrap items-start justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                          {shp.documentNo}
                        </span>
                        <button
                          type="button"
                          onClick={() => onInspectSupplier(shp.supplierUid)}
                          className="font-semibold text-slate-900 dark:text-slate-100 hover:underline"
                        >
                          {supplierName(shp.supplierUid)}
                        </button>
                        <span className="text-slate-400">·</span>
                        <span
                          className={`font-semibold ${
                            shp.state === 'PROPOSED'
                              ? 'text-amber-700 dark:text-amber-400'
                              : shp.state === 'ACCEPTED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {shp.state}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300">{shp.details}</p>
                      {shp.decisionNote && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Dock Note ({shp.decidedBy}, {formatDate(shp.decidedAtMs || shp.proposedAtMs)}):{' '}
                          {shp.decisionNote}
                        </p>
                      )}
                    </div>

                    {shp.state === 'PROPOSED' && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDecideShipment(shp, false)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <X className="w-3.5 h-3.5" />
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => onDecideShipment(shp, true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept Shipment
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Quality Inspections Stream */}
            <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Quality &amp; On-Time Inspections ({qualityScores.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenRateQuality()}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                  + Rate Supplier
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {qualityScores.map((q) => (
                  <div key={q.recordUid} className="p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onInspectSupplier(q.supplierUid)}
                        className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400"
                      >
                        {supplierName(q.supplierUid)}
                      </button>
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span className="text-amber-600 dark:text-amber-400 font-bold">
                          {'★'.repeat(q.rating)}
                          {'☆'.repeat(5 - q.rating)} ({q.rating}/5)
                        </span>
                        <span
                          className={`font-semibold ${
                            q.onTimeDelivery
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {q.onTimeDelivery ? 'ON_TIME' : 'DELAYED'}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{q.remarks}</p>
                    <div className="text-[10px] text-slate-400">
                      Logged by {q.actorName} · {formatDate(q.eventMs)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right 5 cols: B2B Supplier Connections + Aggregated Quality Scorecards */}
          <div className="xl:col-span-5 space-y-6">
            <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  B2B Supplier Connections ({connections.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenConnectB2B()}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                  + Connect
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {connections.map((con) => (
                  <div key={con.recordUid} className="p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onInspectSupplier(con.supplierUid)}
                        className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 truncate"
                      >
                        {supplierName(con.supplierUid)}
                      </button>
                      <span className="font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        {con.state}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-blue-700 dark:text-blue-400">
                      {con.connectHandle} · {con.documentNo}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">{con.note}</p>
                    <div className="text-[10px] text-slate-400">
                      Linked {formatDate(con.connectedAtMs)} by {con.actorName}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Supplier Reliability Scorecards
                </h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {supplierScorecards.map((sc) => (
                  <div
                    key={sc.supplierUid}
                    onClick={() => onInspectSupplier(sc.supplierUid)}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {supplierName(sc.supplierUid)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {sc.count} {sc.count === 1 ? 'review' : 'reviews'} ·{' '}
                        <span
                          className={
                            sc.onTimeRate >= 80
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-amber-700 dark:text-amber-400 font-medium'
                          }
                        >
                          {sc.onTimeRate}% on-time
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                      {sc.avg.toFixed(1)} ★
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
