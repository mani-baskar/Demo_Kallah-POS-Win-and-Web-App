import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActorRole, ToastNotice } from '../types/customers';
import { InventoryProduct, StockMovementKind } from '../types/inventory';
import { SupplierProfile } from '../types/suppliers';
import {
  GoodsReceiptNote,
  PlanningOrdersSection,
  PurchaseApprovalAudit,
  PurchaseInvoice,
  PurchaseOrder,
  PurchaseRequest,
  PurchaseSubModuleId,
  ReceivingInvoicesSection,
} from '../types/purchase';
import {
  INITIAL_GRNS,
  INITIAL_PURCHASE_AUDITS,
  INITIAL_PURCHASE_INVOICES,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_PURCHASE_REQUESTS,
} from '../data/mockPurchase';

const PURCHASE_STORAGE_KEY = 'kallah_pos_purchase_desktop_v1';

interface PersistedPurchaseState {
  requests: PurchaseRequest[];
  orders: PurchaseOrder[];
  grns: GoodsReceiptNote[];
  invoices: PurchaseInvoice[];
  audits: PurchaseApprovalAudit[];
}

function loadInitialPurchase(): PersistedPurchaseState {
  try {
    const raw = localStorage.getItem(PURCHASE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedPurchaseState>;
      if (Array.isArray(parsed.orders) && parsed.orders.length > 0) {
        return {
          requests: parsed.requests || INITIAL_PURCHASE_REQUESTS,
          orders: parsed.orders,
          grns: parsed.grns || INITIAL_GRNS,
          invoices: parsed.invoices || INITIAL_PURCHASE_INVOICES,
          audits: parsed.audits || INITIAL_PURCHASE_AUDITS,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    requests: INITIAL_PURCHASE_REQUESTS,
    orders: INITIAL_PURCHASE_ORDERS,
    grns: INITIAL_GRNS,
    invoices: INITIAL_PURCHASE_INVOICES,
    audits: INITIAL_PURCHASE_AUDITS,
  };
}

export interface PurchaseStockPostCallback {
  (payload: {
    idempotencyKey: string;
    documentNo: string;
    sourceModule: string;
    kind: StockMovementKind;
    productUid: string;
    qtyDelta: number;
    note: string;
  }): boolean;
}

export function usePurchaseModule(
  actorName: string,
  role: ActorRole,
  suppliers: SupplierProfile[],
  products: InventoryProduct[],
  onPostStockMovement: PurchaseStockPostCallback,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedPurchaseState>(loadInitialPurchase);
  const [activeTab, setActiveTab] = useState<PurchaseSubModuleId>('overview');
  const [planningSection, setPlanningSection] = useState<PlanningOrdersSection>('planning');
  const [receivingSection, setReceivingSection] =
    useState<ReceivingInvoicesSection>('receipts');

  useEffect(() => {
    try {
      localStorage.setItem(PURCHASE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const appendAudit = (
    prev: PurchaseApprovalAudit[],
    docType: PurchaseApprovalAudit['docType'],
    docNo: string,
    decision: PurchaseApprovalAudit['decision'],
    note: string,
  ): PurchaseApprovalAudit[] => [
    {
      uid: `paud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      docType,
      docNo,
      decision,
      actorName,
      note,
      atMs: Date.now(),
    },
    ...prev,
  ];

  // ── 1. Purchase Planning (PR Create & Review) ──────────────────────────
  const createPurchaseRequest = useCallback(
    (payload: {
      productUid: string;
      requestedQty: number;
      supplierUid: string;
      reason: string;
    }) => {
      const prod = products.find((p) => p.uid === payload.productUid);
      const sup = suppliers.find((s) => s.partyUid === payload.supplierUid);
      if (!prod || !sup) return;
      const prNo = `PR-2026-${115 + state.requests.length}`;
      const created: PurchaseRequest = {
        uid: `pr-${Date.now()}`,
        prNo,
        productUid: prod.uid,
        productName: prod.name,
        sku: prod.sku,
        requestedQty: Math.max(1, payload.requestedQty),
        unitCode: prod.unitCode,
        preferredSupplierUid: sup.partyUid,
        preferredSupplierName: sup.name,
        estimatedUnitCostPaise: prod.costPricePaise,
        reason: payload.reason.trim() || 'Branch replenishment requirement',
        status: 'PENDING',
        requestedBy: actorName,
        requestedAtMs: Date.now(),
      };
      setState((prev) => ({ ...prev, requests: [created, ...prev.requests] }));
      pushToast(`Purchase Request ${prNo} created for ${prod.name}.`);
    },
    [actorName, products, pushToast, state.requests.length, suppliers],
  );

  const reviewPurchaseRequest = useCallback(
    (prUid: string, approve: boolean, note: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to approve or reject purchase requests.', 'warning');
        return;
      }
      const target = state.requests.find((r) => r.uid === prUid);
      if (!target) return;
      setState((prev) => ({
        ...prev,
        requests: prev.requests.map((r) =>
          r.uid === prUid
            ? {
                ...r,
                status: approve ? 'APPROVED' : 'REJECTED',
                reviewedBy: actorName,
                reviewedAtMs: Date.now(),
                reviewNote: note.trim() || (approve ? 'Approved for PO' : 'Deferred'),
              }
            : r,
        ),
        audits: appendAudit(
          prev.audits,
          'PR',
          target.prNo,
          approve ? 'APPROVED' : 'REJECTED',
          note.trim() || (approve ? 'Approved PR' : 'Rejected PR'),
        ),
      }));
      pushToast(
        `${target.prNo} ${approve ? 'approved' : 'rejected'}.`,
        approve ? 'success' : 'info',
      );
    },
    [actorName, pushToast, role, state.requests],
  );

  // ── 2. Purchase Orders (Create, Convert from PR, Amend / Cancel) ───────
  const createPurchaseOrder = useCallback(
    (payload: {
      supplierUid: string;
      productUid: string;
      qty: number;
      unitCostRupees: number;
      expectedDateLabel: string;
      sourcePrUid?: string;
    }) => {
      const sup = suppliers.find((s) => s.partyUid === payload.supplierUid);
      const prod = products.find((p) => p.uid === payload.productUid);
      if (!sup || !prod) return;
      const qty = Math.max(1, payload.qty);
      const unitCostPaise = Math.max(100, Math.round(payload.unitCostRupees * 100));
      const subtotalPaise = qty * unitCostPaise;
      const taxPaise = Math.round(subtotalPaise * (prod.gstPct / 100));
      const poNo = `PO-2026-${510 + state.orders.length}`;
      const sourcePr = payload.sourcePrUid
        ? state.requests.find((r) => r.uid === payload.sourcePrUid)
        : undefined;

      const created: PurchaseOrder = {
        uid: `pord-${Date.now()}`,
        poNo,
        supplierUid: sup.partyUid,
        supplierName: sup.name,
        lines: [
          {
            productUid: prod.uid,
            sku: prod.sku,
            name: prod.name,
            unitCode: prod.unitCode,
            orderedQty: qty,
            receivedQty: 0,
            unitCostPaise,
            gstPct: prod.gstPct,
          },
        ],
        subtotalPaise,
        taxPaise,
        totalPaise: subtotalPaise + taxPaise,
        expectedDateLabel: payload.expectedDateLabel.trim() || 'Tomorrow · 10:00 AM',
        status: 'OPEN',
        sourcePrNo: sourcePr?.prNo,
        createdBy: actorName,
        createdAtMs: Date.now(),
      };

      setState((prev) => ({
        ...prev,
        orders: [created, ...prev.orders],
        requests: sourcePr
          ? prev.requests.map((r) =>
              r.uid === sourcePr.uid
                ? { ...r, status: 'CONVERTED', convertedPoNo: poNo }
                : r,
            )
          : prev.requests,
        audits: appendAudit(
          prev.audits,
          'PO',
          poNo,
          'POSTED',
          `Issued PO to ${sup.name} for ${qty}× ${prod.name}`,
        ),
      }));
      setPlanningSection('orders');
      pushToast(`Purchase Order ${poNo} issued to ${sup.name}.`);
    },
    [actorName, products, pushToast, state.orders.length, state.requests, suppliers],
  );

  const amendOrCancelOrder = useCallback(
    (poUid: string, action: 'AMEND' | 'CANCEL', note: string, amendedQty?: number) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to amend or cancel Purchase Orders.', 'warning');
        return;
      }
      const target = state.orders.find((o) => o.uid === poUid);
      if (!target) return;

      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => {
          if (o.uid !== poUid) return o;
          if (action === 'CANCEL') {
            return { ...o, status: 'CANCELLED', amendmentNote: note };
          }
          const nextLines = o.lines.map((ln, idx) =>
            idx === 0 && amendedQty && amendedQty > 0
              ? { ...ln, orderedQty: amendedQty }
              : ln,
          );
          const subtotalPaise = nextLines.reduce((s, l) => s + l.orderedQty * l.unitCostPaise, 0);
          const taxPaise = Math.round(
            nextLines.reduce((s, l) => s + l.orderedQty * l.unitCostPaise * (l.gstPct / 100), 0),
          );
          return {
            ...o,
            lines: nextLines,
            subtotalPaise,
            taxPaise,
            totalPaise: subtotalPaise + taxPaise,
            status: 'AMENDED',
            amendmentNote: note,
          };
        }),
        audits: appendAudit(
          prev.audits,
          'PO',
          target.poNo,
          action === 'CANCEL' ? 'CANCELLED' : 'AMENDED',
          note || (action === 'CANCEL' ? 'PO Cancelled' : 'PO Quantity Amended'),
        ),
      }));
      pushToast(
        action === 'CANCEL' ? `Cancelled ${target.poNo}.` : `Amended ${target.poNo}.`,
        action === 'CANCEL' ? 'warning' : 'info',
      );
    },
    [actorName, pushToast, role, state.orders],
  );

  // ── 3. Goods Receiving (GRN Create + Approve -> Posts PURCHASE_RECEIPT!) ─
  const createGoodsReceipt = useCallback(
    (payload: {
      poUid: string;
      receivedQty: number;
      batchCode: string;
      dockNote: string;
    }) => {
      const po = state.orders.find((o) => o.uid === payload.poUid);
      if (!po || po.lines.length === 0) return;
      const line = po.lines[0];
      const qty = Math.max(1, payload.receivedQty);
      const grnNo = `GRN-2026-${305 + state.grns.length}`;
      const isPartial = line.receivedQty + qty < line.orderedQty;

      const created: GoodsReceiptNote = {
        uid: `grn-${Date.now()}`,
        grnNo,
        poUid: po.uid,
        poNo: po.poNo,
        supplierName: po.supplierName,
        productUid: line.productUid,
        productName: line.name,
        orderedQty: line.orderedQty,
        receivedQty: qty,
        unitCode: line.unitCode,
        isPartial,
        batchCode: payload.batchCode.trim() || `BATCH-${Date.now().toString().slice(-4)}`,
        dockNote: payload.dockNote.trim() || 'Checked at Anna Nagar receiving dock',
        status: 'PENDING_APPROVAL',
        receivedBy: actorName,
        receivedAtMs: Date.now(),
      };

      setState((prev) => ({ ...prev, grns: [created, ...prev.grns] }));
      pushToast(
        `Goods Receipt ${grnNo} (${isPartial ? 'Partial' : 'Full'}) staged for approval.`,
      );
    },
    [actorName, pushToast, state.grns.length, state.orders],
  );

  const reviewGoodsReceipt = useCallback(
    (grnUid: string, approve: boolean, note: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to approve or reject Goods Receipts.', 'warning');
        return;
      }
      const grn = state.grns.find((g) => g.uid === grnUid && g.status === 'PENDING_APPROVAL');
      if (!grn) return;

      if (approve) {
        onPostStockMovement({
          idempotencyKey: `grn-${grn.grnNo}-${grn.productUid}`,
          documentNo: grn.grnNo,
          sourceModule: 'Purchase (GRN)',
          kind: 'PURCHASE_RECEIPT',
          productUid: grn.productUid,
          qtyDelta: grn.receivedQty,
          note: `Approved ${grn.grnNo} against ${grn.poNo} (${grn.supplierName})`,
        });
      }

      setState((prev) => ({
        ...prev,
        grns: prev.grns.map((g) =>
          g.uid === grnUid
            ? {
                ...g,
                status: approve ? 'APPROVED' : 'REJECTED',
                reviewedBy: actorName,
                reviewedAtMs: Date.now(),
              }
            : g,
        ),
        orders: approve
          ? prev.orders.map((po) => {
              if (po.uid !== grn.poUid) return po;
              const updatedLines = po.lines.map((ln) =>
                ln.productUid === grn.productUid
                  ? { ...ln, receivedQty: ln.receivedQty + grn.receivedQty }
                  : ln,
              );
              const allDone = updatedLines.every((ln) => ln.receivedQty >= ln.orderedQty);
              return {
                ...po,
                lines: updatedLines,
                status: allDone ? 'RECEIVED' : 'PARTIAL_RECEIVED',
              };
            })
          : prev.orders,
        audits: appendAudit(
          prev.audits,
          'GRN',
          grn.grnNo,
          approve ? 'APPROVED' : 'REJECTED',
          approve
            ? `Approved ${grn.receivedQty} ${grn.unitCode} & incremented Inventory stock`
            : note || 'Rejected dock receipt due to quality variance',
        ),
      }));

      pushToast(
        approve
          ? `Approved ${grn.grnNo} — +${grn.receivedQty} ${grn.unitCode} posted to Inventory!`
          : `Rejected Goods Receipt ${grn.grnNo}.`,
        approve ? 'success' : 'warning',
      );
    },
    [actorName, onPostStockMovement, pushToast, role, state.grns],
  );

  // ── 4. Purchase Invoices & Additional Charges (Freight / Handling) ─────
  const captureSupplierInvoice = useCallback(
    (payload: {
      poUid: string;
      supplierBillNo: string;
      goodsSubtotalRupees: number;
      gstTaxRupees: number;
      freightRupees: number;
      handlingRupees: number;
    }) => {
      const po = state.orders.find((o) => o.uid === payload.poUid);
      if (!po) return;
      const goodsSubtotalPaise = Math.round(payload.goodsSubtotalRupees * 100);
      const gstTaxPaise = Math.round(payload.gstTaxRupees * 100);
      const freightChargePaise = Math.round(payload.freightRupees * 100);
      const handlingChargePaise = Math.round(payload.handlingRupees * 100);
      const grandTotalPaise =
        goodsSubtotalPaise + gstTaxPaise + freightChargePaise + handlingChargePaise;

      const variance = Math.abs(grandTotalPaise - po.totalPaise);
      const hasVarianceException = variance > 100; // > ₹1 variance flags 3-way exception
      const invoiceNo = `PINV-2026-${212 + state.invoices.length}`;

      const created: PurchaseInvoice = {
        uid: `pinv-${Date.now()}`,
        invoiceNo,
        supplierBillNo: payload.supplierBillNo.trim() || `VEND-${Date.now().toString().slice(-4)}`,
        poNo: po.poNo,
        supplierUid: po.supplierUid,
        supplierName: po.supplierName,
        goodsSubtotalPaise,
        gstTaxPaise,
        freightChargePaise,
        handlingChargePaise,
        grandTotalPaise,
        poReferenceTotalPaise: po.totalPaise,
        hasVarianceException,
        exceptionReason: hasVarianceException
          ? `Landed total differs from PO (${po.poNo}) by ₹${(variance / 100).toFixed(2)}`
          : undefined,
        status: hasVarianceException ? 'EXCEPTION' : 'DRAFT',
        capturedBy: actorName,
        capturedAtMs: Date.now(),
      };

      setState((prev) => ({ ...prev, invoices: [created, ...prev.invoices] }));
      pushToast(
        hasVarianceException
          ? `Captured ${invoiceNo} with variance exception — Supervisor review required.`
          : `Captured Supplier Invoice ${invoiceNo} (3-way matched).`,
        hasVarianceException ? 'warning' : 'success',
      );
    },
    [actorName, pushToast, state.invoices.length, state.orders],
  );

  const approveAndPostInvoice = useCallback(
    (invoiceUid: string, approve: boolean) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to approve & post supplier invoices.', 'warning');
        return;
      }
      const target = state.invoices.find((i) => i.uid === invoiceUid);
      if (!target) return;
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((i) =>
          i.uid === invoiceUid
            ? {
                ...i,
                status: approve ? 'APPROVED_POSTED' : 'REJECTED',
                approvedBy: actorName,
                approvedAtMs: Date.now(),
              }
            : i,
        ),
        audits: appendAudit(
          prev.audits,
          'INVOICE',
          target.invoiceNo,
          approve ? 'POSTED' : 'REJECTED',
          approve
            ? `Approved & posted supplier bill ${target.supplierBillNo}`
            : `Rejected supplier bill ${target.supplierBillNo}`,
        ),
      }));
      pushToast(
        approve
          ? `Posted Purchase Invoice ${target.invoiceNo} to branch ledger.`
          : `Rejected Purchase Invoice ${target.invoiceNo}.`,
        approve ? 'success' : 'info',
      );
    },
    [actorName, pushToast, role, state.invoices],
  );

  const resetPurchaseDemo = useCallback(() => {
    try {
      localStorage.removeItem(PURCHASE_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      requests: INITIAL_PURCHASE_REQUESTS,
      orders: INITIAL_PURCHASE_ORDERS,
      grns: INITIAL_GRNS,
      invoices: INITIAL_PURCHASE_INVOICES,
      audits: INITIAL_PURCHASE_AUDITS,
    });
  }, []);

  const openOrders = useMemo(
    () =>
      state.orders.filter(
        (o) => o.status === 'OPEN' || o.status === 'PARTIAL_RECEIVED' || o.status === 'AMENDED',
      ),
    [state.orders],
  );

  const pendingPrCount = useMemo(
    () => state.requests.filter((r) => r.status === 'PENDING').length,
    [state.requests],
  );

  const pendingGrnCount = useMemo(
    () => state.grns.filter((g) => g.status === 'PENDING_APPROVAL').length,
    [state.grns],
  );

  const invoiceExceptionsCount = useMemo(
    () => state.invoices.filter((i) => i.status === 'EXCEPTION').length,
    [state.invoices],
  );

  return {
    state,
    activeTab,
    setActiveTab,
    planningSection,
    setPlanningSection,
    receivingSection,
    setReceivingSection,
    metrics: {
      openOrdersCount: openOrders.length,
      openOrdersValuePaise: openOrders.reduce((s, o) => s + o.totalPaise, 0),
      pendingPrCount,
      pendingGrnCount,
      expectedReceiptsCount: openOrders.length,
      invoiceExceptionsCount,
      postedInvoicesPaise: state.invoices
        .filter((i) => i.status === 'APPROVED_POSTED')
        .reduce((s, i) => s + i.grandTotalPaise, 0),
    },
    handlers: {
      createPurchaseRequest,
      reviewPurchaseRequest,
      createPurchaseOrder,
      amendOrCancelOrder,
      createGoodsReceipt,
      reviewGoodsReceipt,
      captureSupplierInvoice,
      approveAndPostInvoice,
      resetPurchaseDemo,
    },
  };
}
