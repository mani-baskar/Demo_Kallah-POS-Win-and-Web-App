import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActorRole, ToastNotice } from '../types/customers';
import { InventoryProduct, StockMovementKind } from '../types/inventory';
import { SalesInvoice } from '../types/sales';
import { SupplierProfile } from '../types/suppliers';
import {
  ApprovalsHistorySection,
  ExchangesDamagedSection,
  ProductExchangeRecord,
  RefundMethod,
  RefundRecord,
  ReturnCase,
  ReturnDecisionAudit,
  ReturnsRefundsSection,
  ReturnsSubModuleId,
  SupplierReturnCase,
} from '../types/returns';
import {
  INITIAL_EXCHANGES,
  INITIAL_REFUNDS,
  INITIAL_RETURN_AUDITS,
  INITIAL_RETURN_CASES,
  INITIAL_SUPPLIER_RETURNS,
} from '../data/mockReturns';
import { formatRupeesFromPaise } from '../utils/formatters';

const RETURNS_STORAGE_KEY = 'kallah_pos_returns_desktop_v1';

interface PersistedReturnsState {
  cases: ReturnCase[];
  refunds: RefundRecord[];
  exchanges: ProductExchangeRecord[];
  supplierReturns: SupplierReturnCase[];
  audits: ReturnDecisionAudit[];
}

