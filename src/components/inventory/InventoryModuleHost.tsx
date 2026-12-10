import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  ClipboardCheck,
  Download,
  Edit3,
  FileSearch,
  History,
  Layers,
  Lock,
  Package,
  PackagePlus,
  Plus,
  Search,
  Settings2,
  ShieldAlert,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import { StockLedgerEntry, StockMovementKind } from '../../types/inventory';
import { useInventoryModule } from '../../hooks/useInventoryModule';
import { useDeviceClass } from '../../context/DeviceViewportContext';
import {
  exportCsv,
  formatDateTime,
  formatPaiseShort,
  formatRupeesFromPaise,
} from '../../utils/formatters';
import {
  CategoryUnitModal,
  ManualMovementModal,
  ProductFormModal,
  ReservationModal,
  SourceDocumentModal,
  StockPolicyModal,
} from './InventoryModals';

interface InventoryModuleHostProps {
  inv: ReturnType<typeof useInventoryModule>;
  role: ActorRole;
  onReplenishmentHandoff: (productName: string, qty: number) => void;
}

export function InventoryModuleHost({
  inv,
  role,
  onReplenishmentHandoff,
}: InventoryModuleHostProps) {
  const { state, activeTab, handlers } = inv;
  const isSupervisor = role === 'SUPERVISOR';
  const device = useDeviceClass();
  const isMobile = device === 'mobile';
  const isTablet = device === 'tablet';

  // Local UI state for filters, checkers & modals
  const [prodSearch, setProdSearch] = useState('');
  const [prodFilter, setProdFilter] = useState<'ALL' | 'ACTIVE' | 'LOW' | 'OUT' | 'ARCHIVED'>('ALL');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [catUnitModal, setCatUnitModal] = useState<'category' | 'unit' | 'conversion' | null>(null);
  const [reservationOpen, setReservationOpen] = useState(false);
  const [movementOpen, setMovementOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [inspectDoc, setInspectDoc] = useState<StockLedgerEntry | null>(null);

  // Availability checker state
  const [availProductUid, setAvailProductUid] = useState(state.products[0]?.uid || '');
  const [availQty, setAvailQty] = useState('5');

  // Count & Adjust form state
  const [adjProductUid, setAdjProductUid] = useState(state.products[0]?.uid || '');
  const [adjCounted, setAdjCounted] = useState('10');
  const [adjReason, setAdjReason] = useState('Cycle count verification');

  // Ledger kind filter
  const [ledgerFilter, setLedgerFilter] = useState<'ALL' | StockMovementKind>('ALL');

  // Inline threshold editor
  const [editingThresholdUid, setEditingThresholdUid] = useState<string | null>(null);
  const [thrVal, setThrVal] = useState('10');
  const [tgtVal, setTgtVal] = useState('25');

  const categoryName = (uid: string) =>
    state.categories.find((c) => c.uid === uid)?.name || 'Uncategorized';

  const activeProducts = useMemo(
    () => state.products.filter((p) => p.isActive),
    [state.products],
  );

  const valuation = useMemo(() => {
    let costPaise = 0;
    let retailPaise = 0;
    for (const p of activeProducts) {
      const qty = Math.max(0, p.onHandQty);
      costPaise += qty * p.costPricePaise;
      retailPaise += qty * p.sellingPricePaise;
    }
    return { costPaise, retailPaise };
  }, [activeProducts]);

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return state.products.filter((p) => {
      if (prodFilter === 'ACTIVE' && !p.isActive) return false;
      if (prodFilter === 'ARCHIVED' && p.isActive) return false;
      if (prodFilter === 'LOW' && !(p.isActive && p.onHandQty > 0 && p.onHandQty <= p.reorderThreshold))
        return false;
      if (prodFilter === 'OUT' && !(p.isActive && p.onHandQty <= 0)) return false;
      if (!q) return true;
      return `${p.name} ${p.sku} ${p.barcode} ${categoryName(p.categoryUid)}`
        .toLowerCase()
        .includes(q);
    });
  }, [state.products, prodSearch, prodFilter, state.categories]);

  const selectedProduct = useMemo(
    () =>
      state.products.find((p) => p.uid === inv.selectedProductUid) ||
      filteredProducts[0] ||
      null,
    [state.products, inv.selectedProductUid, filteredProducts],
  );

  const availProduct = state.products.find((p) => p.uid === availProductUid) || state.products[0];
  const availReserved = availProduct ? inv.reservedByProduct[availProduct.uid] || 0 : 0;
  const availFree = availProduct ? availProduct.onHandQty - availReserved : 0;
  const reqQtyNum = Math.max(1, Number(availQty) || 1);
  const canSell = availFree >= reqQtyNum || state.policy.allowNegativeOnSale;
  const canTransfer = availFree >= reqQtyNum;

  const adjProduct = state.products.find((p) => p.uid === adjProductUid) || state.products[0];
  const adjDelta = (Number(adjCounted) || 0) - (adjProduct?.onHandQty || 0);

  const filteredLedger = useMemo(() => {
    if (ledgerFilter === 'ALL') return state.ledger;
    return state.ledger.filter((l) => l.kind === ledgerFilter);
  }, [state.ledger, ledgerFilter]);

  const reorderQueue = useMemo(() => {
    return state.products
      .filter((p) => p.isActive && p.onHandQty <= p.reorderThreshold)
      .sort((a, b) => a.onHandQty - b.onHandQty);
  }, [state.products]);

  const handleCountSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!adjProduct || !adjReason.trim()) return;
    handlers.submitCountAdjustment(
      adjProduct.uid,
      Math.round(Number(adjCounted) || 0),
      adjReason.trim(),
      false,
    );
  };

  return (
    <>
      {/* ═════════ SUB-MODULE 1: OVERVIEW ═════════ */}
      {activeTab === 'overview' && (
        <div className="p-6 max-w-[1600px] mx-auto space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Inventory &amp; Stock Command Center
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Branch catalog count, valuation, negative-stock alerts, reservations, and live ledger activity
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPolicyOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Settings2 className="w-3.5 h-3.5" />
                Stock Policy
              </button>
              <button
                type="button"
                onClick={() => inv.navigate('balance_count', 'count_adjust')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                Count &amp; Adjust
              </button>
              <button
                type="button"
                onClick={() => inv.setProductModal({ open: true, existing: null })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                <PackagePlus className="w-3.5 h-3.5" />
                Add Product
              </button>
            </div>
          </div>

          {/* Negative Stock Attention Banner */}
          {inv.negativeProducts.length > 0 && (
            <div className="px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-red-800 dark:text-red-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  <strong>{inv.negativeProducts.length} SKU(s) in negative stock:</strong>{' '}
                  {inv.negativeProducts.map((p) => `${p.name} (${p.onHandQty})`).join(', ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => inv.navigate('balance_count', 'count_adjust')}
                className="font-semibold text-red-700 dark:text-red-300 hover:underline"
              >
                Reconcile Now →
              </button>
            </div>
          )}

          {/* 5 Permission-Filtered KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <button
              type="button"
              onClick={() => inv.navigate('products_categories', 'products')}
              className="text-left p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-300 transition-colors"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">Active Products</div>
              <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {activeProducts.length}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {state.categories.length} categories · {state.units.length} units
              </div>
            </button>

            <div className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Stock Valuation (Cost)</span>
                {!isSupervisor && <Lock className="w-3.5 h-3.5 text-amber-600" />}
              </div>
              <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {isSupervisor ? formatPaiseShort(valuation.costPaise) : 'Restricted'}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {isSupervisor
                  ? `Retail: ${formatPaiseShort(valuation.retailPaise)}`
                  : 'Supervisor permission required'}
              </div>
            </div>

            <button
              type="button"
              onClick={() => inv.navigate('ledger_reorder', 'reorder')}
              className="text-left p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-300 transition-colors"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">Low Stock SKUs</div>
              <div className="mt-2 font-display text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
                {inv.lowStockProducts.length}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">Below reorder threshold</div>
            </button>

            <button
              type="button"
              onClick={() => inv.navigate('ledger_reorder', 'reorder')}
              className="text-left p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-red-300 transition-colors"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">Out / Negative Stock</div>
              <div className="mt-2 font-display text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
                {inv.outOfStockProducts.length}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {inv.negativeProducts.length} negative balance
              </div>
            </button>

            <button
              type="button"
              onClick={() => inv.navigate('balance_count', 'count_adjust')}
              className="text-left p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-300 transition-colors col-span-2 lg:col-span-1"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">Pending Reviews</div>
              <div className="mt-2 font-display text-2xl font-bold tabular-nums text-blue-700 dark:text-blue-400">
                {inv.pendingAdjustmentsCount}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {state.reservations.filter((r) => r.state === 'ACTIVE').length} active holds
              </div>
            </button>
          </div>

          {/* Lower Split: Recent Ledger Activity + Reorder Watch */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <section className="xl:col-span-7 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Recent Stock Movements
                </h2>
                <button
                  type="button"
                  onClick={() => inv.navigate('ledger_reorder', 'ledger')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                  Full Ledger
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.ledger.slice(0, 6).map((l) => (
                  <div
                    key={l.uid}
                    onClick={() => setInspectDoc(l)}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {inv.productName(l.productUid)}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono text-blue-700 dark:text-blue-400">
                          {l.documentNo}
                        </span>{' '}
                        · {l.kind} · {formatDateTime(l.eventMs)}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div
                        className={`text-xs font-bold ${
                          l.qtyDelta >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {l.qtyDelta >= 0 ? `+${l.qtyDelta}` : l.qtyDelta}
                      </div>
                      <div className="text-[10px] text-slate-400">Bal {l.balanceAfter}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="xl:col-span-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Reorder &amp; Stockout Watch ({reorderQueue.length})
                </h2>
                <button
                  type="button"
                  onClick={() => inv.navigate('ledger_reorder', 'reorder')}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                  Replenish All
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {reorderQueue.map((p) => {
                  const suggest = Math.max(1, p.reorderTargetQty - p.onHandQty);
                  return (
                    <div
                      key={p.uid}
                      className="px-5 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {p.name}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          On Hand:{' '}
                          <strong
                            className={
                              p.onHandQty <= 0
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }
                          >
                            {p.onHandQty}
                          </strong>{' '}
                          / Min {p.reorderThreshold}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onReplenishmentHandoff(p.name, suggest)}
                        className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 shrink-0"
                      >
                        Order +{suggest}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ═════════ SUB-MODULE 2: PRODUCTS & CATEGORIES ═════════ */}
      {activeTab === 'products_categories' && (
        <div className="h-full flex flex-col min-h-0">
          <div
            className={`${
              isMobile ? 'px-3 py-2.5' : 'px-6 py-3'
            } bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 shrink-0`}
          >
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 max-w-full overflow-x-auto">
              <button
                type="button"
                onClick={() => {
                  inv.setProductsSection('products');
                  setMobileShowDetail(false);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                  inv.productsSection === 'products'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                {isMobile ? `Products (${state.products.length})` : `Products & 360° (${state.products.length})`}
              </button>
              <button
                type="button"
                onClick={() => inv.setProductsSection('categories_units')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                  inv.productsSection === 'categories_units'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                {isMobile
                  ? `Categories (${state.categories.length})`
                  : `Categories, Units & Conversions (${state.categories.length})`}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {inv.productsSection === 'products' ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      exportCsv(
                        'kallah_pos_inventory_products.csv',
                        ['SKU', 'Barcode', 'Name', 'Category', 'Unit', 'Selling ₹', 'On Hand', 'Status'],
                        filteredProducts.map((p) => [
                          p.sku,
                          p.barcode,
                          p.name,
                          categoryName(p.categoryUid),
                          p.unitCode,
                          String(Math.round(p.sellingPricePaise / 100)),
                          String(p.onHandQty),
                          p.isActive ? 'ACTIVE' : 'ARCHIVED',
                        ]),
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => inv.setProductModal({ open: true, existing: null })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Product
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setCatUnitModal('unit')}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                  >
                    + Unit
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatUnitModal('conversion')}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                  >
                    + Conversion
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatUnitModal('category')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                  >
                    + Category
                  </button>
                </>
              )}
            </div>
          </div>

          {inv.productsSection === 'products' ? (
            <div className="flex-1 min-h-0 flex overflow-hidden">
              {/* Product List Pane (full screen on mobile until a product is tapped) */}
              {(!isMobile || !mobileShowDetail) && (
                <div
                  className={`flex-1 min-w-0 flex flex-col ${
                    isMobile ? '' : 'border-r border-slate-200 dark:border-slate-800'
                  } bg-white dark:bg-[#111827]`}
                >
                  <div
                    className={`${
                      isMobile ? 'px-3 py-2.5' : 'px-5 py-3'
                    } border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5`}
                  >
                    <div className={`relative flex-1 ${isMobile ? 'min-w-full' : 'min-w-[180px] max-w-sm'}`}>
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={prodSearch}
                        onChange={(e) => setProdSearch(e.target.value)}
                        placeholder="Lookup by name, SKU, barcode, category..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                      {(
                        [
                          ['ALL', 'All'],
                          ['ACTIVE', 'Active'],
                          ['LOW', 'Low Stock'],
                          ['OUT', 'Out/Neg'],
                          ['ARCHIVED', 'Archived'],
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setProdFilter(k)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                            prodFilter === k
                              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {isMobile ? (
                    <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                      {filteredProducts.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                          No products match your search or filter.
                        </div>
                      ) : (
                        filteredProducts.map((p) => {
                          const sel = selectedProduct?.uid === p.uid;
                          const stockColor =
                            p.onHandQty < 0
                              ? 'text-red-600 dark:text-red-400'
                              : p.onHandQty === 0
                                ? 'text-red-500'
                                : p.onHandQty <= p.reorderThreshold
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-slate-900 dark:text-slate-100';
                          return (
                            <button
                              key={p.uid}
                              type="button"
                              onClick={() => {
                                inv.setSelectedProductUid(p.uid);
                                setMobileShowDetail(true);
                              }}
                              className={`w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 transition-colors ${
                                sel
                                  ? 'bg-blue-50/70 dark:bg-blue-950/35'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                    {p.name}
                                  </span>
                                  {!p.isActive && (
                                    <span className="text-[10px] font-medium text-slate-400">
                                      (Archived)
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                  {p.sku} · {categoryName(p.categoryUid)}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="font-mono tabular-nums text-xs font-bold text-slate-900 dark:text-slate-100">
                                  {formatRupeesFromPaise(p.sellingPricePaise)}
                                </div>
                                <div className={`font-mono tabular-nums text-[11px] font-semibold ${stockColor}`}>
                                  {p.onHandQty} {p.unitCode}
                                </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                            </button>
                          );
                        })
                      )}
                    </div>
                  ) : (
                    <div className="flex-1 overflow-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 z-10">
                          <tr className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            <th className="px-4 py-2.5">Product &amp; SKU</th>
                            <th className="px-3 py-2.5">Category</th>
                            <th className="px-3 py-2.5 text-right">Selling</th>
                            {isSupervisor && <th className="px-3 py-2.5 text-right">Cost</th>}
                            <th className="px-3 py-2.5 text-right">On Hand</th>
                            <th className="px-4 py-2.5 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                          {filteredProducts.map((p) => {
                            const sel = selectedProduct?.uid === p.uid;
                            return (
                              <tr
                                key={p.uid}
                                onClick={() => inv.setSelectedProductUid(p.uid)}
                                className={`cursor-pointer transition-colors ${
                                  sel
                                    ? 'bg-blue-50/70 dark:bg-blue-950/40'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                                }`}
                              >
                                <td className="px-4 py-2.5">
                                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                                    {p.name}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-400">
                                    {p.sku} · {p.barcode}
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                                  {categoryName(p.categoryUid)}
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                                  {formatRupeesFromPaise(p.sellingPricePaise)}
                                </td>
                                {isSupervisor && (
                                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-500">
                                    {formatRupeesFromPaise(p.costPricePaise)}
                                  </td>
                                )}
                                <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold">
                                  <span
                                    className={
                                      p.onHandQty < 0
                                        ? 'text-red-600 dark:text-red-400'
                                        : p.onHandQty === 0
                                          ? 'text-red-500'
                                          : p.onHandQty <= p.reorderThreshold
                                            ? 'text-amber-700 dark:text-amber-400'
                                            : 'text-slate-900 dark:text-slate-100'
                                    }
                                  >
                                    {p.onHandQty} {p.unitCode}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5 text-right text-[11px] font-semibold">
                                  <span
                                    className={
                                      p.isActive
                                        ? 'text-emerald-700 dark:text-emerald-400'
                                        : 'text-slate-400'
                                    }
                                  >
                                    {p.isActive ? 'ACTIVE' : 'ARCHIVED'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Right Persistent Product 360° Inspector (Full-screen drill-down on Mobile) */}
              {(!isMobile || mobileShowDetail) && (
                <aside
                  className={`${
                    isMobile
                      ? 'flex-1 w-full'
                      : isTablet
                        ? 'w-[300px] shrink-0'
                        : 'w-[380px] shrink-0'
                  } bg-[#F8FAFC] dark:bg-[#0F172A] overflow-y-auto ${
                    isMobile ? 'p-3.5' : 'p-5'
                  } space-y-4`}
                >
                  {isMobile && (
                    <button
                      type="button"
                      onClick={() => setMobileShowDetail(false)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Back to Products ({filteredProducts.length})
                    </button>
                  )}
                  {selectedProduct ? (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-mono text-slate-400">
                            {selectedProduct.sku} · GST {selectedProduct.gstPct}%
                          </div>
                          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                            {selectedProduct.name}
                          </h2>
                        </div>
                      <button
                        type="button"
                        onClick={() =>
                          inv.setProductModal({ open: true, existing: selectedProduct })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] text-slate-400">Selling</div>
                        <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                          {formatRupeesFromPaise(selectedProduct.sellingPricePaise)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] text-slate-400">Cost Price</div>
                        <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                          {isSupervisor
                            ? formatRupeesFromPaise(selectedProduct.costPricePaise)
                            : 'Locked'}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] text-slate-400">Margin</div>
                        <div className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                          {isSupervisor && selectedProduct.sellingPricePaise > 0
                            ? `${Math.round(
                                ((selectedProduct.sellingPricePaise -
                                  selectedProduct.costPricePaise) /
                                  selectedProduct.sellingPricePaise) *
                                  100,
                              )}%`
                            : '—'}
                        </div>
                      </div>
                    </div>

                    {/* Availability Summary */}
                    <div className="p-3.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">On-Hand Balance</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                          {selectedProduct.onHandQty} {selectedProduct.unitCode}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Active Reservations</span>
                        <span className="font-mono text-amber-700 dark:text-amber-400">
                          {inv.reservedByProduct[selectedProduct.uid] || 0}{' '}
                          {selectedProduct.unitCode}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          Available to Sell / Transfer
                        </span>
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {selectedProduct.onHandQty -
                            (inv.reservedByProduct[selectedProduct.uid] || 0)}{' '}
                          {selectedProduct.unitCode}
                        </span>
                      </div>
                    </div>

                    {/* Social Share Caption */}
                    <div className="p-3.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Catalog Social Caption
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {selectedProduct.socialCaption || 'No caption set yet.'}
                      </p>
                    </div>

                    {/* Lifecycle & Danger Actions */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handlers.toggleProductLifecycle(selectedProduct)}
                        className="flex-1 py-2 px-3 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                      >
                        {selectedProduct.isActive ? 'Archive Product' : 'Reactivate'}
                      </button>
                      <button
                        type="button"
                        disabled={!isSupervisor}
                        onClick={() => handlers.deleteProduct(selectedProduct.uid)}
                        title={
                          isSupervisor
                            ? 'Delete product'
                            : 'Supervisor role required to delete'
                        }
                        className="inline-flex items-center gap-1 py-2 px-3 rounded-lg text-xs font-medium border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-slate-500">Select a product to inspect.</div>
                )}
              </aside>
              )}
            </div>
          ) : (
            /* Categories, Units & Conversions */
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 xl:grid-cols-12 gap-6">
              <section className="xl:col-span-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Product Categories ({state.categories.length})
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.categories.map((cat) => {
                    const count = state.products.filter((p) => p.categoryUid === cat.uid).length;
                    return (
                      <div key={cat.uid} className="p-4 flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {cat.name}{' '}
                            <span className="font-mono text-[10px] text-slate-400">
                              · {cat.code} · {count} SKUs
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {cat.description}
                          </div>
                          {cat.socialCaption && (
                            <div className="text-[11px] text-blue-700 dark:text-blue-400">
                              Caption: {cat.socialCaption}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handlers.deleteCategory(cat.uid)}
                          className="p-1.5 rounded text-slate-400 hover:text-red-600"
                          title="Delete unused category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="xl:col-span-6 space-y-6">
                <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Measurement Units ({state.units.length})
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-4">
                    {state.units.map((u) => (
                      <div
                        key={u.uid}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
                      >
                        <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                          {u.code}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{u.name}</div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          {u.allowDecimals ? 'Decimals allowed' : 'Whole units'}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Unit Conversions ({state.conversions.length})
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.conversions.map((c) => (
                      <div key={c.uid} className="px-5 py-3 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                            1 {c.fromUnitCode} = {c.factor} {c.toUnitCode}
                          </span>
                          <div className="text-[11px] text-slate-500 mt-0.5">{c.note}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═════════ SUB-MODULE 3: STOCK BALANCE & COUNT ═════════ */}
      {activeTab === 'balance_count' && (
        <div className="p-6 max-w-[1600px] mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => inv.setBalanceSection('balance')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium ${
                  inv.balanceSection === 'balance'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Stock Balance &amp; Reservations
              </button>
              <button
                type="button"
                onClick={() => inv.setBalanceSection('count_adjust')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium ${
                  inv.balanceSection === 'count_adjust'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Count &amp; Adjust Review ({inv.pendingAdjustmentsCount} pending)
              </button>
            </div>
            <button
              type="button"
              onClick={() => setReservationOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Reserve Stock
            </button>
          </div>

          {inv.balanceSection === 'balance' ? (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Left 8 cols: Live Balance Matrix */}
              <section className="xl:col-span-8 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  On-Hand, Reserved &amp; Available to Transfer
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500">
                        <th className="px-5 py-2.5">Product</th>
                        <th className="px-3 py-2.5 text-right">On Hand</th>
                        <th className="px-3 py-2.5 text-right">Reserved</th>
                        <th className="px-3 py-2.5 text-right">Avail. Sell/Transfer</th>
                        <th className="px-5 py-2.5 text-right">Health</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {activeProducts.map((p) => {
                        const res = inv.reservedByProduct[p.uid] || 0;
                        const avail = p.onHandQty - res;
                        return (
                          <tr key={p.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="px-5 py-2.5">
                              <div className="font-medium text-slate-900 dark:text-slate-100">
                                {p.name}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400">{p.sku}</div>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold">
                              {p.onHandQty}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                              {res}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                              {avail} {p.unitCode}
                            </td>
                            <td className="px-5 py-2.5 text-right text-[11px] font-semibold">
                              {p.onHandQty < 0 ? (
                                <span className="text-red-600 dark:text-red-400">NEGATIVE</span>
                              ) : p.onHandQty === 0 ? (
                                <span className="text-red-500">OUT OF STOCK</span>
                              ) : p.onHandQty <= p.reorderThreshold ? (
                                <span className="text-amber-700 dark:text-amber-400">LOW</span>
                              ) : (
                                <span className="text-emerald-700 dark:text-emerald-400">HEALTHY</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Right 4 cols: Interactive Availability Checker + Reservations */}
              <div className="xl:col-span-4 space-y-6">
                <section className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Sale &amp; Transfer Availability Check
                  </h2>
                  <select
                    value={availProductUid}
                    onChange={(e) => setAvailProductUid(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    {activeProducts.map((p) => (
                      <option key={p.uid} value={p.uid}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={availQty}
                    onChange={(e) => setAvailQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Free Available</span>
                      <span className="font-mono font-bold">{availFree}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Sale Check</span>
                      <span
                        className={`font-semibold ${
                          canSell ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
                        }`}
                      >
                        {canSell
                          ? availFree >= reqQtyNum
                            ? 'AVAILABLE'
                            : 'ALLOWED (NEG POLICY)'
                          : 'BLOCKED'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Transfer Check</span>
                      <span
                        className={`font-semibold ${
                          canTransfer ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
                        }`}
                      >
                        {canTransfer ? 'TRANSFERABLE' : 'INSUFFICIENT'}
                      </span>
                    </div>
                  </div>
                </section>

                <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Active Stock Reservations ({state.reservations.length})
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.reservations.map((r) => (
                      <div key={r.uid} className="p-3.5 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                            {r.documentNo}
                          </span>
                          <span className="font-mono font-bold">
                            {r.qty} · {r.state}
                          </span>
                        </div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {inv.productName(r.productUid)}
                        </div>
                        <p className="text-[11px] text-slate-500">{r.note}</p>
                        {r.state === 'ACTIVE' && (
                          <div className="flex items-center justify-end gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => handlers.updateReservationState(r.uid, 'RELEASED')}
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px]"
                            >
                              Release
                            </button>
                            <button
                              type="button"
                              onClick={() => handlers.updateReservationState(r.uid, 'FULFILLED')}
                              className="px-2 py-1 rounded bg-emerald-700 text-white text-[11px] font-semibold"
                            >
                              Fulfill
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          ) : (
            /* Count & Adjust + Concurrency/Permission Review Queue */
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <form
                onSubmit={handleCountSubmit}
                className="xl:col-span-5 p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4 h-fit"
              >
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Physical Stock Count &amp; Adjustment
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Variance &gt; ±{state.policy.requireSupervisorAboveVariance} units or Cashier counts stage for Supervisor approval
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Select Product *
                  </label>
                  <select
                    value={adjProductUid}
                    onChange={(e) => {
                      setAdjProductUid(e.target.value);
                      const p = state.products.find((x) => x.uid === e.target.value);
                      if (p) setAdjCounted(String(Math.max(0, p.onHandQty)));
                    }}
                    className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    {state.products.map((p) => (
                      <option key={p.uid} value={p.uid}>
                        {p.name} (System: {p.onHandQty})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Physical Counted Qty *
                    </label>
                    <input
                      type="number"
                      required
                      value={adjCounted}
                      onChange={(e) => setAdjCounted(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Variance Delta</div>
                    <div
                      className={`font-mono text-sm font-bold mt-0.5 ${
                        adjDelta > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : adjDelta < 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {adjDelta > 0 ? `+${adjDelta}` : adjDelta}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Adjustment Reason *
                  </label>
                  <input
                    type="text"
                    required
                    value={adjReason}
                    onChange={(e) => setAdjReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  {isSupervisor &&
                  Math.abs(adjDelta) <= state.policy.requireSupervisorAboveVariance
                    ? 'Post Stock Adjustment'
                    : 'Stage for Supervisor Review'}
                </button>
              </form>

              <section className="xl:col-span-7 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    Concurrency &amp; Permission Review Queue
                  </h2>
                  {!isSupervisor && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Supervisor needed to approve
                    </span>
                  )}
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.stagedAdjustments.map((adj) => (
                    <div
                      key={adj.uid}
                      className="p-4 flex flex-wrap items-start justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                            {adj.documentNo}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {inv.productName(adj.productUid)}
                          </span>
                          <span
                            className={`font-semibold ${
                              adj.state === 'PENDING'
                                ? 'text-amber-700 dark:text-amber-400'
                                : adj.state === 'APPROVED'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-red-600'
                            }`}
                          >
                            {adj.state}
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          System {adj.systemQty} → Counted {adj.countedQty} (
                          <strong>{adj.deltaQty > 0 ? `+${adj.deltaQty}` : adj.deltaQty}</strong>)
                        </div>
                        <p className="text-slate-600 dark:text-slate-400">{adj.reason}</p>
                        <div className="text-[10px] text-slate-400">
                          Submitted by {adj.submittedBy} · {formatDateTime(adj.submittedAtMs)}
                        </div>
                      </div>
                      {adj.state === 'PENDING' && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={!isSupervisor}
                            onClick={() =>
                              handlers.decideStagedAdjustment(
                                adj.uid,
                                false,
                                'Recount requested by supervisor.',
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-40"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </button>
                          <button
                            type="button"
                            disabled={!isSupervisor}
                            onClick={() =>
                              handlers.decideStagedAdjustment(
                                adj.uid,
                                true,
                                'Verified against oven production sheet.',
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-40"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Approve &amp; Post
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ═════════ SUB-MODULE 4: LEDGER & REORDER ═════════ */}
      {activeTab === 'ledger_reorder' && (
        <div className="p-6 max-w-[1600px] mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => inv.setLedgerSection('ledger')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium ${
                  inv.ledgerSection === 'ledger'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Stock Ledger ({state.ledger.length})
              </button>
              <button
                type="button"
                onClick={() => inv.setLedgerSection('reorder')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium ${
                  inv.ledgerSection === 'reorder'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                Reorder Alerts ({reorderQueue.length})
              </button>
            </div>

            {inv.ledgerSection === 'ledger' && (
              <button
                type="button"
                onClick={() => setMovementOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Post Stock Movement
              </button>
            )}
          </div>

          {inv.ledgerSection === 'ledger' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    'ALL',
                    'SALE_POST',
                    'PURCHASE_RECEIPT',
                    'SALE_RETURN',
                    'PURCHASE_RETURN',
                    'TRANSFER_OUT',
                    'TRANSFER_IN',
                    'ADJUSTMENT',
                  ] as const
                ).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setLedgerFilter(k)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                      ledgerFilter === k
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                        : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {k === 'ALL' ? 'All Movements' : k}
                  </button>
                ))}
              </div>

              <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500">
                        <th className="px-5 py-2.5">Timestamp &amp; Doc</th>
                        <th className="px-3 py-2.5">Kind</th>
                        <th className="px-3 py-2.5">Product</th>
                        <th className="px-3 py-2.5 text-right">Delta</th>
                        <th className="px-3 py-2.5 text-right">Balance</th>
                        <th className="px-5 py-2.5 text-right">Source Doc</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredLedger.map((entry) => (
                        <tr key={entry.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-5 py-2.5">
                            <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                              {entry.documentNo}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {formatDateTime(entry.eventMs)} · {entry.actorName}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                            {entry.kind}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {inv.productName(entry.productUid)}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate max-w-[260px]">
                              {entry.note}
                            </div>
                          </td>
                          <td
                            className={`px-3 py-2.5 text-right font-mono tabular-nums font-bold ${
                              entry.qtyDelta >= 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {entry.qtyDelta >= 0 ? `+${entry.qtyDelta}` : entry.qtyDelta}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {entry.balanceAfter}
                          </td>
                          <td className="px-5 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => setInspectDoc(entry)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <FileSearch className="w-3 h-3" />
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          ) : (
            /* Reorder Alerts & Replenishment Handoff */
            <section className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500">
                      <th className="px-5 py-3">Product</th>
                      <th className="px-3 py-3 text-right">On Hand</th>
                      <th className="px-3 py-3 text-right">Threshold / Target</th>
                      <th className="px-3 py-3 text-right">Suggested Order</th>
                      <th className="px-5 py-3 text-right">Handoff Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {reorderQueue.map((p) => {
                      const suggest = Math.max(1, p.reorderTargetQty - p.onHandQty);
                      const isEditing = editingThresholdUid === p.uid;
                      return (
                        <tr key={p.uid}>
                          <td className="px-5 py-3">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              {p.name}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {p.sku} · {categoryName(p.categoryUid)}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold text-red-600 dark:text-red-400">
                            {p.onHandQty} {p.unitCode}
                          </td>
                          <td className="px-3 py-3 text-right font-mono">
                            {isEditing ? (
                              <div className="inline-flex items-center gap-1">
                                <input
                                  type="number"
                                  value={thrVal}
                                  onChange={(e) => setThrVal(e.target.value)}
                                  className="w-14 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                                />
                                <span>/</span>
                                <input
                                  type="number"
                                  value={tgtVal}
                                  onChange={(e) => setTgtVal(e.target.value)}
                                  className="w-14 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    handlers.updateReorderThreshold(
                                      p.uid,
                                      Number(thrVal) || 0,
                                      Number(tgtVal) || 1,
                                    );
                                    setEditingThresholdUid(null);
                                  }}
                                  className="px-2 py-1 rounded bg-emerald-700 text-white text-[11px]"
                                >
                                  Save
                                </button>
                              </div>
                            ) : (
                              <span>
                                Min {p.reorderThreshold} · Target {p.reorderTargetQty}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold text-blue-700 dark:text-blue-400">
                            +{suggest} {p.unitCode}
                          </td>
                          <td className="px-5 py-3 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingThresholdUid(p.uid);
                                setThrVal(String(p.reorderThreshold));
                                setTgtVal(String(p.reorderTargetQty));
                              }}
                              className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              Edit Threshold
                            </button>
                            <button
                              type="button"
                              onClick={() => onReplenishmentHandoff(p.name, suggest)}
                              className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                            >
                              Send to Suppliers
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Modals */}
      <ProductFormModal
        open={inv.productModal.open}
        existing={inv.productModal.existing}
        categories={state.categories}
        units={state.units}
        onClose={() => inv.setProductModal({ open: false, existing: null })}
        onSave={handlers.saveProduct}
      />
      <CategoryUnitModal
        mode={catUnitModal}
        units={state.units}
        onClose={() => setCatUnitModal(null)}
        onSaveCategory={handlers.saveCategory}
        onSaveUnit={handlers.saveUnit}
        onSaveConversion={handlers.saveUnitConversion}
      />
      <ReservationModal
        open={reservationOpen}
        products={activeProducts}
        onClose={() => setReservationOpen(false)}
        onSave={handlers.createReservation}
      />
      <ManualMovementModal
        open={movementOpen}
        products={activeProducts}
        onClose={() => setMovementOpen(false)}
        onPost={handlers.postIdempotentMovement}
      />
      <SourceDocumentModal
        entry={inspectDoc}
        productName={inspectDoc ? inv.productName(inspectDoc.productUid) : ''}
        onClose={() => setInspectDoc(null)}
      />
      <StockPolicyModal
        open={policyOpen}
        policy={state.policy}
        onClose={() => setPolicyOpen(false)}
        onSave={handlers.saveStockPolicy}
      />
    </>
  );
}
