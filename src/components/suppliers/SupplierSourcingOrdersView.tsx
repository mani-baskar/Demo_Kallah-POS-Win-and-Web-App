import { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  Plus,
  Scale,
  Truck,
} from 'lucide-react';
import {
  CoordinationState,
  PurchaseCoordination,
  RawMaterialProduct,
  RfqRecord,
  SelectedOfferRecord,
  SourcingOrdersSection,
  SupplierCatalogOffer,
  SupplierProfile,
} from '../../types/suppliers';
import {
  formatDate,
  formatRupeesFromPaise as formatRupees,
} from '../../utils/formatters';

interface SupplierSourcingOrdersViewProps {
  section: SourcingOrdersSection;
  onChangeSection: (section: SourcingOrdersSection) => void;
  suppliers: SupplierProfile[];
  products: RawMaterialProduct[];
  offers: SupplierCatalogOffer[];
  rfqs: RfqRecord[];
  selectedOffers: SelectedOfferRecord[];
  coordinations: PurchaseCoordination[];
  onInspectSupplier: (uid: string) => void;
  onOpenPrepareRfq: () => void;
  onOpenAddOffer: () => void;
  onOpenSelectOffer: (offer: SupplierCatalogOffer) => void;
  onOpenRequestPo: () => void;
  onOpenRecordAck: (coord: PurchaseCoordination) => void;
  onOpenDeliveryCommit: (coord: PurchaseCoordination) => void;
  onOpenDispatchRef: (coord: PurchaseCoordination) => void;
}

const STAGE_ORDER: CoordinationState[] = [
  'REQUESTED',
  'ACKNOWLEDGED',
  'COMMITTED',
  'DISPATCHED',
];