function loadInitialReturns(): PersistedReturnsState {
  try {
    const raw = localStorage.getItem(RETURNS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedReturnsState>;
      if (Array.isArray(parsed.cases) && parsed.cases.length > 0) {
        return {
          cases: parsed.cases,
          refunds: parsed.refunds || INITIAL_REFUNDS,
          exchanges: parsed.exchanges || INITIAL_EXCHANGES,
          supplierReturns: parsed.supplierReturns || INITIAL_SUPPLIER_RETURNS,
          audits: parsed.audits || INITIAL_RETURN_AUDITS,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    cases: INITIAL_RETURN_CASES,
    refunds: INITIAL_REFUNDS,
    exchanges: INITIAL_EXCHANGES,
    supplierReturns: INITIAL_SUPPLIER_RETURNS,
    audits: INITIAL_RETURN_AUDITS,
  };
}

export interface ReturnsStockPostCallback {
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

export function useReturnsModule(
  actorName: string,
  role: ActorRole,
  invoices: SalesInvoice[],
  products: InventoryProduct[],
  suppliers: SupplierProfile[],
  onPostStockMovement: ReturnsStockPostCallback,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedReturnsState>(loadInitialReturns);
  const [activeTab, setActiveTab] = useState<ReturnsSubModuleId>('overview');
  const [returnsSection, setReturnsSection] = useState<ReturnsRefundsSection>('intake');
  const [exchangesSection, setExchangesSection] =
    useState<ExchangesDamagedSection>('exchanges');
  const [approvalsSection, setApprovalsSection] =
    useState<ApprovalsHistorySection>('approvals');
  const [prefillBillNo, setPrefillBillNo] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(RETURNS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const appendAudit = (
    prev: ReturnDecisionAudit[],
    caseNo: string,
    action: string,
    note: string,
  ): ReturnDecisionAudit[] => [
    {
      uid: `raud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      caseNo,
      action,
      actorName,
      role,
      note,
      atMs: Date.now(),
    },
    ...prev,
  ];

  // ── 1. Submit Sale Return Request (Original Invoice OR No-Receipt Exception)
  const submitReturnRequest = useCallback(
    (payload: {
      invoiceUid: string | null;
      productUid: string;
      returnedQty: number;
      reason: string;
      conditionNote: string;
      isNoReceiptException: boolean;
    }) => {
      const inv = payload.invoiceUid
        ? invoices.find((i) => i.uid === payload.invoiceUid) || null
        : null;
      const prod = products.find((p) => p.uid === payload.productUid);
      if (!prod) return;

      const invLine = inv?.items.find((it) => it.productUid === payload.productUid);
      const originalQty = invLine ? invLine.qty : payload.returnedQty;
      const qty = Math.max(1, Math.min(payload.returnedQty, originalQty));
      const unitPricePaise = invLine ? invLine.unitPricePaise : prod.sellingPricePaise;
      const gstPct = invLine ? invLine.gstPct : prod.gstPct;

      // Apply original proportional discount if linked to invoice
      const discountRatio =
        inv && inv.subtotalPaise > 0
          ? (inv.subtotalPaise - inv.discountPaise) / inv.subtotalPaise
          : 1;
      const returnValuePaise = Math.round(
        qty * unitPricePaise * discountRatio * (1 + gstPct / 100),
      );

      const returnNo = `RET-2026-${206 + state.cases.length}`;
      const isHighRisk = payload.isNoReceiptException || returnValuePaise > 50000;
      const autoPost = role === 'SUPERVISOR' && !payload.isNoReceiptException;
      const creditNoteNo = autoPost ? `CN-2026-${206 + state.cases.length}` : undefined;

      const created: ReturnCase = {
        uid: `ret-${Date.now()}`,
        returnNo,
        creditNoteNo,
        invoiceUid: inv ? inv.uid : null,
        billNo: inv ? inv.billNo : 'NO-RECEIPT-EXC',
        customerUid: inv?.customerUid || null,
        customerName: inv ? inv.customerName : 'Walk-in (No-Receipt Exception)',
        productUid: prod.uid,
        productName: prod.name,
        sku: prod.sku,
        returnedQty: qty,
        originalQty,
        unitPricePaise,
        gstPct,
        returnValuePaise,
        refundedPaise: 0,
        reason: payload.reason.trim() || 'Customer counter return',
        conditionNote: payload.conditionNote.trim() || 'Pending physical inspection',
        isNoReceiptException: payload.isNoReceiptException,
        isSuspiciousFlag: isHighRisk,
        status: autoPost ? 'POSTED' : 'PENDING_APPROVAL',
        inspectionState: 'PENDING_INSPECTION',
        submittedBy: actorName,
        submittedAtMs: Date.now(),
        reviewedBy: autoPost ? actorName : undefined,
        reviewedAtMs: autoPost ? Date.now() : undefined,
      };

      setState((prev) => ({
        ...prev,
        cases: [created, ...prev.cases],
        audits: appendAudit(
          prev.audits,
          returnNo,
          autoPost ? 'POSTED_CREDIT_NOTE' : 'SUBMITTED_FOR_APPROVAL',
          `${qty}× ${prod.name} (${formatRupeesFromPaise(returnValuePaise)})`,
        ),
      }));

      pushToast(
        autoPost
          ? `Posted Sale Return ${returnNo} & issued Credit Note ${creditNoteNo}.`
          : `Return ${returnNo} staged for Supervisor approval (${
              payload.isNoReceiptException ? 'No-Receipt Exception' : 'Authority Gate'
            }).`,
        autoPost ? 'success' : 'info',
      );
    },
    [actorName, invoices, products, pushToast, role, state.cases.length],
  );

  // ── 2. Approve / Reject Return & Resolve Disputes (Authority Gate) ─────
  const reviewReturnCase = useCallback(
    (caseUid: string, approve: boolean, note: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast(
          'Authority Gate: Supervisor role required to approve/reject return requests or disputes.',
          'warning',
        );
        return;
      }
      const target = state.cases.find((c) => c.uid === caseUid);
      if (!target) return;
      const cnNo = approve ? target.creditNoteNo || `CN-${target.returnNo.slice(4)}` : undefined;

      setState((prev) => ({
        ...prev,
        cases: prev.cases.map((c) =>
          c.uid === caseUid
            ? {
                ...c,
                status: approve ? 'POSTED' : 'REJECTED',
                creditNoteNo: cnNo,
                disputeResolved: c.disputeNote ? true : c.disputeResolved,
                reviewedBy: actorName,
                reviewedAtMs: Date.now(),
              }
            : c,
        ),
        audits: appendAudit(
          prev.audits,
          target.returnNo,
          approve ? 'APPROVED_POSTED' : 'REJECTED',
          note.trim() || (approve ? `Issued ${cnNo}` : 'Rejected by Supervisor'),
        ),
      }));
      pushToast(
        approve
          ? `Approved ${target.returnNo} & issued Credit Note ${cnNo}.`
          : `Rejected return request ${target.returnNo}.`,
        approve ? 'success' : 'info',
      );
    },
    [actorName, pushToast, role, state.cases],
  );

  // ── 3. Process Refund (Cash / UPI / Card / Credit Adjust / Store Credit)
  const processRefund = useCallback(
    (caseUid: string, method: RefundMethod, amountRupees: number, reference: string) => {
      const target = state.cases.find((c) => c.uid === caseUid && c.status === 'POSTED');
      if (!target) {
        pushToast('Only approved/posted returns can be refunded.', 'warning');
        return;
      }
      const remainingCap = Math.max(0, target.returnValuePaise - target.refundedPaise);
      const amountPaise = Math.min(remainingCap, Math.round(amountRupees * 100));
      if (amountPaise <= 0) {
        pushToast('Refund amount exceeds refundable entitlement balance.', 'warning');
        return;
      }

      const isPendingExternal = (method === 'UPI' || method === 'CARD') && !reference.trim();
      const refundNo = `RFD-2026-${110 + state.refunds.length}`;

      const rec: RefundRecord = {
        uid: `ref-${Date.now()}`,
        refundNo,
        returnUid: target.uid,
        returnNo: target.returnNo,
        billNo: target.billNo,
        customerName: target.customerName,
        method,
        amountPaise,
        reference:
          reference.trim() ||
          (method === 'STORE_CREDIT'
            ? `VCHR-${Date.now().toString().slice(-5)}`
            : method === 'CREDIT_ADJUSTMENT'
              ? `CR-ADJ-${target.billNo}`
              : method === 'CASH'
                ? 'TILL-01-OUT'
                : `${method}-PENDING`),
        status: isPendingExternal ? 'PENDING_CONFIRMATION' : 'COMPLETED',
        processedBy: actorName,
        processedAtMs: Date.now(),
        confirmedBy: isPendingExternal ? undefined : actorName,
        confirmedAtMs: isPendingExternal ? undefined : Date.now(),
      };

      setState((prev) => ({
        ...prev,
        refunds: [rec, ...prev.refunds],
        cases: prev.cases.map((c) =>
          c.uid === caseUid ? { ...c, refundedPaise: c.refundedPaise + amountPaise } : c,
        ),
        audits: appendAudit(
          prev.audits,
          target.returnNo,
          `REFUND_${method}`,
          `Disbursed ${formatRupeesFromPaise(amountPaise)} via ${method} (${refundNo})`,
        ),
      }));

      pushToast(
        method === 'STORE_CREDIT'
          ? `Issued Store Credit Voucher ${rec.reference} (${formatRupeesFromPaise(amountPaise)}).`
          : method === 'CREDIT_ADJUSTMENT'
            ? `Adjusted Customer Credit Receivable by ${formatRupeesFromPaise(amountPaise)}.`
            : `Processed ${method} refund ${refundNo} (${formatRupeesFromPaise(amountPaise)}).`,
      );
    },
    [actorName, pushToast, state.cases, state.refunds.length],
  );

  const confirmRefundPayment = useCallback(
    (refundUid: string) => {
      const target = state.refunds.find(
        (r) => r.uid === refundUid && r.status === 'PENDING_CONFIRMATION',
      );
      if (!target) return;
      setState((prev) => ({
        ...prev,
        refunds: prev.refunds.map((r) =>
          r.uid === refundUid
            ? {
                ...r,
                status: 'COMPLETED',
                confirmedBy: actorName,
                confirmedAtMs: Date.now(),
              }
            : r,
        ),
        audits: appendAudit(
          prev.audits,
          target.returnNo,
          'REFUND_CONFIRMED',
          `Confirmed settlement of ${target.refundNo}`,
        ),
      }));
      pushToast(`Confirmed external refund settlement ${target.refundNo}.`);
    },
    [actorName, pushToast, state.refunds],
  );

  // ── 4. Product Exchange (Delta Calculation + Post Linked Replacement) ──
  const postProductExchange = useCallback(
    (payload: {
      sourceBillNo: string;
      customerName: string;
      returnedProductUid: string;
      returnedQty: number;
      replacementProductUid: string;
      replacementQty: number;
      settlementNote: string;
    }) => {
      const retProd = products.find((p) => p.uid === payload.returnedProductUid);
      const repProd = products.find((p) => p.uid === payload.replacementProductUid);
      if (!retProd || !repProd) return;

      const retVal = Math.round(
        payload.returnedQty * retProd.sellingPricePaise * (1 + retProd.gstPct / 100),
      );
      const repVal = Math.round(
        payload.replacementQty * repProd.sellingPricePaise * (1 + repProd.gstPct / 100),
      );
      const delta = repVal - retVal;
      const exchangeNo = `EXC-2026-${42 + state.exchanges.length}`;

      // Post stock movements: SALE_RETURN (+returned) and SALE_POST (-replacement)
      onPostStockMovement({
        idempotencyKey: `exc-in-${exchangeNo}-${retProd.uid}`,
        documentNo: exchangeNo,
        sourceModule: 'Returns (Exchange)',
        kind: 'SALE_RETURN',
        productUid: retProd.uid,
        qtyDelta: payload.returnedQty,
        note: `Exchange return against ${payload.sourceBillNo}`,
      });
      onPostStockMovement({
        idempotencyKey: `exc-out-${exchangeNo}-${repProd.uid}`,
        documentNo: exchangeNo,
        sourceModule: 'Returns (Exchange)',
        kind: 'SALE_POST',
        productUid: repProd.uid,
        qtyDelta: -payload.replacementQty,
        note: `Replacement issue for ${exchangeNo}`,
      });

      const rec: ProductExchangeRecord = {
        uid: `exc-${Date.now()}`,
        exchangeNo,
        sourceBillNo: payload.sourceBillNo || 'COUNTER',
        customerName: payload.customerName || 'Walk-in Counter',
        returnedProductUid: retProd.uid,
        returnedProductName: retProd.name,
        returnedQty: payload.returnedQty,
        returnedValuePaise: retVal,
        replacementProductUid: repProd.uid,
        replacementProductName: repProd.name,
        replacementQty: payload.replacementQty,
        replacementValuePaise: repVal,
        netDeltaPaise: delta,
        settlementNote:
          payload.settlementNote.trim() ||
          (delta >= 0
            ? `Customer paid +${formatRupeesFromPaise(delta)} difference`
            : `Refunded ${formatRupeesFromPaise(Math.abs(delta))} balance`),
        actorName,
        createdAtMs: Date.now(),
      };

      setState((prev) => ({
        ...prev,
        exchanges: [rec, ...prev.exchanges],
        audits: appendAudit(
          prev.audits,
          exchangeNo,
          'EXCHANGE_POSTED',
          `Swapped ${payload.returnedQty}× ${retProd.name} → ${payload.replacementQty}× ${repProd.name}`,
        ),
      }));
      pushToast(`Posted Product Exchange ${exchangeNo} & updated Inventory stock.`);
    },
    [actorName, onPostStockMovement, products, pushToast, state.exchanges.length],
  );

  // ── 5. Physical Inspection (Sellable Restock / Quarantine / Scrap) ─────
  const inspectReturnedItem = useCallback(
    (caseUid: string, disposition: 'RESTOCKED' | 'QUARANTINED' | 'WRITTEN_OFF') => {
      const target = state.cases.find((c) => c.uid === caseUid);
      if (!target) return;
      if (disposition === 'WRITTEN_OFF' && role !== 'SUPERVISOR') {
        pushToast('Supervisor authorization required for damaged stock scrap/write-off.', 'warning');
        return;
      }

      if (disposition === 'RESTOCKED') {
        onPostStockMovement({
          idempotencyKey: `ret-restock-${target.returnNo}-${target.productUid}`,
          documentNo: target.returnNo,
          sourceModule: 'Returns (Restock)',
          kind: 'SALE_RETURN',
          productUid: target.productUid,
          qtyDelta: target.returnedQty,
          note: `Sellable restock approved for ${target.returnNo}`,
        });
      }

      setState((prev) => ({
        ...prev,
        cases: prev.cases.map((c) =>
          c.uid === caseUid ? { ...c, inspectionState: disposition } : c,
        ),
        audits: appendAudit(
          prev.audits,
          target.returnNo,
          `STOCK_${disposition}`,
          disposition === 'RESTOCKED'
            ? `Restocked +${target.returnedQty} units to sellable Inventory`
            : disposition === 'QUARANTINED'
              ? 'Isolated in non-sellable quarantine bin'
              : 'Supervisor authorized damaged write-off',
        ),
      }));
      pushToast(
        disposition === 'RESTOCKED'
          ? `Restocked +${target.returnedQty} units of ${target.productName} into Inventory!`
          : `Marked ${target.returnNo} stock as ${disposition.replace('_', ' ')}.`,
        disposition === 'RESTOCKED' ? 'success' : 'info',
      );
    },
    [actorName, onPostStockMovement, pushToast, role, state.cases],
  );

  // ── 6. Supplier Defect Return Handoff, Dispatch & Credit Note Adjust ───
  const createSupplierReturnHandoff = useCallback(
    (payload: {
      supplierUid: string;
      poNo: string;
      productUid: string;
      qty: number;
      defectReason: string;
    }) => {
      const sup = suppliers.find((s) => s.partyUid === payload.supplierUid);
      const prod = products.find((p) => p.uid === payload.productUid);
      if (!sup || !prod) return;
      const debitNoteNo = `DN-2026-${89 + state.supplierReturns.length}`;
      const qty = Math.max(1, payload.qty);
      const created: SupplierReturnCase = {
        uid: `sret-${Date.now()}`,
        debitNoteNo,
        supplierUid: sup.partyUid,
        supplierName: sup.name,
        poNo: payload.poNo.trim() || 'PO-2026-508',
        productUid: prod.uid,
        productName: prod.name,
        qty,
        unitCode: prod.unitCode,
        claimValuePaise: qty * prod.costPricePaise,
        defectReason: payload.defectReason.trim() || 'Damaged / defective inbound stock',
        status: 'STAGED',
        createdBy: actorName,
        createdAtMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        supplierReturns: [created, ...prev.supplierReturns],
        audits: appendAudit(
          prev.audits,
          debitNoteNo,
          'SUPPLIER_RETURN_STAGED',
          `Escalated ${qty}× ${prod.name} defect to ${sup.name}`,
        ),
      }));
      pushToast(`Created Supplier Defect Return ${debitNoteNo} for ${sup.name}.`);
    },
    [actorName, products, pushToast, state.supplierReturns.length, suppliers],
  );

  const dispatchSupplierReturn = useCallback(
    (uid: string) => {
      const target = state.supplierReturns.find((s) => s.uid === uid && s.status === 'STAGED');
      if (!target) return;

      onPostStockMovement({
        idempotencyKey: `sup-ret-disp-${target.debitNoteNo}-${target.productUid}`,
        documentNo: target.debitNoteNo,
        sourceModule: 'Returns (Vendor Return)',
        kind: 'PURCHASE_RETURN',
        productUid: target.productUid,
        qtyDelta: -target.qty,
        note: `Dispatched defective stock back to ${target.supplierName}`,
      });

      setState((prev) => ({
        ...prev,
        supplierReturns: prev.supplierReturns.map((s) =>
          s.uid === uid ? { ...s, status: 'DISPATCHED', dispatchedAtMs: Date.now() } : s,
        ),
        audits: appendAudit(
          prev.audits,
          target.debitNoteNo,
          'SUPPLIER_RETURN_DISPATCHED',
          `Dispatched -${target.qty} ${target.unitCode} PURCHASE_RETURN from Inventory`,
        ),
      }));
      pushToast(
        `Dispatched ${target.debitNoteNo} & deducted ${target.qty} ${target.unitCode} via PURCHASE_RETURN!`,
      );
    },
    [actorName, onPostStockMovement, pushToast, state.supplierReturns],
  );

  const applySupplierCreditAdjustment = useCallback(
    (uid: string, creditNoteRef: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to apply supplier credit-note adjustments.', 'warning');
        return;
      }
      const target = state.supplierReturns.find((s) => s.uid === uid);
      if (!target) return;
      const ref = creditNoteRef.trim() || `VCN-${Date.now().toString().slice(-5)}`;
      setState((prev) => ({
        ...prev,
        supplierReturns: prev.supplierReturns.map((s) =>
          s.uid === uid
            ? { ...s, status: 'CREDIT_ADJUSTED', supplierCreditNoteRef: ref }
            : s,
        ),
        audits: appendAudit(
          prev.audits,
          target.debitNoteNo,
          'SUPPLIER_CREDIT_ADJUSTED',
          `Applied vendor credit note ${ref} (${formatRupeesFromPaise(target.claimValuePaise)})`,
        ),
      }));
      pushToast(`Applied Supplier Credit Note ${ref} against ${target.poNo}.`);
    },
    [actorName, pushToast, role, state.supplierReturns],
  );

  const resetReturnsDemo = useCallback(() => {
    try {
      localStorage.removeItem(RETURNS_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      cases: INITIAL_RETURN_CASES,
      refunds: INITIAL_REFUNDS,
      exchanges: INITIAL_EXCHANGES,
      supplierReturns: INITIAL_SUPPLIER_RETURNS,
      audits: INITIAL_RETURN_AUDITS,
    });
  }, []);

  const todayStart = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  const metrics = useMemo(() => {
    const todayReturnCount = state.cases.filter((c) => c.submittedAtMs >= todayStart).length;
    const approvedCases = state.cases.filter((c) => c.status === 'POSTED' || c.status === 'APPROVED');
    const approvedReturnValuePaise = approvedCases.reduce((s, c) => s + c.returnValuePaise, 0);
    const outstandingRefundCases = approvedCases.filter(
      (c) => c.returnValuePaise > c.refundedPaise,
    );
    const outstandingRefundPaise = outstandingRefundCases.reduce(
      (s, c) => s + (c.returnValuePaise - c.refundedPaise),
      0,
    );
    const pendingApprovalsCount = state.cases.filter(
      (c) => c.status === 'PENDING_APPROVAL',
    ).length;
    const pendingInspectionCount = state.cases.filter(
      (c) => c.status === 'POSTED' && c.inspectionState === 'PENDING_INSPECTION',
    ).length;
    const pendingRefundConfirmCount = state.refunds.filter(
      (r) => r.status === 'PENDING_CONFIRMATION',
    ).length;

    return {
      todayReturnCount,
      approvedReturnValuePaise,
      outstandingRefundCount: outstandingRefundCases.length,
      outstandingRefundPaise,
      pendingApprovalsCount,
      pendingInspectionCount,
      pendingRefundConfirmCount,
      exchangesCount: state.exchanges.length,
    };
  }, [state.cases, state.exchanges.length, state.refunds, todayStart]);

  return {
    state,
    activeTab,
    setActiveTab,
    returnsSection,
    setReturnsSection,
    exchangesSection,
    setExchangesSection,
    approvalsSection,
    setApprovalsSection,
    prefillBillNo,
    setPrefillBillNo,
    metrics,
    handlers: {
      submitReturnRequest,
      reviewReturnCase,
      processRefund,
      confirmRefundPayment,
      postProductExchange,
      inspectReturnedItem,
      createSupplierReturnHandoff,
      dispatchSupplierReturn,
      applySupplierCreditAdjustment,
      resetReturnsDemo,
    },
  };
}
