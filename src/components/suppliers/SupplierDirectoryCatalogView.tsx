import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  ChevronRight,
  Download,
  Edit3,
  FileSpreadsheet,
  Gavel,
  Inbox,
  Link2,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import { useDeviceClass } from '../../context/DeviceViewportContext';
import {
  DirectoryCatalogSection,
  InboundCatalogProposal,
  RawMaterialProduct,
  SupplierCatalogOffer,
  SupplierConnection,
  SupplierPayable,
  SupplierProfile,
  SupplierQualityScore,
  SupplierTerms,
} from '../../types/suppliers';
import {
  exportCsv,
  formatDate,
  formatRupeesFromPaise as formatRupees,
  formatPaiseShort as formatRupeesShort,
} from '../../utils/formatters';

interface SupplierDirectoryCatalogViewProps {
  section: DirectoryCatalogSection;
  onChangeSection: (section: DirectoryCatalogSection) => void;
  suppliers: SupplierProfile[];
  termsByParty: Record<string, SupplierTerms>;
  products: RawMaterialProduct[];
  offers: SupplierCatalogOffer[];
  inboundProposals: InboundCatalogProposal[];
  payables: SupplierPayable[];
  qualityScores: SupplierQualityScore[];
  connections: SupplierConnection[];
  selectedSupplierUid: string | null;
  role: ActorRole;
  onSelectSupplier: (uid: string) => void;
  onOpenAddSupplier: () => void;
  onOpenEditSupplier: (s: SupplierProfile) => void;
  onToggleBranchEligibility: (s: SupplierProfile) => void;
  onOpenEditTerms: (s: SupplierProfile) => void;
  onOpenAddOffer: (supplierUid?: string) => void;
  onOpenInboundProposal: (supplierUid?: string) => void;
  onReviewInbound: (proposal: InboundCatalogProposal, approve: boolean) => void;
  onOpenRequestPo: (supplierUid?: string) => void;
  onOpenRateQuality: (supplierUid?: string) => void;
  onOpenConnectB2B: (supplierUid?: string) => void;
}

type DirectoryFilter = 'ALL' | 'ELIGIBLE' | 'INACTIVE' | 'CONNECTED' | 'PAYABLES';

