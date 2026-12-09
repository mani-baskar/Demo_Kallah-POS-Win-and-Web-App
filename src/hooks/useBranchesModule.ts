import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActorRole, ToastNotice } from '../types/customers';
import { StockMovementKind } from '../types/inventory';
import {
  BranchAuditEvent,
  BranchConfigSection,
  BranchDeviceRecord,
  BranchProfileSection,
  BranchStockTransfer,
  BranchTransferNotice,
  BranchesSubModuleId,
  TemporaryStaffTransferNotice,
} from '../types/branches';
import {
  INITIAL_BRANCH_AUDITS,
  INITIAL_BRANCH_DEVICES,
  INITIAL_STAFF_TRANSFERS,
  INITIAL_STOCK_TRANSFERS,
  INITIAL_TRANSFER_NOTICES,
} from '../data/mockBranches';

const BRANCHES_STORAGE_KEY = 'kallah_pos_branches_desktop_v1';

interface PersistedBranchesState {
  devices: BranchDeviceRecord[];
  staffTransfers: TemporaryStaffTransferNotice[];
  stockTransfers: BranchStockTransfer[];
  notices: BranchTransferNotice[];
  audits: BranchAuditEvent[];
  privacyLocked: boolean;
}

function loadInitialBranches(): PersistedBranchesState {
  try {
    const raw = localStorage.getItem(BRANCHES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedBranchesState>;
      if (Array.isArray(parsed.devices) && parsed.devices.length > 0) {
        return {
          devices: parsed.devices,
          staffTransfers: parsed.staffTransfers || INITIAL_STAFF_TRANSFERS,
          stockTransfers: parsed.stockTransfers || INITIAL_STOCK_TRANSFERS,
          notices: parsed.notices || INITIAL_TRANSFER_NOTICES,
          audits: parsed.audits || INITIAL_BRANCH_AUDITS,
          privacyLocked: Boolean(parsed.privacyLocked),
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    devices: INITIAL_BRANCH_DEVICES,
    staffTransfers: INITIAL_STAFF_TRANSFERS,
    stockTransfers: INITIAL_STOCK_TRANSFERS,
    notices: INITIAL_TRANSFER_NOTICES,
    audits: INITIAL_BRANCH_AUDITS,
    privacyLocked: false,
  };
}

export function useBranchesModule(
  actorName: string,
  role: ActorRole,
  onPostInventoryMovement: (params: {
    kind: StockMovementKind;
    productUid: string;
    qtyDelta: number;
    documentNo: string;
    sourceModule: string;
    note: string;
    idempotencyKey?: string;
  }) => boolean,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedBranchesState>(loadInitialBranches);
  const [activeTab, setActiveTab] = useState<BranchesSubModuleId>('overview');
  const [profileSection, setProfileSection] = useState<BranchProfileSection>('profile');
  const [configSection, setConfigSection] = useState<BranchConfigSection>('config');

  useEffect(() => {
    try {
      localStorage.setItem(BRANCHES_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const appendAudit = useCallback(
    (
      category: BranchAuditEvent['category'],
      refCode: string,
      action: string,
      detail: string,
    ): BranchAuditEvent => ({
      uid: `ba-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      category,
      refCode,
      action,
      detail,
      actorName,
      eventMs: Date.now(),
    }),
    [actorName],
  );

  // Confirm outbound stock transfer dispatch (posts live TRANSFER_OUT to Inventory)
  const confirmTransferDispatch = useCallback(
    (transferUid: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor approval required to dispatch outbound branch transfers.', 'warning');
        return;
      }
      const tr = state.stockTransfers.find((t) => t.uid === transferUid);
      if (!tr || tr.state !== 'DRAFT' || tr.direction !== 'OUTBOUND') return;

      tr.lines.forEach((line) => {
        onPostInventoryMovement({
          idempotencyKey: `branch-dispatch-${tr.uid}-${line.productUid}`,
          productUid: line.productUid,
          kind: 'TRANSFER_OUT',
          qtyDelta: -Math.abs(line.requestedQty),
          documentNo: tr.transferNo,
          sourceModule: 'Branches',
          note: `Outbound branch transfer to ${tr.peerBranchLabel}`,
        });
      });

      setState((prev) => ({
        ...prev,
        stockTransfers: prev.stockTransfers.map((t) =>
          t.uid === transferUid
            ? {
                ...t,
                state: 'DISPATCHED',
                dispatchedAtMs: Date.now(),
                lines: t.lines.map((l) => ({ ...l, dispatchedQty: l.requestedQty })),
              }
            : t,
        ),
        audits: [
          appendAudit(
            'TRANSFER',
            tr.transferNo,
            'OUTBOUND_DISPATCH_CONFIRMED',
            `Dispatched ${tr.lines.length} SKU line(s) to ${tr.peerBranchLabel} & deducted Inventory.`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`Dispatched ${tr.transferNo} to ${tr.peerBranchLabel} — Inventory updated.`);
    },
    [appendAudit, onPostInventoryMovement, pushToast, role, state.stockTransfers],
  );

  // Confirm inbound stock transfer receipt with optional shortage discrepancy (posts live TRANSFER_IN)
  const confirmTransferReceipt = useCallback(
    (transferUid: string, receivedMap: Record<string, number>, discrepancyNote?: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor approval required to confirm inbound branch transfer receipts.', 'warning');
        return;
      }
      const tr = state.stockTransfers.find((t) => t.uid === transferUid);
      if (!tr || tr.direction !== 'INBOUND' || (tr.state !== 'IN_TRANSIT' && tr.state !== 'DISPATCHED')) {
        return;
      }

      let hasDiscrepancy = false;
      const updatedLines = tr.lines.map((line) => {
        const recQty = Math.max(0, receivedMap[line.productUid] ?? line.dispatchedQty);
        if (recQty !== line.dispatchedQty) hasDiscrepancy = true;
        if (recQty > 0) {
          onPostInventoryMovement({
            idempotencyKey: `branch-receipt-${tr.uid}-${line.productUid}`,
            productUid: line.productUid,
            kind: 'TRANSFER_IN',
            qtyDelta: recQty,
            documentNo: tr.transferNo,
            sourceModule: 'Branches',
            note: `Inbound branch transfer from ${tr.peerBranchLabel}`,
          });
        }
        return { ...line, receivedQty: recQty };
      });

      const nextState = hasDiscrepancy ? 'DISCREPANCY' : 'RECEIVED';

      setState((prev) => ({
        ...prev,
        stockTransfers: prev.stockTransfers.map((t) =>
          t.uid === transferUid
            ? {
                ...t,
                state: nextState,
                receivedAtMs: Date.now(),
                discrepancyNote: hasDiscrepancy
                  ? discrepancyNote?.trim() || 'Quantity variance logged on receipt verification.'
                  : undefined,
                lines: updatedLines,
              }
            : t,
        ),
        audits: [
          appendAudit(
            'TRANSFER',
            tr.transferNo,
            hasDiscrepancy ? 'INBOUND_RECEIPT_DISCREPANCY' : 'INBOUND_RECEIPT_CONFIRMED',
            hasDiscrepancy
              ? `Received with variance from ${tr.peerBranchLabel}: ${discrepancyNote?.trim() || 'Qty mismatch'}`
              : `Confirmed full inbound receipt from ${tr.peerBranchLabel} & posted Inventory stock.`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(
        hasDiscrepancy
          ? `${tr.transferNo} received with discrepancy — actual qty posted to Inventory.`
          : `${tr.transferNo} received in full — stock posted to Inventory.`,
        hasDiscrepancy ? 'warning' : 'success',
      );
    },
    [appendAudit, onPostInventoryMovement, pushToast, role, state.stockTransfers],
  );

  // Create new outbound transfer draft
  const createOutboundTransferDraft = useCallback(
    (payload: {
      peerBranchCode: string;
      peerBranchLabel: string;
      productUid: string;
      sku: string;
      productName: string;
      qty: number;
      unit: string;
    }) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to prepare branch stock transfer drafts.', 'warning');
        return;
      }
      const num = 42 + state.stockTransfers.length;
      const transferNo = `STF-2026-0${num}`;
      const created: BranchStockTransfer = {
        uid: `str-${Date.now()}`,
        transferNo,
        direction: 'OUTBOUND',
        peerBranchCode: payload.peerBranchCode,
        peerBranchLabel: payload.peerBranchLabel,
        state: 'DRAFT',
        createdAtMs: Date.now(),
        createdBy: actorName,
        lines: [
          {
            productUid: payload.productUid,
            sku: payload.sku,
            productName: payload.productName,
            requestedQty: Math.max(1, payload.qty),
            dispatchedQty: 0,
            receivedQty: 0,
            unit: payload.unit || 'pcs',
          },
        ],
      };
      setState((prev) => ({
        ...prev,
        stockTransfers: [created, ...prev.stockTransfers],
        audits: [
          appendAudit(
            'TRANSFER',
            transferNo,
            'TRANSFER_DRAFT_CREATED',
            `Prepared outbound transfer of ${payload.qty} ${payload.productName} to ${payload.peerBranchLabel}.`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`Outbound transfer draft ${transferNo} created.`);
    },
    [actorName, appendAudit, pushToast, role, state.stockTransfers.length],
  );

  const acknowledgeNotice = useCallback(
    (noticeUid: string) => {
      setState((prev) => ({
        ...prev,
        notices: prev.notices.map((n) =>
          n.uid === noticeUid ? { ...n, acknowledged: true } : n,
        ),
      }));
      pushToast('Branch notice acknowledged.', 'info');
    },
    [pushToast],
  );

  const togglePrivacyLock = useCallback(() => {
    setState((prev) => ({ ...prev, privacyLocked: !prev.privacyLocked }));
  }, []);

  const resetBranchesDemo = useCallback(() => {
    try {
      localStorage.removeItem(BRANCHES_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      devices: INITIAL_BRANCH_DEVICES,
      staffTransfers: INITIAL_STAFF_TRANSFERS,
      stockTransfers: INITIAL_STOCK_TRANSFERS,
      notices: INITIAL_TRANSFER_NOTICES,
      audits: INITIAL_BRANCH_AUDITS,
      privacyLocked: false,
    });
  }, []);

  const metrics = useMemo(() => {
    const activeDevices = state.devices.filter((d) => d.status === 'ACTIVE');
    const pendingInboundTransfers = state.stockTransfers.filter(
      (t) => t.direction === 'INBOUND' && (t.state === 'IN_TRANSIT' || t.state === 'DISPATCHED'),
    );
    const draftOutboundTransfers = state.stockTransfers.filter(
      (t) => t.direction === 'OUTBOUND' && t.state === 'DRAFT',
    );
    const discrepancyTransfers = state.stockTransfers.filter((t) => t.state === 'DISCREPANCY');
    const unreadNotices = state.notices.filter((n) => !n.acknowledged);
    return {
      activeDevicesCount: activeDevices.length,
      pendingInboundCount: pendingInboundTransfers.length,
      draftOutboundCount: draftOutboundTransfers.length,
      discrepancyCount: discrepancyTransfers.length,
      unreadNoticesCount: unreadNotices.length,
    };
  }, [state.devices, state.notices, state.stockTransfers]);

  return {
    state,
    activeTab,
    setActiveTab,
    profileSection,
    setProfileSection,
    configSection,
    setConfigSection,
    metrics,
    handlers: {
      confirmTransferDispatch,
      confirmTransferReceipt,
      createOutboundTransferDraft,
      acknowledgeNotice,
      togglePrivacyLock,
      resetBranchesDemo,
    },
  };
}
