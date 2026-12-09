import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActorRole, CustomerProfile, ToastNotice } from '../types/customers';
import { InventoryProduct } from '../types/inventory';
import {
  DiningTable,
  KitchenStation,
  KotStage,
  NewLiveSection,
  OrderLineItem,
  OrderRecord,
  OrderServiceMode,
  OrdersSubModuleId,
  ReservationStatus,
  TableReservation,
  TablesKitchenSection,
} from '../types/orders';
import { SaleLineItem } from '../types/sales';
import {
  BRANCH_WAITERS,
  INITIAL_ORDERS,
  INITIAL_RESERVATIONS,
  INITIAL_TABLES,
} from '../data/mockOrders';

const ORDERS_STORAGE_KEY = 'kallah_pos_orders_desktop_v1';

interface PersistedOrdersState {
  tables: DiningTable[];
  reservations: TableReservation[];
  orders: OrderRecord[];
}

function loadInitialOrders(): PersistedOrdersState {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedOrdersState>;
      if (Array.isArray(parsed.orders) && parsed.orders.length > 0) {
        return {
          tables: parsed.tables || INITIAL_TABLES,
          reservations: parsed.reservations || INITIAL_RESERVATIONS,
          orders: parsed.orders,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    tables: INITIAL_TABLES,
    reservations: INITIAL_RESERVATIONS,
    orders: INITIAL_ORDERS,
  };
}

function calcOrderTotals(items: OrderLineItem[]) {
  const subtotalPaise = items.reduce((s, it) => s + it.unitPricePaise * it.qty, 0);
  const taxPaise = Math.round(
    items.reduce((s, it) => s + it.unitPricePaise * it.qty * (it.gstPct / 100), 0),
  );
  return { subtotalPaise, taxPaise, totalPaise: subtotalPaise + taxPaise };
}

export interface SendToBillingHandoffCallback {
  (payload: {
    orderNo: string;
    label: string;
    customerUid: string | null;
    customerName: string;
    items: SaleLineItem[];
    note: string;
  }): string; // returns created holdCode
}

export function useOrdersModule(
  actorName: string,
  role: ActorRole,
  customers: CustomerProfile[],
  products: InventoryProduct[],
  onSendToSalesHold: SendToBillingHandoffCallback,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedOrdersState>(loadInitialOrders);
  const [activeTab, setActiveTab] = useState<OrdersSubModuleId>('overview');
  const [newLiveSection, setNewLiveSection] = useState<NewLiveSection>('live');
  const [tablesKitchenSection, setTablesKitchenSection] =
    useState<TablesKitchenSection>('tables');

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const openOrders = useMemo(
    () => state.orders.filter((o) => o.status === 'OPEN'),
    [state.orders],
  );

  const occupiedTableUids = useMemo(() => {
    const set = new Set<string>();
    openOrders.forEach((o) => {
      if (o.tableUid) set.add(o.tableUid);
    });
    return set;
  }, [openOrders]);

  const delayedOrders = useMemo(
    () => openOrders.filter((o) => Date.now() - o.createdAtMs > 20 * 60_000 && o.kotStage !== 'READY'),
    [openOrders],
  );

  const stageCounts = useMemo(
    () => ({
      QUEUED: openOrders.filter((o) => o.kotStage === 'QUEUED').length,
      PREPARING: openOrders.filter((o) => o.kotStage === 'PREPARING').length,
      READY: openOrders.filter((o) => o.kotStage === 'READY').length,
    }),
    [openOrders],
  );

  const modeMix = useMemo(
    () => ({
      DINE_IN: openOrders.filter((o) => o.serviceMode === 'DINE_IN').length,
      TAKEAWAY: openOrders.filter((o) => o.serviceMode === 'TAKEAWAY').length,
      DELIVERY: openOrders.filter((o) => o.serviceMode === 'DELIVERY').length,
    }),
    [openOrders],
  );

  const tableLabel = useCallback(
    (tableUid: string | null) => {
      if (!tableUid) return 'No Table';
      const t = state.tables.find((x) => x.uid === tableUid);
      return t ? `${t.code} · ${t.name}` : 'Table';
    },
    [state.tables],
  );

  // ── 1. Save New or Edited OPEN Order ───────────────────────────────────
  const saveOrder = useCallback(
    (payload: {
      existingUid?: string;
      serviceMode: OrderServiceMode;
      tableUid: string | null;
      customerUid: string | null;
      deliveryAddress?: string;
      waiterName: string;
      items: OrderLineItem[];
      note: string;
      isRush: boolean;
    }) => {
      if (payload.items.length === 0) {
        pushToast('Add at least one menu item to save the order.', 'warning');
        return;
      }
      if (payload.serviceMode === 'DINE_IN' && !payload.tableUid) {
        pushToast('Select an available dining table for Dine-In orders.', 'warning');
        return;
      }

      const customer = payload.customerUid
        ? customers.find((c) => c.partyUid === payload.customerUid) || null
        : null;
      const totals = calcOrderTotals(payload.items);

      if (payload.existingUid) {
        setState((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.uid === payload.existingUid
              ? {
                  ...o,
                  serviceMode: payload.serviceMode,
                  tableUid: payload.serviceMode === 'DINE_IN' ? payload.tableUid : null,
                  customerUid: customer ? customer.partyUid : null,
                  customerName: customer ? customer.name : 'Walk-in Counter Guest',
                  customerPhone: customer ? customer.phone : '',
                  deliveryAddress: payload.deliveryAddress?.trim() || undefined,
                  waiterName: payload.waiterName || BRANCH_WAITERS[0],
                  items: payload.items,
                  ...totals,
                  isRush: payload.isRush,
                  note: payload.note.trim(),
                  updatedAtMs: Date.now(),
                  timeline: [
                    ...o.timeline,
                    {
                      uid: `tl-${Date.now()}`,
                      label: `Order amended (${payload.items.length} lines)`,
                      actor: actorName,
                      atMs: Date.now(),
                    },
                  ],
                }
              : o,
          ),
        }));
        pushToast('Running order updated.');
        return;
      }

      const orderNo = `ORD-2026-${316 + state.orders.length}`;
      const created: OrderRecord = {
        uid: `ord-${Date.now()}`,
        orderNo,
        serviceMode: payload.serviceMode,
        tableUid: payload.serviceMode === 'DINE_IN' ? payload.tableUid : null,
        customerUid: customer ? customer.partyUid : null,
        customerName: customer ? customer.name : 'Walk-in Counter Guest',
        customerPhone: customer ? customer.phone : '',
        deliveryAddress: payload.deliveryAddress?.trim() || undefined,
        waiterName: payload.waiterName || BRANCH_WAITERS[0],
        items: payload.items,
        ...totals,
        status: 'OPEN',
        kotVersion: 1,
        kotNumber: `KOT-${316 + state.orders.length}-v1`,
        kotStage: 'QUEUED',
        isRush: payload.isRush,
        prepHold: false,
        note: payload.note.trim(),
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
        timeline: [
          {
            uid: `tl-${Date.now()}`,
            label: `${payload.serviceMode.replace('_', ' ')} order opened (${
              payload.tableUid ? tableLabel(payload.tableUid) : 'Counter'
            })`,
            actor: actorName,
            atMs: Date.now(),
          },
        ],
      };

      setState((prev) => ({ ...prev, orders: [created, ...prev.orders] }));
      setNewLiveSection('live');
      pushToast(`Order ${orderNo} opened & queued in Kitchen KOT.`);
    },
    [actorName, customers, pushToast, state.orders.length, tableLabel],
  );

  // ── 2. Kitchen / KOT Generation & Stage Progression ────────────────────
  const generateKot = useCallback(
    (orderUid: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => {
          if (o.uid !== orderUid) return o;
          const nextVer = o.kotVersion + 1;
          const kotNo = `KOT-${o.orderNo.slice(-3)}-v${nextVer}`;
          return {
            ...o,
            kotVersion: nextVer,
            kotNumber: kotNo,
            updatedAtMs: Date.now(),
            timeline: [
              ...o.timeline,
              {
                uid: `tl-${Date.now()}`,
                label: `Dispatched versioned ticket ${kotNo} to kitchen stations`,
                actor: actorName,
                atMs: Date.now(),
              },
            ],
          };
        }),
      }));
      pushToast('Versioned Kitchen Order Ticket (KOT) dispatched.');
    },
    [actorName, pushToast],
  );

  const updateKotStage = useCallback(
    (orderUid: string, nextStage: KotStage) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.uid === orderUid
            ? {
                ...o,
                kotStage: nextStage,
                updatedAtMs: Date.now(),
                timeline: [
                  ...o.timeline,
                  {
                    uid: `tl-${Date.now()}`,
                    label: `Kitchen status moved to ${nextStage}`,
                    actor: actorName,
                    atMs: Date.now(),
                  },
                ],
              }
            : o,
        ),
      }));
      pushToast(`KOT status updated to ${nextStage}.`, 'info');
    },
    [actorName, pushToast],
  );

  const toggleRushOrHold = useCallback(
    (orderUid: string, field: 'isRush' | 'prepHold') => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => {
          if (o.uid !== orderUid) return o;
          const nextVal = !o[field];
          return {
            ...o,
            [field]: nextVal,
            updatedAtMs: Date.now(),
            timeline: [
              ...o.timeline,
              {
                uid: `tl-${Date.now()}`,
                label:
                  field === 'isRush'
                    ? nextVal
                      ? 'Marked RUSH priority'
                      : 'Cleared rush priority'
                    : nextVal
                      ? 'Placed preparation ON HOLD'
                      : 'Resumed kitchen preparation',
                actor: actorName,
                atMs: Date.now(),
              },
            ],
          };
        }),
      }));
    },
    [actorName],
  );

  // ── 3. Order Management (Transfer Table, Merge, Waiter, Cancel) ────────
  const transferOrderTable = useCallback(
    (orderUid: string, targetTableUid: string | null) => {
      if (targetTableUid && occupiedTableUids.has(targetTableUid)) {
        pushToast('Target table is currently occupied. Choose a free table or Merge orders.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.uid === orderUid
            ? {
                ...o,
                tableUid: targetTableUid,
                serviceMode: targetTableUid ? 'DINE_IN' : 'TAKEAWAY',
                updatedAtMs: Date.now(),
                timeline: [
                  ...o.timeline,
                  {
                    uid: `tl-${Date.now()}`,
                    label: targetTableUid
                      ? `Transferred to ${tableLabel(targetTableUid)}`
                      : 'Unassigned table (converted to Takeaway)',
                    actor: actorName,
                    atMs: Date.now(),
                  },
                ],
              }
            : o,
        ),
      }));
      pushToast('Order table assignment updated.');
    },
    [actorName, occupiedTableUids, pushToast, tableLabel],
  );

  const mergeOrders = useCallback(
    (sourceUid: string, targetUid: string) => {
      if (sourceUid === targetUid) return;
      const src = state.orders.find((o) => o.uid === sourceUid && o.status === 'OPEN');
      const tgt = state.orders.find((o) => o.uid === targetUid && o.status === 'OPEN');
      if (!src || !tgt) return;

      const mergedItems = [...tgt.items, ...src.items];
      const totals = calcOrderTotals(mergedItems);

      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => {
          if (o.uid === targetUid) {
            return {
              ...o,
              items: mergedItems,
              ...totals,
              updatedAtMs: Date.now(),
              timeline: [
                ...o.timeline,
                {
                  uid: `tl-${Date.now()}`,
                  label: `Merged ${src.orderNo} (${src.items.length} items) into this order`,
                  actor: actorName,
                  atMs: Date.now(),
                },
              ],
            };
          }
          if (o.uid === sourceUid) {
            return {
              ...o,
              status: 'CANCELLED',
              tableUid: null,
              cancelReason: `Merged into ${tgt.orderNo}`,
              updatedAtMs: Date.now(),
              timeline: [
                ...o.timeline,
                {
                  uid: `tl-${Date.now()}`,
                  label: `Merged into ${tgt.orderNo} and freed table`,
                  actor: actorName,
                  atMs: Date.now(),
                },
              ],
            };
          }
          return o;
        }),
      }));
      pushToast(`Merged ${src.orderNo} into ${tgt.orderNo}.`);
    },
    [actorName, pushToast, state.orders],
  );

  const assignWaiter = useCallback(
    (orderUid: string, waiterName: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.uid === orderUid
            ? {
                ...o,
                waiterName,
                updatedAtMs: Date.now(),
                timeline: [
                  ...o.timeline,
                  {
                    uid: `tl-${Date.now()}`,
                    label: `Assigned server: ${waiterName}`,
                    actor: actorName,
                    atMs: Date.now(),
                  },
                ],
              }
            : o,
        ),
      }));
      pushToast(`Assigned ${waiterName} to order.`, 'info');
    },
    [actorName, pushToast],
  );

  const cancelOpenOrder = useCallback(
    (orderUid: string, reason: string) => {
      if (role !== 'SUPERVISOR' && !reason.trim()) {
        pushToast('Provide a cancellation reason before cancelling an order.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.uid === orderUid
            ? {
                ...o,
                status: 'CANCELLED',
                tableUid: null,
                cancelReason: reason.trim() || 'Cancelled before billing',
                updatedAtMs: Date.now(),
                timeline: [
                  ...o.timeline,
                  {
                    uid: `tl-${Date.now()}`,
                    label: `Order cancelled (${reason.trim() || 'Supervisor void'})`,
                    actor: actorName,
                    atMs: Date.now(),
                  },
                ],
              }
            : o,
        ),
      }));
      pushToast('Open order cancelled & dining table released.', 'warning');
    },
    [actorName, pushToast, role],
  );

  // ── 4. Send to Billing Handoff (Creates real Held Bill in Sales!) ──────
  const sendOrderToBilling = useCallback(
    (orderUid: string) => {
      const ord = state.orders.find((o) => o.uid === orderUid && o.status === 'OPEN');
      if (!ord) return;

      const saleItems: SaleLineItem[] = ord.items.map((it) => ({
        productUid: it.productUid,
        sku: it.sku,
        name: it.name,
        unitCode: it.unitCode,
        qty: it.qty,
        unitPricePaise: it.unitPricePaise,
        gstPct: it.gstPct,
        lineTotalPaise: it.qty * it.unitPricePaise,
      }));

      const holdCode = onSendToSalesHold({
        orderNo: ord.orderNo,
        label: `${ord.orderNo} · ${ord.tableUid ? tableLabel(ord.tableUid) : ord.serviceMode}`,
        customerUid: ord.customerUid,
        customerName: ord.customerName,
        items: saleItems,
        note: `From Orders (${ord.orderNo}, Server: ${ord.waiterName})`,
      });

      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.uid === orderUid
            ? {
                ...o,
                status: 'SENT_TO_BILLING',
                tableUid: null,
                kotStage: 'SERVED',
                linkedHoldCode: holdCode,
                updatedAtMs: Date.now(),
                timeline: [
                  ...o.timeline,
                  {
                    uid: `tl-${Date.now()}`,
                    label: `Sent to Sales & Billing as held draft ${holdCode}`,
                    actor: actorName,
                    atMs: Date.now(),
                  },
                ],
              }
            : o,
        ),
      }));
    },
    [actorName, onSendToSalesHold, state.orders, tableLabel],
  );

  // ── 5. Table Master & Reservations ─────────────────────────────────────
  const saveTable = useCallback(
    (payload: {
      uid?: string;
      code: string;
      name: string;
      zone: DiningTable['zone'];
      capacity: number;
      qrEnrolled: boolean;
    }) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to create or modify dining tables.', 'warning');
        return;
      }
      if (payload.uid) {
        setState((prev) => ({
          ...prev,
          tables: prev.tables.map((t) =>
            t.uid === payload.uid ? { ...t, ...payload } : t,
          ),
        }));
        pushToast(`Table ${payload.code} updated.`);
      } else {
        const created: DiningTable = {
          uid: `tbl-${Date.now()}`,
          code: payload.code.trim().toUpperCase(),
          name: payload.name.trim(),
          zone: payload.zone,
          capacity: Math.max(1, payload.capacity),
          isActive: true,
          qrEnrolled: payload.qrEnrolled,
        };
        setState((prev) => ({ ...prev, tables: [...prev.tables, created] }));
        pushToast(`Added dining table ${created.code} (${created.zone}).`);
      }
    },
    [pushToast, role],
  );

  const toggleTableActive = useCallback(
    (tableUid: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to activate/deactivate tables.', 'warning');
        return;
      }
      if (occupiedTableUids.has(tableUid)) {
        pushToast('Cannot deactivate a table with a running open order.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        tables: prev.tables.map((t) =>
          t.uid === tableUid ? { ...t, isActive: !t.isActive } : t,
        ),
      }));
      pushToast('Dining table availability toggled.', 'info');
    },
    [occupiedTableUids, pushToast, role],
  );

  const createReservation = useCallback(
    (payload: {
      tableUid: string;
      guestName: string;
      guestPhone: string;
      partySize: number;
      slotLabel: string;
      note: string;
    }) => {
      const bookingCode = `BK-${403 + state.reservations.length}`;
      const rec: TableReservation = {
        uid: `rsv-${Date.now()}`,
        bookingCode,
        ...payload,
        status: 'CONFIRMED',
        createdAtMs: Date.now(),
      };
      setState((prev) => ({ ...prev, reservations: [rec, ...prev.reservations] }));
      pushToast(`Table reservation ${bookingCode} confirmed for ${payload.guestName}.`);
    },
    [pushToast, state.reservations.length],
  );

  const updateReservationStatus = useCallback(
    (uid: string, nextStatus: ReservationStatus) => {
      setState((prev) => ({
        ...prev,
        reservations: prev.reservations.map((r) =>
          r.uid === uid ? { ...r, status: nextStatus } : r,
        ),
      }));
      pushToast(`Reservation marked ${nextStatus}.`, 'info');
    },
    [pushToast],
  );

  const resetOrdersDemo = useCallback(() => {
    try {
      localStorage.removeItem(ORDERS_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      tables: INITIAL_TABLES,
      reservations: INITIAL_RESERVATIONS,
      orders: INITIAL_ORDERS,
    });
  }, []);

  // Helper to determine kitchen station from product category
  const stationForProduct = useCallback((prod: InventoryProduct): KitchenStation => {
    if (prod.categoryUid === 'cat-cakes') return 'CAKE_STUDIO';
    if (prod.categoryUid === 'cat-savouries') return 'HOT_COUNTER';
    if (prod.categoryUid === 'cat-beverages') return 'BEVERAGE_BAR';
    return 'BAKERY_OVEN';
  }, []);

  return {
    state,
    activeTab,
    setActiveTab,
    newLiveSection,
    setNewLiveSection,
    tablesKitchenSection,
    setTablesKitchenSection,
    metrics: {
      openOrders,
      openOrdersCount: openOrders.length,
      provisionalValuePaise: openOrders.reduce((s, o) => s + o.totalPaise, 0),
      occupiedTableUids,
      occupiedCount: occupiedTableUids.size,
      activeTablesCount: state.tables.filter((t) => t.isActive).length,
      delayedOrders,
      stageCounts,
      modeMix,
      confirmedReservationsCount: state.reservations.filter((r) => r.status === 'CONFIRMED').length,
    },
    helpers: {
      tableLabel,
      stationForProduct,
    },
    handlers: {
      saveOrder,
      generateKot,
      updateKotStage,
      toggleRushOrHold,
      transferOrderTable,
      mergeOrders,
      assignWaiter,
      cancelOpenOrder,
      sendOrderToBilling,
      saveTable,
      toggleTableActive,
      createReservation,
      updateReservationStatus,
      resetOrdersDemo,
    },
  };
}