export function SupplierDirectoryCatalogView({
  section,
  onChangeSection,
  suppliers,
  termsByParty,
  products,
  offers,
  inboundProposals,
  payables,
  qualityScores,
  connections,
  selectedSupplierUid,
  role,
  onSelectSupplier,
  onOpenAddSupplier,
  onOpenEditSupplier,
  onToggleBranchEligibility,
  onOpenEditTerms,
  onOpenAddOffer,
  onOpenInboundProposal,
  onReviewInbound,
  onOpenRequestPo,
  onOpenRateQuality,
  onOpenConnectB2B,
}: SupplierDirectoryCatalogViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<DirectoryFilter>('ALL');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [productFilter, setProductFilter] = useState<string>('ALL');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  const isSupervisor = role === 'SUPERVISOR';
  const device = useDeviceClass();
  const isMobile = device === 'mobile';
  const isTablet = device === 'tablet';

  const payablesBySupplier = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of payables) {
      map[p.supplierUid] = (map[p.supplierUid] || 0) + p.outstandingPaise;
    }
    return map;
  }, [payables]);

  const connectedSet = useMemo(
    () => new Set(connections.filter((c) => c.state === 'CONNECTED').map((c) => c.supplierUid)),
    [connections],
  );

  const ratingBySupplier = useMemo(() => {
    const sums: Record<string, { sum: number; count: number; onTime: number }> = {};
    for (const q of qualityScores) {
      if (!sums[q.supplierUid]) sums[q.supplierUid] = { sum: 0, count: 0, onTime: 0 };
      sums[q.supplierUid].sum += q.rating;
      sums[q.supplierUid].count += 1;
      if (q.onTimeDelivery) sums[q.supplierUid].onTime += 1;
    }
    return sums;
  }, [qualityScores]);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (filter === 'ELIGIBLE' && !s.isActive) return false;
      if (filter === 'INACTIVE' && s.isActive) return false;
      if (filter === 'CONNECTED' && !connectedSet.has(s.partyUid)) return false;
      if (filter === 'PAYABLES' && !(payablesBySupplier[s.partyUid] > 0)) return false;
      if (!q) return true;
      return `${s.name} ${s.phone} ${s.taxNumber} ${s.category} ${s.address}`
        .toLowerCase()
        .includes(q);
    });
  }, [suppliers, search, filter, connectedSet, payablesBySupplier]);

  const selectedSupplier = useMemo(
    () =>
      suppliers.find((s) => s.partyUid === selectedSupplierUid) ||
      filteredSuppliers[0] ||
      null,
    [suppliers, selectedSupplierUid, filteredSuppliers],
  );

  // Keyboard ↑ / ↓ navigation in Directory grid
  useEffect(() => {
    if (section !== 'directory') return;
    const onKey = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      if (filteredSuppliers.length === 0) return;
      e.preventDefault();
      const idx = filteredSuppliers.findIndex(
        (s) => s.partyUid === selectedSupplier?.partyUid,
      );
      const nextIdx =
        e.key === 'ArrowDown'
          ? Math.min(filteredSuppliers.length - 1, idx + 1)
          : Math.max(0, idx - 1);
      onSelectSupplier(filteredSuppliers[nextIdx].partyUid);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [section, filteredSuppliers, selectedSupplier, onSelectSupplier]);

  const supplierName = (uid: string) =>
    suppliers.find((s) => s.partyUid === uid)?.name || 'Supplier';
  const productByUid = (uid: string) => products.find((p) => p.productUid === uid);

  const selectedTerms = selectedSupplier ? termsByParty[selectedSupplier.partyUid] : undefined;
  const selectedOffers = useMemo(
    () =>
      selectedSupplier
        ? offers.filter((o) => o.supplierUid === selectedSupplier.partyUid && o.state === 'ACTIVE')
        : [],
    [offers, selectedSupplier],
  );
  const selectedConnection = useMemo(
    () =>
      selectedSupplier
        ? connections.find((c) => c.supplierUid === selectedSupplier.partyUid)
        : undefined,
    [connections, selectedSupplier],
  );
  const selectedRating = selectedSupplier
    ? ratingBySupplier[selectedSupplier.partyUid]
    : undefined;

  const filteredOffers = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return offers.filter((o) => {
      if (productFilter !== 'ALL' && o.productUid !== productFilter) return false;
      if (!q) return true;
      const sup = supplierName(o.supplierUid);
      const prod = productByUid(o.productUid);
      return `${sup} ${prod?.name || ''} ${prod?.sku || ''}`.toLowerCase().includes(q);
    });
  }, [offers, catalogSearch, productFilter, suppliers, products]);

  const pendingInboundCount = useMemo(
    () => inboundProposals.filter((p) => p.state === 'PENDING').length,
    [inboundProposals],
  );

  const handleExportSuppliers = () => {
    exportCsv(
      'kallah_pos_suppliers.csv',
      [
        'Supplier ID',
        'Name',
        'Category',
        'Phone',
        'GSTIN',
        'Branch Eligible',
        'Payment Terms',
        'Credit Limit (INR)',
        'Outstanding Payables (INR)',
      ],
      filteredSuppliers.map((s) => {
        const terms = termsByParty[s.partyUid];
        return [
          String(s.partyId),
          s.name,
          s.category,
          s.phone,
          s.taxNumber,
          s.isActive ? 'ELIGIBLE' : 'INACTIVE',
          terms?.paymentTerms || 'Not set',
          terms ? String(Math.round(terms.creditLimitPaise / 100)) : '0',
          String(Math.round((payablesBySupplier[s.partyUid] || 0) / 100)),
        ];
      }),
    );
  };

  return (
    <div className="h-full flex flex-col min-h-0">
      {/* Sub-module Top Ribbon: Inner Switcher + Context Actions */}
      <div className="px-6 py-3 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => onChangeSection('directory')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              section === 'directory'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Supplier Directory &amp; 360° ({suppliers.length})
          </button>
          <button
            type="button"
            onClick={() => onChangeSection('catalog')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              section === 'catalog'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Catalog &amp; Inbound Proposals ({offers.length})
            {pendingInboundCount > 0 && (
              <span className="font-mono text-[10px] text-amber-700 dark:text-amber-400 font-semibold">
                · {pendingInboundCount} pending
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {section === 'directory' ? (
            <>
              <button
                type="button"
                onClick={handleExportSuppliers}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={onOpenAddSupplier}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Supplier
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenInboundProposal()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Inbox className="w-3.5 h-3.5" />
                Log Inbound Proposal
              </button>
              <button
                type="button"
                onClick={() => onOpenAddOffer()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Catalog Offer
              </button>
            </>
          )}
        </div>
      </div>

      {/* SECTION 1: DIRECTORY & 360° MASTER-DETAIL */}
      {section === 'directory' && (
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Left/Center Master Table Pane (Full-screen list on Mobile until tapped) */}
          {(!isMobile || !mobileShowDetail) && (
            <div
              className={`flex-1 min-w-0 flex flex-col ${
                isMobile ? '' : 'border-r border-slate-200 dark:border-slate-800'
              } bg-white dark:bg-[#111827]`}
            >
              {/* Search & Filters */}
              <div
                className={`${
                  isMobile ? 'px-3 py-2.5' : 'px-5 py-3'
                } border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5`}
              >
                <div className={`relative flex-1 ${isMobile ? 'min-w-full' : 'min-w-[200px] max-w-sm'}`}>
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search supplier, GSTIN, phone, category..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                  />
                </div>
                <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                  {(
                    [
                      ['ALL', 'All'],
                      ['ELIGIBLE', 'Eligible'],
                      ['INACTIVE', 'Paused'],
                      ['CONNECTED', 'B2B Linked'],
                      ['PAYABLES', 'Payables'],
                    ] as [DirectoryFilter, string][]
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilter(key)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                        filter === key
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {isMobile ? (
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredSuppliers.length === 0 ? (
                    <div className="px-5 py-10 text-center text-xs text-slate-500">
                      No suppliers match the current filter.
                    </div>
                  ) : (
                    filteredSuppliers.map((s) => {
                      const isSelected = selectedSupplier?.partyUid === s.partyUid;
                      const rating = ratingBySupplier[s.partyUid];
                      const payable = payablesBySupplier[s.partyUid] || 0;
                      const isB2B = connectedSet.has(s.partyUid);

                      return (
                        <button
                          key={s.partyUid}
                          type="button"
                          onClick={() => {
                            onSelectSupplier(s.partyUid);
                            setMobileShowDetail(true);
                          }}
                          className={`w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 transition-colors ${
                            isSelected
                              ? 'bg-blue-50/70 dark:bg-blue-950/35'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {s.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                              {s.category} ·{' '}
                              <span
                                className={
                                  s.isActive
                                    ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                    : 'text-slate-400 font-medium'
                                }
                              >
                                {s.isActive ? 'ELIGIBLE' : 'PAUSED'}
                              </span>
                              {isB2B && (
                                <span className="text-blue-700 dark:text-blue-400"> · B2B</span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                              {s.phone}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-slate-100">
                              {payable > 0 ? formatRupeesShort(payable) : '₹0 due'}
                            </div>
                            <div className="font-mono tabular-nums text-[11px] text-amber-700 dark:text-amber-400">
                              {rating ? `${(rating.sum / rating.count).toFixed(1)} ★` : 'No rating'}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      );
                    })
                  )}
                </div>
              ) : (
                /* High-Density Data Grid */
                <div className="flex-1 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 z-10">
                      <tr className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <th className="px-4 py-2.5">Supplier</th>
                        <th className="px-3 py-2.5">Category &amp; Status</th>
                        <th className="px-3 py-2.5">Payment Terms</th>
                        <th className="px-3 py-2.5 text-right">Offers</th>
                        <th className="px-3 py-2.5 text-right">Quality</th>
                        <th className="px-4 py-2.5 text-right">Payables</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {filteredSuppliers.map((s) => {
                        const isSelected = selectedSupplier?.partyUid === s.partyUid;
                        const terms = termsByParty[s.partyUid];
                        const offerCount = offers.filter(
                          (o) => o.supplierUid === s.partyUid && o.state === 'ACTIVE',
                        ).length;
                        const rating = ratingBySupplier[s.partyUid];
                        const payable = payablesBySupplier[s.partyUid] || 0;
                        const isB2B = connectedSet.has(s.partyUid);

                        return (
                          <tr
                            key={s.partyUid}
                            onClick={() => onSelectSupplier(s.partyUid)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-blue-50/70 dark:bg-blue-950/40'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-900 dark:text-slate-100">
                                {s.name}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                                {s.phone} · {s.taxNumber || 'No GSTIN'}
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="text-slate-700 dark:text-slate-300">{s.category}</div>
                              <div className="text-[11px] mt-0.5">
                                <span
                                  className={
                                    s.isActive
                                      ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                      : 'text-slate-400 font-medium'
                                  }
                                >
                                  {s.isActive ? 'ELIGIBLE' : 'PAUSED'}
                                </span>
                                {isB2B && (
                                  <span className="text-blue-700 dark:text-blue-400">
                                    {' '}
                                    · B2B Linked
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-slate-600 dark:text-slate-300 max-w-[190px] truncate">
                              {terms ? terms.paymentTerms : 'Not configured'}
                            </td>
                            <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                              {offerCount}
                            </td>
                            <td className="px-3 py-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                              {rating ? `${(rating.sum / rating.count).toFixed(1)} ★` : '—'}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                              {payable > 0 ? formatRupeesShort(payable) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                      {filteredSuppliers.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                            No suppliers match the current filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Right Persistent Supplier 360° Inspector (Full-screen drill-down on Mobile) */}
          {(!isMobile || mobileShowDetail) && (
            <aside
              className={`${
                isMobile
                  ? 'flex-1 w-full'
                  : isTablet
                    ? 'w-[300px] shrink-0'
                    : 'w-[380px] xl:w-[420px] shrink-0'
              } bg-[#F8FAFC] dark:bg-[#0F172A] overflow-y-auto ${
                isMobile ? 'p-3.5' : 'p-5'
              } space-y-5`}
            >
              {isMobile && (
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Suppliers ({filteredSuppliers.length})
                </button>
              )}
              {selectedSupplier ? (
                <>
                  {/* Identity Header */}
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                      <div className="text-[11px] font-mono text-slate-400">
                        SUP-{selectedSupplier.partyId} · {selectedSupplier.category}
                      </div>
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 leading-snug mt-0.5">
                        {selectedSupplier.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenEditSupplier(selectedSupplier)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                  </div>

                  {/* Branch Eligibility Toggle Row */}
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Branch Sourcing Eligibility
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {selectedSupplier.isActive
                          ? 'Active & eligible for Anna Nagar POs'
                          : 'Paused from new branch purchase orders'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleBranchEligibility(selectedSupplier)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        selectedSupplier.isActive
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {selectedSupplier.isActive ? 'ELIGIBLE' : 'PAUSED'}
                    </button>
                  </div>

                  {/* Contact & Tax Details */}
                  <div className="p-3.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono">{selectedSupplier.phone || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono">
                        GSTIN: {selectedSupplier.taxNumber || 'Unregistered'}
                      </span>
                    </div>
                    <div className="flex items-start gap-2 text-slate-600 dark:text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{selectedSupplier.address || 'No address recorded'}</span>
                    </div>
                  </div>
                </div>

                {/* Quick Metrics Strip */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">YTD Volume</div>
                    <div className="font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                      {formatRupeesShort(selectedSupplier.ytdPurchasePaise)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Quality</div>
                    <div className="font-mono text-xs font-bold tabular-nums text-amber-700 dark:text-amber-400 mt-0.5">
                      {selectedRating
                        ? `${(selectedRating.sum / selectedRating.count).toFixed(1)} ★`
                        : 'Unrated'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Payables</div>
                    <div className="font-mono text-xs font-bold tabular-nums text-red-600 dark:text-red-400 mt-0.5">
                      {formatRupeesShort(payablesBySupplier[selectedSupplier.partyUid] || 0)}
                    </div>
                  </div>
                </div>

                {/* Relationship Terms Block */}
                <div className="p-3.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                      <Gavel className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      Relationship Terms
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenEditTerms(selectedSupplier)}
                      className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      {selectedTerms ? 'Edit Terms' : 'Set Terms'}
                    </button>
                  </div>
                  {selectedTerms ? (
                    <dl className="space-y-1.5 text-xs">
                      <div>
                        <dt className="text-[11px] text-slate-400">Payment Terms</dt>
                        <dd className="text-slate-800 dark:text-slate-200 font-medium">
                          {selectedTerms.paymentTerms}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-400">Credit Limit</dt>
                        <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200 font-medium">
                          {formatRupees(selectedTerms.creditLimitPaise)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-400">Return Policy</dt>
                        <dd className="text-slate-600 dark:text-slate-300">
                          {selectedTerms.returnPolicy || '—'}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="text-xs text-slate-500">
                      No payment terms or credit limit configured yet.
                    </p>
                  )}
                </div>

                {/* B2B Connect Status */}
                <div className="p-3.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                      <Link2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      B2B Network Link
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {selectedConnection
                        ? `${selectedConnection.connectHandle} · Connected`
                        : 'Not linked on Kallah B2B Connect'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenConnectB2B(selectedSupplier.partyUid)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                  >
                    {selectedConnection ? 'Update' : 'Connect'}
                  </button>
                </div>

                {/* Linked Catalog Products */}
                <div className="p-3.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Linked Catalog Offers ({selectedOffers.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAddOffer(selectedSupplier.partyUid)}
                      className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      + Link Product
                    </button>
                  </div>
                  {selectedOffers.length === 0 ? (
                    <p className="text-xs text-slate-500">No active catalog offers linked.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {selectedOffers.map((o) => {
                        const prod = productByUid(o.productUid);
                        const landed = o.unitPricePaise + o.estFreightPaise + o.estTaxPaise;
                        return (
                          <div key={o.recordUid} className="py-2 first:pt-0 last:pb-0">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                {prod?.name}
                              </span>
                              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 shrink-0">
                                {formatRupees(landed)}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                              Base {formatRupees(o.unitPricePaise)} · MOQ {o.moq} · {o.leadDays}d lead
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Quick Action Bar */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenRequestPo(selectedSupplier.partyUid)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    Request PO
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenRateQuality(selectedSupplier.partyUid)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Star className="w-3.5 h-3.5" />
                    Rate Quality
                  </button>
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Select a supplier to inspect details.
              </div>
            )}
            </aside>
          )}
        </div>
      )}

      {/* SECTION 2: CATALOG OFFERS & INBOUND PROPOSAL REVIEW */}
      {section === 'catalog' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-6">
          {/* Active Supplier Catalog Offers Table */}
          <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Linked Supplier Catalog Offers
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Active product-to-supplier pricing with MOQ, lead days, and estimated landed cost
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Filter offers..."
                    className="pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
                <select
                  value={productFilter}
                  onChange={(e) => setProductFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  <option value="ALL">All Products ({products.length})</option>
                  {products.map((p) => (
                    <option key={p.productUid} value={p.productUid}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-2.5">Product</th>
                    <th className="px-4 py-2.5">Supplier</th>
                    <th className="px-3 py-2.5 text-right">Base Price</th>
                    <th className="px-3 py-2.5 text-right">Freight</th>
                    <th className="px-3 py-2.5 text-right">Tax</th>
                    <th className="px-4 py-2.5 text-right">Est. Landed</th>
                    <th className="px-3 py-2.5 text-right">MOQ</th>
                    <th className="px-5 py-2.5 text-right">Lead</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredOffers.map((o) => {
                    const prod = productByUid(o.productUid);
                    const landed = o.unitPricePaise + o.estFreightPaise + o.estTaxPaise;
                    return (
                      <tr
                        key={o.recordUid}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-5 py-2.5">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {prod?.name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400">{prod?.sku}</div>
                        </td>
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectSupplier(o.supplierUid);
                              onChangeSection('directory');
                            }}
                            className="font-medium text-blue-700 dark:text-blue-400 hover:underline text-left"
                          >
                            {supplierName(o.supplierUid)}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatRupees(o.unitPricePaise)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatRupees(o.estFreightPaise)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatRupees(o.estTaxPaise)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                          {formatRupees(landed)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {o.moq}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {o.leadDays}d
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Inbound Catalog Proposals Review Queue */}
          <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Inbound Catalog Proposals Review
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Supplier-submitted rate updates · Supervisor approval promotes directly to Active Catalog
                </p>
              </div>
              {!isSupervisor && (
                <span className="inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Switch to Supervisor policy to approve or reject proposals
                </span>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {inboundProposals.map((prop) => {
                const prod = productByUid(prop.productUid);
                return (
                  <div
                    key={prop.recordUid}
                    className="px-5 py-4 flex flex-wrap items-start justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                          {prop.documentNo}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {prod?.name}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600 dark:text-slate-300">
                          {supplierName(prop.supplierUid)}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span
                          className={`font-semibold ${
                            prop.state === 'PENDING'
                              ? 'text-amber-700 dark:text-amber-400'
                              : prop.state === 'APPROVED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {prop.state}
                        </span>
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        Proposed Base: <strong>{formatRupees(prop.proposedRatePaise)}</strong> ·
                        Freight {formatRupees(prop.estFreightPaise)} · Tax{' '}
                        {formatRupees(prop.estTaxPaise)} · MOQ {prop.moq} · {prop.leadDays}d lead
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {prop.proposalNote}
                      </p>
                      {prop.reviewNote && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Review ({prop.reviewedBy}, {formatDate(prop.reviewedAtMs || prop.createdAtMs)}):{' '}
                          {prop.reviewNote}
                        </p>
                      )}
                    </div>

                    {prop.state === 'PENDING' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={!isSupervisor}
                          onClick={() => onReviewInbound(prop, false)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                        <button
                          type="button"
                          disabled={!isSupervisor}
                          onClick={() => onReviewInbound(prop, true)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve &amp; Activate
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
