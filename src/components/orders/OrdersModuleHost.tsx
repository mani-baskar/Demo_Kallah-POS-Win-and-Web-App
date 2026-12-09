import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  CalendarCheck2,
  ChefHat,
  Clock,
  Download,
  Flame,
  GitMerge,
  PauseCircle,
  Play,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Search,
  Send,
  ShoppingCart,
  Trash2,
  UserCheck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ActorRole, CustomerProfile } from '../../types/customers';
import { InventoryProduct } from '../../types/inventory';
import {
  DiningTable,
  OrderLineItem,
  OrderRecord,
  OrderServiceMode,
} from '../../types/orders';
import { BRANCH_WAITERS } from '../../data/mockOrders';
import { useOrdersModule } from '../../hooks/useOrdersModule';
import {
  exportCsv,
  formatDateTime,
  formatRupeesFromPaise,
} from '../../utils/formatters';

interface OrdersModuleHostProps {
  orders: ReturnType<typeof useOrdersModule>;
  customers: CustomerProfile[];
  products: InventoryProduct[];
  role: ActorRole;
  onOpenReturnsForBill: (billNo: string) => void;
  onOpenReports: () => void;
}

export function OrdersModuleHost({
  orders,
  customers,
  products,
  role,
  onOpenReturnsForBill,
  onOpenReports,
}: OrdersModuleHostProps) {
  const {
    state,
    activeTab,
    setActiveTab,
    newLiveSection,
    setNewLiveSection,
    tablesKitchenSection,
    setTablesKitchenSection,
    metrics,
    helpers,
    handlers,
  } = orders;

  // Live Orders filters
  const [liveSearch, setLiveSearch] = useState('');
  const [liveModeFilter, setLiveModeFilter] = useState<string>('ALL');

  // New / Edit Order form state
  const [editingOrderUid, setEditingOrderUid] = useState<string | undefined>(undefined);
  const [draftMode, setDraftMode] = useState<OrderServiceMode>('DINE_IN');
  const [draftTableUid, setDraftTableUid] = useState<string>('');
  const [draftCustomerUid, setDraftCustomerUid] = useState<string>('');
  const [draftDeliveryAddr, setDraftDeliveryAddr] = useState<string>('');
  const [draftWaiter, setDraftWaiter] = useState<string>(BRANCH_WAITERS[0]);
  const [draftNote, setDraftNote] = useState<string>('');
  const [draftRush, setDraftRush] = useState<boolean>(false);
  const [draftItems, setDraftItems] = useState<OrderLineItem[]>([]);
  const [menuSearch, setMenuSearch] = useState<string>('');

  // Management modals
  const [transferOrder, setTransferOrder] = useState<OrderRecord | null>(null);
  const [transferTargetTable, setTransferTargetTable] = useState<string>('');
  const [mergeSource, setMergeSource] = useState<OrderRecord | null>(null);
  const [mergeTargetUid, setMergeTargetUid] = useState<string>('');
  const [cancelOrderModal, setCancelOrderModal] = useState<OrderRecord | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('Guest changed mind before prep');
  const [timelineOrder, setTimelineOrder] = useState<OrderRecord | null>(null);

  // Table & Reservation modals
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [tblCode, setTblCode] = useState('');
  const [tblName, setTblName] = useState('');
  const [tblZone, setTblZone] = useState<DiningTable['zone']>('Main Café');
  const [tblCapacity, setTblCapacity] = useState('4');
  const [tblQr, setTblQr] = useState(true);

  const [rsvModalOpen, setRsvModalOpen] = useState(false);
  const [rsvTableUid, setRsvTableUid] = useState(state.tables[0]?.uid || '');
  const [rsvGuestName, setRsvGuestName] = useState('');
  const [rsvGuestPhone, setRsvGuestPhone] = useState('');
  const [rsvPartySize, setRsvPartySize] = useState('4');
  const [rsvSlot, setRsvSlot] = useState('Today · 8:00 PM');
  const [rsvNote, setRsvNote] = useState('');

  // History filters
  const [histSearch, setHistSearch] = useState('');
  const [histCustomerFilter, setHistCustomerFilter] = useState('ALL');
  const [histStatusFilter, setHistStatusFilter] = useState('ALL');

  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);
  const activeCustomers = useMemo(() => customers.filter((c) => !c.mergedIntoUid), [customers]);

  const freeActiveTables = useMemo(
    () => state.tables.filter((t) => t.isActive && !metrics.occupiedTableUids.has(t.uid)),
    [metrics.occupiedTableUids, state.tables],
  );

  const filteredLiveOrders = useMemo(() => {
    const q = liveSearch.trim().toLowerCase();
    return metrics.openOrders.filter((o) => {
      if (liveModeFilter !== 'ALL' && o.serviceMode !== liveModeFilter) return false;
      if (!q) return true;
      return `${o.orderNo} ${o.customerName} ${o.waiterName} ${helpers.tableLabel(o.tableUid)}`
        .toLowerCase()
        .includes(q);
    });
  }, [helpers, liveModeFilter, liveSearch, metrics.openOrders]);

  const filteredMenuProducts = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return activeProducts.filter(
      (p) => !q || `${p.name} ${p.sku}`.toLowerCase().includes(q),
    );
  }, [activeProducts, menuSearch]);

  const historyOrders = useMemo(() => {
    const q = histSearch.trim().toLowerCase();
    return state.orders.filter((o) => {
      if (histCustomerFilter !== 'ALL' && o.customerUid !== histCustomerFilter) return false;
      if (histStatusFilter !== 'ALL' && o.status !== histStatusFilter) return false;
      if (!q) return true;
      return `${o.orderNo} ${o.customerName} ${o.waiterName} ${o.linkedBillNo || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [histCustomerFilter, histSearch, histStatusFilter, state.orders]);

  const resetDraftForm = (preselectTableUid?: string) => {
    setEditingOrderUid(undefined);
    setDraftMode('DINE_IN');
    setDraftTableUid(preselectTableUid || freeActiveTables[0]?.uid || '');
    setDraftCustomerUid('');
    setDraftDeliveryAddr('');
    setDraftWaiter(BRANCH_WAITERS[0]);
    setDraftNote('');
    setDraftRush(false);
    setDraftItems([]);
  };

  const loadOrderForEdit = (ord: OrderRecord) => {
    setEditingOrderUid(ord.uid);
    setDraftMode(ord.serviceMode);
    setDraftTableUid(ord.tableUid || '');
    setDraftCustomerUid(ord.customerUid || '');
    setDraftDeliveryAddr(ord.deliveryAddress || '');
    setDraftWaiter(ord.waiterName);
    setDraftNote(ord.note);
    setDraftRush(ord.isRush);
    setDraftItems(ord.items.map((i) => ({ ...i })));
    setNewLiveSection('new_order');
    setActiveTab('new_live');
  };

  const addDraftItem = (prod: InventoryProduct) => {
    setDraftItems((prev) => {
      const existing = prev.find((i) => i.productUid === prod.uid);
      if (existing) {
        return prev.map((i) =>
          i.productUid === prod.uid ? { ...i, qty: i.qty + 1 } : i,
        );
      }
      return [
        ...prev,
        {
          uid: `ol-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          productUid: prod.uid,
          sku: prod.sku,
          name: prod.name,
          unitCode: prod.unitCode,
          qty: 1,
          unitPricePaise: prod.sellingPricePaise,
          gstPct: prod.gstPct,
          instructions: '',
          station: helpers.stationForProduct(prod),
        },
      ];
    });
  };

  const handleSaveOrderForm = (e: FormEvent) => {
    e.preventDefault();
    handlers.saveOrder({
      existingUid: editingOrderUid,
      serviceMode: draftMode,
      tableUid: draftMode === 'DINE_IN' ? draftTableUid || null : null,
      customerUid: draftCustomerUid || null,
      deliveryAddress: draftDeliveryAddr,
      waiterName: draftWaiter,
      items: draftItems,
      note: draftNote,
      isRush: draftRush,
    });
    resetDraftForm();
  };

  const handleCreateTable = (e: FormEvent) => {
    e.preventDefault();
    if (!tblCode.trim() || !tblName.trim()) return;
    handlers.saveTable({
      code: tblCode,
      name: tblName,
      zone: tblZone,
      capacity: Number(tblCapacity) || 4,
      qrEnrolled: tblQr,
    });
    setTableModalOpen(false);
    setTblCode('');
    setTblName('');
  };

  const handleCreateReservation = (e: FormEvent) => {
    e.preventDefault();
    if (!rsvGuestName.trim()) return;
    handlers.createReservation({
      tableUid: rsvTableUid || state.tables[0]?.uid || '',
      guestName: rsvGuestName,
      guestPhone: rsvGuestPhone,
      partySize: Number(rsvPartySize) || 2,
      slotLabel: rsvSlot,
      note: rsvNote,
    });
    setRsvModalOpen(false);
    setRsvGuestName('');
    setRsvGuestPhone('');
    setRsvNote('');
  };

  const elapsedMinutes = (ms: number) => Math.max(1, Math.round((Date.now() - ms) / 60_000));

  // ═════════════════════════════════════════════════════════════════════════
  // 1. OVERVIEW WORKSPACE
  // ═════════════════════════════════════════════════════════════════════════
  const renderOverview = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Orders &amp; Tables Overview
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Running dine-in tables, takeaway &amp; delivery tickets, Kitchen KOT progress, and Sales billing handoffs
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTablesKitchenSection('kitchen');
              setActiveTab('tables_kitchen');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChefHat className="w-3.5 h-3.5 text-amber-600" />
            Kitchen KOT Queue
          </button>
          <button
            type="button"
            onClick={() => {
              resetDraftForm();
              setNewLiveSection('new_order');
              setActiveTab('new_live');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            New Order
          </button>
        </div>
      </div>

      {/* Delayed Preparation Alert Banner */}
      {metrics.delayedOrders.length > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <span className="font-semibold text-amber-900 dark:text-amber-200">
                Delayed Preparation Alert ({metrics.delayedOrders.length} ticket &gt; 20 min):
              </span>{' '}
              <span className="text-amber-800 dark:text-amber-300">
                {metrics.delayedOrders
                  .map((o) => `${o.orderNo} (${elapsedMinutes(o.createdAtMs)}m)`)
                  .join(' · ')}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setTablesKitchenSection('kitchen');
              setActiveTab('tables_kitchen');
            }}
            className="text-xs font-semibold text-amber-900 dark:text-amber-200 hover:underline"
          >
            Inspect in Kitchen →
          </button>
        </div>
      )}

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Open Orders</span>
            <UtensilsCrossed className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.openOrdersCount}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Provisional Value: {formatRupeesFromPaise(metrics.provisionalValuePaise)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTablesKitchenSection('tables');
            setActiveTab('tables_kitchen');
          }}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-400 rounded-xl p-4 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Occupied Dining Tables</span>
            <CalendarCheck2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.occupiedCount} / {metrics.activeTablesCount}
          </div>
          <p className="mt-1 text-[11px] text-blue-700 dark:text-blue-400 font-medium">
            {metrics.activeTablesCount - metrics.occupiedCount} free · {metrics.confirmedReservationsCount} booked →
          </p>
        </button>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending KOT Breakdown</span>
            <ChefHat className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-3 font-display text-lg font-bold tabular-nums">
            <span className="text-slate-600 dark:text-slate-300">{metrics.stageCounts.QUEUED} Q</span>
            <span className="text-amber-600 dark:text-amber-400">{metrics.stageCounts.PREPARING} Prep</span>
            <span className="text-emerald-600 dark:text-emerald-400">{metrics.stageCounts.READY} Ready</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Queued · Preparing · Ready at Pass
          </p>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Service Mode Mix</span>
            <Clock className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-3 font-display text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
            <span>{metrics.modeMix.DINE_IN} Dine</span>
            <span>{metrics.modeMix.TAKEAWAY} Take</span>
            <span>{metrics.modeMix.DELIVERY} Del</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Dine-in · Takeaway · Local Delivery
          </p>
        </div>
      </div>

      {/* Running Orders Preview */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Live Running Orders ({metrics.openOrdersCount})
          </h2>
          <button
            type="button"
            onClick={() => {
              setNewLiveSection('live');
              setActiveTab('new_live');
            }}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
          >
            Open Live Board
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-4">Order / KOT</th>
                <th className="py-2.5 px-4">Mode &amp; Table</th>
                <th className="py-2.5 px-4">Customer &amp; Server</th>
                <th className="py-2.5 px-4">Stage &amp; Elapsed</th>
                <th className="py-2.5 px-4 text-right">Provisional</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {metrics.openOrders.map((o) => (
                <tr key={o.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {o.orderNo}
                    {o.isRush && (
                      <span className="ml-1.5 font-sans text-[10px] font-bold text-rose-600">
                        · RUSH
                      </span>
                    )}
                    <div className="text-[10px] font-normal text-slate-400">
                      {o.kotNumber || 'No KOT yet'}
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {o.serviceMode.replace('_', ' ')}
                    </div>
                    <div className="text-[11px] text-slate-400">{helpers.tableLabel(o.tableUid)}</div>
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{o.customerName}</div>
                    <div className="text-[11px] text-slate-400">Server: {o.waiterName}</div>
                  </td>
                  <td className="py-2.5 px-4 font-semibold">
                    <span
                      className={
                        o.kotStage === 'READY'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : o.kotStage === 'PREPARING'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-300'
                      }
                    >
                      {o.kotStage}
                    </span>
                    <span className="ml-2 text-[11px] font-normal text-slate-400 tabular-nums">
                      · {elapsedMinutes(o.createdAtMs)}m
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatRupeesFromPaise(o.totalPaise)}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handlers.sendOrderToBilling(o.uid)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-semibold"
                    >
                      <ShoppingCart className="w-3 h-3" />
                      Send to Billing
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════
  // 2. NEW & LIVE ORDERS WORKSPACE (Live Board + Management + New Order Form)
  // ═════════════════════════════════════════════════════════════════════════
  const draftSubtotal = draftItems.reduce((s, i) => s + i.unitPricePaise * i.qty, 0);
  const draftTax = Math.round(
    draftItems.reduce((s, i) => s + i.unitPricePaise * i.qty * (i.gstPct / 100), 0),
  );

  const renderNewLive = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Live Orders Board &amp; New Order Desk
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create/edit orders, assign servers, transfer tables, merge orders, toggle rush/hold, and send to Sales Billing
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
          <button
            type="button"
            onClick={() => setNewLiveSection('live')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium ${
              newLiveSection === 'live'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Live Orders ({metrics.openOrdersCount})
          </button>
          <button
            type="button"
            onClick={() => setNewLiveSection('new_order')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium ${
              newLiveSection === 'new_order'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {editingOrderUid ? 'Edit Order' : '+ New Order Intake'}
          </button>
        </div>
      </div>

      {newLiveSection === 'live' ? (
        <div className="space-y-4">
          {/* Search & Mode Filter */}
          <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={liveSearch}
                onChange={(e) => setLiveSearch(e.target.value)}
                placeholder="Search order no, table, guest, waiter..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {(['ALL', 'DINE_IN', 'TAKEAWAY', 'DELIVERY'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLiveModeFilter(m)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                    liveModeFilter === m
                      ? 'bg-slate-900 dark:bg-blue-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Live Order Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredLiveOrders.map((ord) => (
              <div
                key={ord.uid}
                className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                          {ord.orderNo}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="font-semibold text-blue-700 dark:text-blue-400">
                          {ord.serviceMode.replace('_', ' ')}
                        </span>
                        {ord.tableUid && (
                          <span className="text-slate-600 dark:text-slate-300">
                            ({helpers.tableLabel(ord.tableUid)})
                          </span>
                        )}
                        {ord.isRush && (
                          <span className="text-rose-600 font-bold text-[11px]">· RUSH</span>
                        )}
                        {ord.prepHold && (
                          <span className="text-amber-600 font-bold text-[11px]">· HOLD</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {ord.customerName} · Waiter:{' '}
                        <select
                          value={ord.waiterName}
                          onChange={(e) => handlers.assignWaiter(ord.uid, e.target.value)}
                          className="ml-1 bg-transparent font-semibold text-slate-900 dark:text-slate-100 underline cursor-pointer"
                        >
                          {BRANCH_WAITERS.map((w) => (
                            <option key={w} value={w} className="text-slate-900">
                              {w}
                            </option>
                          ))}
                        </select>
                      </div>
                      {ord.deliveryAddress && (
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Deliver to: {ord.deliveryAddress}
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="font-display text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatRupeesFromPaise(ord.totalPaise)}
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {ord.kotStage} · {elapsedMinutes(ord.createdAtMs)}m
                      </div>
                    </div>
                  </div>

                  {/* Lines */}
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                    {ord.items.map((it) => (
                      <div key={it.uid} className="px-3 py-1.5 flex items-start justify-between gap-2 text-xs">
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {it.qty}× {it.name}
                          </span>
                          {it.instructions && (
                            <div className="text-[11px] text-amber-700 dark:text-amber-400">
                              Note: {it.instructions}
                            </div>
                          )}
                        </div>
                        <span className="tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                          {formatRupeesFromPaise(it.unitPricePaise * it.qty)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Management Controls */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => loadOrderForEdit(ord)}
                      className="px-2 py-1 rounded text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Edit Lines
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTransferOrder(ord);
                        setTransferTargetTable(freeActiveTables[0]?.uid || '');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <ArrowRightLeft className="w-3 h-3" />
                      Transfer
                    </button>
                    {metrics.openOrders.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setMergeSource(ord);
                          const other = metrics.openOrders.find((x) => x.uid !== ord.uid);
                          setMergeTargetUid(other?.uid || '');
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <GitMerge className="w-3 h-3" />
                        Merge
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handlers.toggleRushOrHold(ord.uid, 'isRush')}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border ${
                        ord.isRush
                          ? 'border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-700'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Flame className="w-3 h-3" />
                      Rush
                    </button>
                    <button
                      type="button"
                      onClick={() => handlers.toggleRushOrHold(ord.uid, 'prepHold')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border border-slate-200 dark:border-slate-700"
                    >
                      {ord.prepHold ? <Play className="w-3 h-3" /> : <PauseCircle className="w-3 h-3" />}
                      {ord.prepHold ? 'Resume' : 'Hold'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCancelOrderModal(ord);
                        setCancelReason('Guest changed mind before prep');
                      }}
                      className="px-2 py-1 rounded text-[11px] font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      Cancel
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlers.sendOrderToBilling(ord.uid)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send to Billing
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* NEW / EDIT ORDER DESK */
        <form onSubmit={handleSaveOrderForm} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Menu Selector */}
          <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Branch Menu Catalog (Live Inventory)
              </h2>
              <div className="relative w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Search menu..."
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
              {filteredMenuProducts.map((p) => (
                <button
                  key={p.uid}
                  type="button"
                  onClick={() => addDraftItem(p)}
                  className="text-left p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500 bg-slate-50/50 dark:bg-slate-900/50 transition-colors"
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">
                    {p.name}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="font-bold tabular-nums text-blue-700 dark:text-blue-400">
                      {formatRupeesFromPaise(p.sellingPricePaise)}
                    </span>
                    <span className="text-slate-400">{p.onHandQty} stock</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Order Ticket Composer */}
          <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {editingOrderUid ? 'Amend Running Order' : 'New Order Specification'}
            </h2>

            <div className="grid grid-cols-3 gap-1.5">
              {(['DINE_IN', 'TAKEAWAY', 'DELIVERY'] as OrderServiceMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDraftMode(m)}
                  className={`py-1.5 rounded-lg font-semibold border ${
                    draftMode === m
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m.replace('_', ' ')}
                </button>
              ))}
            </div>

            {draftMode === 'DINE_IN' && (
              <div>
                <label className="block font-medium mb-1">Assign Free Dining Table</label>
                <select
                  value={draftTableUid}
                  onChange={(e) => setDraftTableUid(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="">Select Table...</option>
                  {state.tables
                    .filter(
                      (t) =>
                        t.isActive &&
                        (!metrics.occupiedTableUids.has(t.uid) || t.uid === draftTableUid),
                    )
                    .map((t) => (
                      <option key={t.uid} value={t.uid}>
                        {t.code} · {t.name} ({t.zone}, {t.capacity} seats)
                      </option>
                    ))}
                </select>
              </div>
            )}

            {draftMode === 'DELIVERY' && (
              <div>
                <label className="block font-medium mb-1">Delivery Address &amp; Landmark</label>
                <input
                  type="text"
                  value={draftDeliveryAddr}
                  onChange={(e) => setDraftDeliveryAddr(e.target.value)}
                  placeholder="Door No, Street, Anna Nagar..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Customer</label>
                <select
                  value={draftCustomerUid}
                  onChange={(e) => setDraftCustomerUid(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="">Walk-in Guest</option>
                  {activeCustomers.map((c) => (
                    <option key={c.partyUid} value={c.partyUid}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Assigned Waiter</label>
                <select
                  value={draftWaiter}
                  onChange={(e) => setDraftWaiter(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  {BRANCH_WAITERS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Selected Order Items + Per-Item Cooking Instructions */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {draftItems.length === 0 ? (
                <div className="p-4 text-center text-slate-400">
                  Click menu items on the left to add them to this order.
                </div>
              ) : (
                draftItems.map((it) => (
                  <div key={it.uid} className="p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {it.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setDraftItems((prev) =>
                              it.qty <= 1
                                ? prev.filter((x) => x.uid !== it.uid)
                                : prev.map((x) =>
                                    x.uid === it.uid ? { ...x, qty: x.qty - 1 } : x,
                                  ),
                            )
                          }
                          className="w-5 h-5 rounded border border-slate-300 dark:border-slate-700"
                        >
                          -
                        </button>
                        <span className="w-5 text-center font-bold tabular-nums">{it.qty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftItems((prev) =>
                              prev.map((x) => (x.uid === it.uid ? { ...x, qty: x.qty + 1 } : x)),
                            )
                          }
                          className="w-5 h-5 rounded border border-slate-300 dark:border-slate-700"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={it.instructions}
                      onChange={(e) =>
                        setDraftItems((prev) =>
                          prev.map((x) =>
                            x.uid === it.uid ? { ...x, instructions: e.target.value } : x,
                          ),
                        )
                      }
                      placeholder="Kitchen instruction (e.g. Eggless, extra warm, cake message)..."
                      className="w-full px-2 py-1 text-[11px] rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    />
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftRush}
                  onChange={(e) => setDraftRush(e.target.checked)}
                />
                <span className="font-medium text-rose-700 dark:text-rose-400">
                  Flag Rush Priority
                </span>
              </label>
              <div className="font-display font-bold text-sm tabular-nums text-slate-900 dark:text-slate-100">
                Total: {formatRupeesFromPaise(draftSubtotal + draftTax)}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  resetDraftForm();
                  setNewLiveSection('live');
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                {editingOrderUid ? 'Save Amendment' : 'Open Order & Fire KOT'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════
  // 3. TABLES & KITCHEN KOT WORKSPACE
  // ═════════════════════════════════════════════════════════════════════════
  const zones: DiningTable['zone'][] = ['Main Café', 'Garden Terrace', 'VIP Family'];

  const renderTablesKitchen = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Dining Floor Plan, Reservations &amp; Kitchen KOT
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time table occupancy, advance guest bookings, QR enrollment, and live kitchen preparation tickets
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setTablesKitchenSection('tables')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                tablesKitchenSection === 'tables'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Tables &amp; Bookings ({state.tables.length})
            </button>
            <button
              type="button"
              onClick={() => setTablesKitchenSection('kitchen')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                tablesKitchenSection === 'kitchen'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Kitchen / KOT ({metrics.openOrdersCount})
            </button>
          </div>

          {tablesKitchenSection === 'tables' && (
            <>
              <button
                type="button"
                onClick={() => setRsvModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50"
              >
                <CalendarCheck2 className="w-3.5 h-3.5 text-blue-600" />
                Book Table
              </button>
              <button
                type="button"
                onClick={() => setTableModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Table
              </button>
            </>
          )}
        </div>
      </div>

      {tablesKitchenSection === 'tables' ? (
        <div className="space-y-6">
          {/* Floor Plan by Zone */}
          {zones.map((zone) => {
            const zoneTables = state.tables.filter((t) => t.zone === zone);
            return (
              <div key={zone} className="space-y-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {zone} ({zoneTables.length} tables)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {zoneTables.map((t) => {
                    const activeOrd = metrics.openOrders.find((o) => o.tableUid === t.uid);
                    const isOccupied = Boolean(activeOrd);
                    return (
                      <div
                        key={t.uid}
                        className={`p-4 rounded-xl border bg-white dark:bg-[#111827] flex flex-col justify-between gap-3 ${
                          !t.isActive
                            ? 'opacity-60 border-slate-200 dark:border-slate-800'
                            : isOccupied
                              ? 'border-amber-400 dark:border-amber-700'
                              : 'border-emerald-300 dark:border-emerald-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                              {t.code}
                            </span>
                            <span
                              className={`font-semibold text-[11px] ${
                                !t.isActive
                                  ? 'text-slate-400'
                                  : isOccupied
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {!t.isActive ? 'Inactive' : isOccupied ? 'Occupied' : 'Available'}
                            </span>
                          </div>
                          <div className="mt-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {t.name}
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-2">
                            <span>{t.capacity} seats</span>
                            {t.qrEnrolled && (
                              <span className="inline-flex items-center gap-0.5 text-blue-700 dark:text-blue-400">
                                <QrCode className="w-3 h-3" /> QR Ready
                              </span>
                            )}
                          </div>
                          {activeOrd && (
                            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                              <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                                {activeOrd.orderNo} · {formatRupeesFromPaise(activeOrd.totalPaise)}
                              </div>
                              <div className="text-slate-500">
                                {activeOrd.customerName} · {elapsedMinutes(activeOrd.createdAtMs)}m
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handlers.toggleTableActive(t.uid)}
                            className="text-[11px] text-slate-500 hover:underline"
                          >
                            {t.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          {t.isActive && !isOccupied && (
                            <button
                              type="button"
                              onClick={() => {
                                resetDraftForm(t.uid);
                                setNewLiveSection('new_order');
                                setActiveTab('new_live');
                              }}
                              className="px-2.5 py-1 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-semibold"
                            >
                              Seat &amp; Order
                            </button>
                          )}
                          {activeOrd && (
                            <button
                              type="button"
                              onClick={() => handlers.sendOrderToBilling(activeOrd.uid)}
                              className="px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold"
                            >
                              Bill Table
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Table Reservations */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Table Reservations ({state.reservations.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Booking</th>
                    <th className="py-2.5 px-4">Guest &amp; Party</th>
                    <th className="py-2.5 px-4">Table &amp; Slot</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.reservations.map((r) => (
                    <tr key={r.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-4 font-mono font-semibold">{r.bookingCode}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {r.guestName} ({r.partySize} guests)
                        </div>
                        <div className="text-[11px] text-slate-400">{r.guestPhone} · {r.note}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium">{helpers.tableLabel(r.tableUid)}</div>
                        <div className="text-[11px] text-slate-400">{r.slotLabel}</div>
                      </td>
                      <td className="py-2.5 px-4 font-semibold">
                        <span
                          className={
                            r.status === 'CONFIRMED'
                              ? 'text-blue-700 dark:text-blue-400'
                              : r.status === 'SEATED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-400'
                          }
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right space-x-2">
                        {r.status === 'CONFIRMED' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handlers.updateReservationStatus(r.uid, 'SEATED')}
                              className="text-emerald-700 dark:text-emerald-400 hover:underline font-medium"
                            >
                              Seat Guest
                            </button>
                            <button
                              type="button"
                              onClick={() => handlers.updateReservationStatus(r.uid, 'CANCELLED')}
                              className="text-rose-600 hover:underline font-medium"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* KITCHEN / KOT DISPLAY QUEUE */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {metrics.openOrders.map((ord) => (
            <div
              key={ord.uid}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                      {ord.kotNumber || `KOT-PENDING (${ord.orderNo})`}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {ord.serviceMode.replace('_', ' ')} · {helpers.tableLabel(ord.tableUid)} · {elapsedMinutes(ord.createdAtMs)}m
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      ord.kotStage === 'READY'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : ord.kotStage === 'PREPARING'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-500'
                    }`}
                  >
                    {ord.kotStage}
                  </span>
                </div>

                <div className="p-4 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {ord.items.map((it) => (
                    <div key={it.uid} className="py-2 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {it.qty}× {it.name}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {it.station.replace('_', ' ')}
                        </span>
                      </div>
                      {it.instructions && (
                        <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                          ↳ {it.instructions}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handlers.generateKot(ord.uid)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <Printer className="w-3 h-3" />
                  Fire KOT v{ord.kotVersion + 1}
                </button>

                <div className="flex items-center gap-1.5">
                  {ord.kotStage === 'QUEUED' && (
                    <button
                      type="button"
                      onClick={() => handlers.updateKotStage(ord.uid, 'PREPARING')}
                      className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold"
                    >
                      Start Prep
                    </button>
                  )}
                  {ord.kotStage === 'PREPARING' && (
                    <button
                      type="button"
                      onClick={() => handlers.updateKotStage(ord.uid, 'READY')}
                      className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold"
                    >
                      Mark Ready
                    </button>
                  )}
                  {ord.kotStage === 'READY' && (
                    <button
                      type="button"
                      onClick={() => handlers.sendOrderToBilling(ord.uid)}
                      className="px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-semibold"
                    >
                      Send to Billing
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════
  // 4. ORDER HISTORY WORKSPACE
  // ═════════════════════════════════════════════════════════════════════════
  const renderHistory = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Order History &amp; Lifecycle Trace
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Search all branch orders, filter customer order history, inspect KOT timelines, or hand off to Returns / Reports
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenReports}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            Open Reports Handoff →
          </button>
          <button
            type="button"
            onClick={() =>
              exportCsv(
                'ponmalar_orders_history.csv',
                ['Order No', 'Mode', 'Customer', 'Waiter', 'Status', 'KOT', 'Total (INR)'],
                historyOrders.map((o) => [
                  o.orderNo,
                  o.serviceMode,
                  o.customerName,
                  o.waiterName,
                  o.status,
                  o.kotNumber || '',
                  (o.totalPaise / 100).toFixed(2),
                ]),
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={histSearch}
            onChange={(e) => setHistSearch(e.target.value)}
            placeholder="Search order no, invoice, customer..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          />
        </div>
        <select
          value={histCustomerFilter}
          onChange={(e) => setHistCustomerFilter(e.target.value)}
          className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
        >
          <option value="ALL">All Customers (Customer History)</option>
          {activeCustomers.map((c) => (
            <option key={c.partyUid} value={c.partyUid}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={histStatusFilter}
          onChange={(e) => setHistStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
        >
          <option value="ALL">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="SENT_TO_BILLING">Sent to Billing</option>
          <option value="POSTED">Posted</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-4">Order No &amp; Time</th>
                <th className="py-2.5 px-4">Customer &amp; Mode</th>
                <th className="py-2.5 px-4">Server &amp; KOT</th>
                <th className="py-2.5 px-4 text-right">Total</th>
                <th className="py-2.5 px-4">Status / Ref</th>
                <th className="py-2.5 px-4 text-right">Trace &amp; Handoffs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {historyOrders.map((o) => (
                <tr key={o.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-2.5 px-4 font-mono font-semibold">
                    {o.orderNo}
                    <div className="text-[10px] font-sans font-normal text-slate-400">
                      {formatDateTime(o.createdAtMs)}
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{o.customerName}</div>
                    <div className="text-[11px] text-slate-400">{o.serviceMode.replace('_', ' ')}</div>
                  </td>
                  <td className="py-2.5 px-4">
                    <div>{o.waiterName}</div>
                    <div className="text-[11px] font-mono text-slate-400">{o.kotNumber || '—'}</div>
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                    {formatRupeesFromPaise(o.totalPaise)}
                  </td>
                  <td className="py-2.5 px-4 font-semibold">
                    <span
                      className={
                        o.status === 'POSTED'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : o.status === 'CANCELLED'
                            ? 'text-rose-600'
                            : 'text-blue-700 dark:text-blue-400'
                      }
                    >
                      {o.status.replace('_', ' ')}
                    </span>
                    {(o.linkedBillNo || o.linkedHoldCode) && (
                      <div className="text-[10px] font-mono text-slate-400">
                        {o.linkedBillNo || o.linkedHoldCode}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => setTimelineOrder(o)}
                      className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                    >
                      Timeline
                    </button>
                    {o.linkedBillNo && (
                      <button
                        type="button"
                        onClick={() => onOpenReturnsForBill(o.linkedBillNo!)}
                        className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 hover:underline font-medium"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Returns
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'new_live' && renderNewLive()}
      {activeTab === 'tables_kitchen' && renderTablesKitchen()}
      {activeTab === 'history' && renderHistory()}

      {/* MODAL: TRANSFER TABLE */}
      {transferOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setTransferOrder(null)}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-4 text-xs">
            <h3 className="text-sm font-semibold">Transfer Table · {transferOrder.orderNo}</h3>
            <select
              value={transferTargetTable}
              onChange={(e) => setTransferTargetTable(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              <option value="">Unassign Table (Convert to Takeaway)</option>
              {freeActiveTables.map((t) => (
                <option key={t.uid} value={t.uid}>
                  {t.code} · {t.name} ({t.zone})
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTransferOrder(null)} className="px-3 py-1.5">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handlers.transferOrderTable(transferOrder.uid, transferTargetTable || null);
                  setTransferOrder(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
              >
                Confirm Transfer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MERGE ORDERS */}
      {mergeSource && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setMergeSource(null)}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-4 text-xs">
            <h3 className="text-sm font-semibold">Merge {mergeSource.orderNo} Into Target</h3>
            <select
              value={mergeTargetUid}
              onChange={(e) => setMergeTargetUid(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              {metrics.openOrders
                .filter((o) => o.uid !== mergeSource.uid)
                .map((o) => (
                  <option key={o.uid} value={o.uid}>
                    {o.orderNo} · {o.customerName} ({helpers.tableLabel(o.tableUid)})
                  </option>
                ))}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setMergeSource(null)} className="px-3 py-1.5">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handlers.mergeOrders(mergeSource.uid, mergeTargetUid);
                  setMergeSource(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
              >
                Merge Orders
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CANCEL OPEN ORDER */}
      {cancelOrderModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setCancelOrderModal(null)}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-rose-700 dark:text-rose-400">
              Cancel Open Order · {cancelOrderModal.orderNo}
            </h3>
            <p className="text-slate-500">
              Actor Role: <strong>{role}</strong> · Pre-billing cancellation reason is logged in order audit trail.
            </p>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setCancelOrderModal(null)} className="px-3 py-1.5">
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  handlers.cancelOpenOrder(cancelOrderModal.uid, cancelReason);
                  setCancelOrderModal(null);
                }}
                className="px-4 py-1.5 rounded-lg bg-rose-700 text-white font-semibold"
              >
                Cancel Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: LIFECYCLE TIMELINE */}
      {timelineOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setTimelineOrder(null)}
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Order Lifecycle Timeline · {timelineOrder.orderNo}
              </h3>
              <button type="button" onClick={() => setTimelineOrder(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 border-l-2 border-slate-200 dark:border-slate-700 pl-3.5">
              {timelineOrder.timeline.map((ev) => (
                <div key={ev.uid}>
                  <div className="font-medium text-slate-900 dark:text-slate-100">{ev.label}</div>
                  <div className="text-[11px] text-slate-400">
                    {ev.actor} · {formatDateTime(ev.atMs)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD DINING TABLE */}
      {tableModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setTableModalOpen(false)}
        >
          <form
            onSubmit={handleCreateTable}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-semibold">Create Dining Table</h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={tblCode}
                onChange={(e) => setTblCode(e.target.value)}
                placeholder="Code (e.g. T-09)"
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
              <input
                type="number"
                min={1}
                value={tblCapacity}
                onChange={(e) => setTblCapacity(e.target.value)}
                placeholder="Seats"
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <input
              type="text"
              required
              value={tblName}
              onChange={(e) => setTblName(e.target.value)}
              placeholder="Table Name (e.g. Balcony High Top)"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
            <select
              value={tblZone}
              onChange={(e) => setTblZone(e.target.value as DiningTable['zone'])}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              <option value="Main Café">Main Café</option>
              <option value="Garden Terrace">Garden Terrace</option>
              <option value="VIP Family">VIP Family</option>
            </select>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={tblQr} onChange={(e) => setTblQr(e.target.checked)} />
              <span>Enroll branch-bound Table QR code</span>
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setTableModalOpen(false)} className="px-3 py-1.5">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
              >
                Save Table
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NEW TABLE RESERVATION */}
      {rsvModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setRsvModalOpen(false)}
        >
          <form
            onSubmit={handleCreateReservation}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-semibold">Book Dining Table</h3>
            <select
              value={rsvTableUid}
              onChange={(e) => setRsvTableUid(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            >
              {state.tables
                .filter((t) => t.isActive)
                .map((t) => (
                  <option key={t.uid} value={t.uid}>
                    {t.code} · {t.name} ({t.capacity} seats)
                  </option>
                ))}
            </select>
            <input
              type="text"
              required
              value={rsvGuestName}
              onChange={(e) => setRsvGuestName(e.target.value)}
              placeholder="Guest Name"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={rsvGuestPhone}
                onChange={(e) => setRsvGuestPhone(e.target.value)}
                placeholder="Phone"
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
              <input
                type="number"
                min={1}
                value={rsvPartySize}
                onChange={(e) => setRsvPartySize(e.target.value)}
                placeholder="Party Size"
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <input
              type="text"
              value={rsvSlot}
              onChange={(e) => setRsvSlot(e.target.value)}
              placeholder="Slot (e.g. Today · 8:00 PM)"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="text"
              value={rsvNote}
              onChange={(e) => setRsvNote(e.target.value)}
              placeholder="Special occasion note"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setRsvModalOpen(false)} className="px-3 py-1.5">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
              >
                Confirm Booking
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