export function SupplierSourcingOrdersView({
  section,
  onChangeSection,
  suppliers,
  products,
  offers,
  rfqs,
  selectedOffers,
  coordinations,
  onInspectSupplier,
  onOpenPrepareRfq,
  onOpenAddOffer,
  onOpenSelectOffer,
  onOpenRequestPo,
  onOpenRecordAck,
  onOpenDeliveryCommit,
  onOpenDispatchRef,
}: SupplierSourcingOrdersViewProps) {
  const [stageFilter, setStageFilter] = useState<'ALL' | CoordinationState>('ALL');

  const supplierByUid = (uid: string) => suppliers.find((s) => s.partyUid === uid);
  const productByUid = (uid: string) => products.find((p) => p.productUid === uid);

  // Group active offers by product and sort ascending by estimated landed cost
  const productComparisons = useMemo(() => {
    const activeOffers = offers.filter((o) => o.state === 'ACTIVE');
    const grouped: Record<string, SupplierCatalogOffer[]> = {};
    for (const o of activeOffers) {
      if (!grouped[o.productUid]) grouped[o.productUid] = [];
      grouped[o.productUid].push(o);
    }
    return Object.entries(grouped)
      .map(([productUid, list]) => {
        const sorted = [...list].sort(
          (a, b) =>
            a.unitPricePaise +
            a.estFreightPaise +
            a.estTaxPaise -
            (b.unitPricePaise + b.estFreightPaise + b.estTaxPaise),
        );
        return {
          product: productByUid(productUid),
          offers: sorted,
        };
      })
      .sort((a, b) => b.offers.length - a.offers.length);
  }, [offers, products]);

  const openRfqsCount = useMemo(
    () => rfqs.filter((r) => r.state === 'OPEN').length,
    [rfqs],
  );
  const openPosCount = useMemo(
    () => coordinations.filter((c) => c.state !== 'DISPATCHED').length,
    [coordinations],
  );

  const filteredCoordinations = useMemo(() => {
    if (stageFilter === 'ALL') return coordinations;
    return coordinations.filter((c) => c.state === stageFilter);
  }, [coordinations, stageFilter]);

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      {/* Header + Pipeline Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Sourcing &amp; Purchase Orders
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            RFQ preparation, landed-cost offer comparison, winning offer selection, and 4-stage PO dispatch tracking
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAddOffer}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Offer
          </button>
          <button
            type="button"
            onClick={onOpenPrepareRfq}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Prepare RFQ
          </button>
          <button
            type="button"
            onClick={onOpenRequestPo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
          >
            <Truck className="w-3.5 h-3.5" />
            Request PO Confirm
          </button>
        </div>
      </div>

      {/* 4-Metric Pipeline Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Open RFQs</div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {openRfqsCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">{rfqs.length} total prepared</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Products Compared</div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {productComparisons.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {offers.filter((o) => o.state === 'ACTIVE').length} active landed-cost offers
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Selected Offers</div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {selectedOffers.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Recorded sourcing awards</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Open PO Coordinations</div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {openPosCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {coordinations.length - openPosCount} dispatched with LR ref
          </div>
        </div>
      </div>

      {/* Inner Switcher */}
      <div className="inline-flex p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <button
          type="button"
          onClick={() => onChangeSection('quotes')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
            section === 'quotes'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          Quotes &amp; Landed Cost Comparison ({productComparisons.length})
        </button>
        <button
          type="button"
          onClick={() => onChangeSection('coordination')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
            section === 'coordination'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Truck className="w-3.5 h-3.5" />
          Purchase Coordination Pipeline ({coordinations.length})
        </button>
      </div>

      {/* SECTION 1: QUOTES & LANDED COST COMPARISON */}
      {section === 'quotes' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left 8 cols: Product-Grouped Landed Cost Comparison Matrix */}
          <div className="xl:col-span-8 space-y-4">
            {productComparisons.map(({ product, offers: list }) => {
              if (!product) return null;
              const bestLanded =
                list[0].unitPricePaise + list[0].estFreightPaise + list[0].estTaxPaise;
              return (
                <section
                  key={product.productUid}
                  className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/50">
                    <div>
                      <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                        {product.name}
                      </span>
                      <span className="ml-2 text-[11px] font-mono text-slate-400">
                        {product.sku} · {product.unitLabel}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                      Best Landed: {formatRupees(bestLanded)} ({list.length}{' '}
                      {list.length === 1 ? 'offer' : 'offers'})
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <th className="px-5 py-2">Supplier</th>
                          <th className="px-3 py-2 text-right">Base</th>
                          <th className="px-3 py-2 text-right">Freight</th>
                          <th className="px-3 py-2 text-right">Tax</th>
                          <th className="px-3 py-2 text-right">Landed Cost</th>
                          <th className="px-3 py-2 text-right">MOQ / Lead</th>
                          <th className="px-5 py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {list.map((offer, idx) => {
                          const sup = supplierByUid(offer.supplierUid);
                          const landed =
                            offer.unitPricePaise +
                            offer.estFreightPaise +
                            offer.estTaxPaise;
                          const delta = landed - bestLanded;
                          const alreadySelected = selectedOffers.some(
                            (s) => s.offerUid === offer.recordUid,
                          );
                          return (
                            <tr
                              key={offer.recordUid}
                              className={
                                idx === 0
                                  ? 'bg-emerald-50/40 dark:bg-emerald-950/20'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                              }
                            >
                              <td className="px-5 py-2.5">
                                <button
                                  type="button"
                                  onClick={() => onInspectSupplier(offer.supplierUid)}
                                  className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 text-left"
                                >
                                  {sup?.name}
                                </button>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {idx === 0 ? (
                                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                      Lowest Landed Cost
                                    </span>
                                  ) : (
                                    <span className="font-mono text-amber-700 dark:text-amber-400">
                                      +{formatRupees(delta)} vs best
                                    </span>
                                  )}
                                  {!sup?.isActive && (
                                    <span className="text-red-600 dark:text-red-400">
                                      {' '}
                                      · Supplier Paused
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                {formatRupees(offer.unitPricePaise)}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                {formatRupees(offer.estFreightPaise)}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                {formatRupees(offer.estTaxPaise)}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                                {formatRupees(landed)}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                                {offer.moq} · {offer.leadDays}d
                              </td>
                              <td className="px-5 py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => onOpenSelectOffer(offer)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                                    alreadySelected
                                      ? 'border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40'
                                      : 'bg-blue-700 hover:bg-blue-800 text-white'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  {alreadySelected ? 'Select Again' : 'Select Offer'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              );
            })}
          </div>

          {/* Right 4 cols: Open RFQs + Selected Offers Audit */}
          <div className="xl:col-span-4 space-y-6">
            <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Prepared RFQs ({rfqs.length})
                </h2>
                <button
                  type="button"
                  onClick={onOpenPrepareRfq}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                  + Prepare RFQ
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {rfqs.map((r) => {
                  const prod = productByUid(r.productUid);
                  return (
                    <div key={r.recordUid} className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                          {r.documentNo}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            r.state === 'OPEN'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {r.state}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {prod?.name} ·{' '}
                        <span className="font-mono">Qty {r.requiredQty}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">{r.notes}</p>
                      <div className="text-[10px] text-slate-400">
                        {r.createdBy} · {formatDate(r.createdAtMs)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Selected Offer Awards ({selectedOffers.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {selectedOffers.map((sel) => {
                  const prod = productByUid(sel.productUid);
                  const sup = supplierByUid(sel.supplierUid);
                  return (
                    <div key={sel.recordUid} className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                          {sel.documentNo}
                        </span>
                        <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatRupees(sel.landedCostPaise)}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {prod?.name}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">
                        {sup?.name} · MOQ {sel.moq} · {sel.leadDays}d lead
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {sel.decisionNote}
                      </p>
                      <div className="text-[10px] text-slate-400">
                        Selected by {sel.selectedBy} · {formatDate(sel.selectedAtMs)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* SECTION 2: PURCHASE COORDINATION PIPELINE */}
      {section === 'coordination' && (
        <div className="space-y-4">
          {/* Stage Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', ...STAGE_ORDER] as ('ALL' | CoordinationState)[]).map((st) => {
                const count =
                  st === 'ALL'
                    ? coordinations.length
                    : coordinations.filter((c) => c.state === st).length;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStageFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      stageFilter === st
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                        : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {st === 'ALL' ? 'All Stages' : st} ({count})
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Lifecycle: Requested → Acknowledged → Committed → Dispatched
            </span>
          </div>

          {/* Coordination Cards Grid */}
          <div className="space-y-3">
            {filteredCoordinations.map((c) => {
              const sup = supplierByUid(c.supplierUid);
              const stageIdx = STAGE_ORDER.indexOf(c.state);
              return (
                <div
                  key={c.recordUid}
                  className="p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                          {c.documentNo}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <button
                          type="button"
                          onClick={() => onInspectSupplier(c.supplierUid)}
                          className="font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          {sup?.name}
                        </button>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span
                          className={`font-semibold ${
                            c.state === 'DISPATCHED'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : c.state === 'COMMITTED'
                                ? 'text-blue-700 dark:text-blue-400'
                                : c.state === 'ACKNOWLEDGED'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {c.state}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        {c.requestNote}
                      </p>
                      <div className="text-[11px] text-slate-400">
                        Requested {formatDate(c.requestedAtMs)} by {c.actorName}
                      </div>
                    </div>

                    {/* Actionable Stage Progression Buttons */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {c.state === 'REQUESTED' && (
                        <button
                          type="button"
                          onClick={() => onOpenRecordAck(c)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          Record Ack
                        </button>
                      )}
                      {(c.state === 'REQUESTED' || c.state === 'ACKNOWLEDGED') && (
                        <button
                          type="button"
                          onClick={() => onOpenDeliveryCommit(c)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                        >
                          <CalendarCheck2 className="w-3.5 h-3.5" />
                          Delivery Commit
                        </button>
                      )}
                      {c.state !== 'DISPATCHED' && (
                        <button
                          type="button"
                          onClick={() => onOpenDispatchRef(c)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          Dispatch Ref
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 4-Stage Metadata Timeline Strip */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                    <div>
                      <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                        1. Confirmation Requested
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                        {formatDate(c.requestedAtMs)}
                      </div>
                    </div>
                    <div>
                      <div
                        className={`font-semibold ${
                          stageIdx >= 1
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-400'
                        }`}
                      >
                        2. Supplier Acknowledgement
                      </div>
                      <div className="text-slate-600 dark:text-slate-300 font-mono mt-0.5">
                        {c.ackRef || 'Awaiting ack ref'}
                      </div>
                    </div>
                    <div>
                      <div
                        className={`font-semibold ${
                          stageIdx >= 2
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-400'
                        }`}
                      >
                        3. Delivery Commitment
                      </div>
                      <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                        {c.promisedDeliveryMs
                          ? `${formatDate(c.promisedDeliveryMs)} · ${c.commitmentNote || ''}`
                          : 'Awaiting promised date'}
                      </div>
                    </div>
                    <div>
                      <div
                        className={`font-semibold ${
                          stageIdx >= 3
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-400'
                        }`}
                      >
                        4. Dispatch / LR Reference
                      </div>
                      <div className="text-slate-600 dark:text-slate-300 font-mono mt-0.5">
                        {c.dispatchRef
                          ? `${c.dispatchRef} · ${c.carrier || ''}`
                          : 'Not yet dispatched'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
